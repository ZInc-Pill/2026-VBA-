import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/blog-api/handler.mjs';
const config={url:'https://devtest.supabase.co',key:'public-test-key',projectRef:'devtest'};
const id='11111111-1111-4111-8111-111111111111';
const content={title:'DEV TEST article',summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[]},data:{},seo:{title:'DEV TEST title',description:'DEV TEST description',noindex:true},media:[],links:[]};
const req=(body,headers={},path='',method='POST')=>new Request(`https://devtest.supabase.co/functions/v1/blog-api/v1/articles${path}`,{method,headers:{Authorization:'Bearer test-user-jwt','Idempotency-Key':id,...headers},body:JSON.stringify(body)});
test('CORS permits the local admin only and does not bypass authentication',async()=>{
  let calls=0;const handler=createHandler({...config,fetcher:async()=>{calls++;return new Response('{}',{status:401});}});
  const preflight=await handler(new Request('https://devtest.supabase.co/functions/v1/blog-api/v1/articles',{method:'OPTIONS',headers:{Origin:'http://127.0.0.1:5173'}}));
  assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),'http://127.0.0.1:5173');
  assert.equal((await handler(req({},{Origin:'https://untrusted.example'}))).status,403);assert.equal(calls,0);
  const denied=await handler(req({},{Origin:'http://127.0.0.1:5173',Authorization:''}));
  assert.equal(denied.status,401);assert.equal(denied.headers.get('Access-Control-Allow-Origin'),'http://127.0.0.1:5173');
});
test('API rejects missing and invalid credentials before any write',async()=>{
  let calls=0;const handler=createHandler({...config,fetcher:async()=>{calls++;return new Response('{}',{status:401});}});
  assert.equal((await handler(req({}, {Authorization:''}))).status,401);assert.equal(calls,0);
  assert.equal((await handler(req({}))).status,401);assert.equal(calls,1);
});
test('API rejects signed-in non-admin before reading or writing drafts',async()=>{
  const calls=[];const handler=createHandler({...config,fetcher:async url=>{calls.push(url);return Response.json(url.endsWith('/user')?{id}:false);}});
  assert.equal((await handler(req({}))).status,403);assert.equal(calls.length,2);assert.ok(!calls.some(u=>u.includes('cms_write')));
});
test('API requires explicit publication and forwards the caller token and stable request key',async()=>{
  let write;const handler=createHandler({...config,fetcher:async(url,options)=>{
    if(url.endsWith('/user'))return Response.json({id});if(url.endsWith('cms_is_admin'))return Response.json(true);
    write=options;return Response.json({action:'publish'});
  }});
  const body={locale:'en',expected_version:1};
  assert.equal((await handler(req(body,{},`/${id}/publish`))).status,400);assert.equal(write,undefined);
  assert.equal((await handler(req({...body,confirm_publish:true},{},`/${id}/publish`))).status,200);
  assert.equal(write.headers.Authorization,'Bearer test-user-jwt');assert.equal(JSON.parse(write.body).p_request_key,id);
  assert.equal(JSON.parse(write.body).p_request.kind,'article');
});
test('API rejects invalid create requests and unsupported draft reads',async()=>{
  const handler=createHandler({...config,fetcher:async url=>Response.json(url.endsWith('/user')?{id}:true)});
  assert.equal((await handler(req({locale:'en',expected_version:0}))).status,400);
  assert.equal((await handler(new Request(`https://devtest.supabase.co/blog-api/v1/articles/${id}`))).status,405);
});
test('API maps idempotency conflicts and fails closed for configuration errors',async()=>{
  const handler=createHandler({...config,fetcher:async url=>url.endsWith('cms_write')?Response.json({code:'23505',message:'Idempotency key reused'},{status:409}):Response.json(url.endsWith('/user')?{id}:true)});
  assert.equal((await handler(req({entry_id:id,locale:'en',expected_version:0,slug:'dev-test',content}))).status,409);
  assert.equal((await createHandler({...config,projectRef:''})(req({}))).status,503);
});
test('human SEO endpoint accepts only scoped metadata fields and uses the same caller JWT',async()=>{
  let captured;const handler=createHandler({...config,fetcher:async(url,options)=>{
    if(url.endsWith('/user'))return Response.json({id});if(url.endsWith('cms_is_admin'))return Response.json(true);
    captured={url,options};return Response.json({entry_id:id,action:'save',version:2});
  }});
  const seoRequest=body=>new Request(`https://devtest.supabase.co/functions/v1/blog-api/v1/seo/${id}`,{method:'PUT',headers:{Authorization:'Bearer test-user-jwt','Idempotency-Key':id},body:JSON.stringify(body)});
  const body={locale:'en',expected_version:1,seo:content.seo};
  assert.equal((await handler(seoRequest({...body,content}))).status,400);assert.equal(captured,undefined);
  assert.equal((await handler(seoRequest(body))).status,200);assert.ok(captured.url.endsWith('cms_save_seo'));
  assert.equal(captured.options.headers.Authorization,'Bearer test-user-jwt');assert.equal(JSON.parse(captured.options.body).p_request.entry_id,id);
});
test('automation is server-only, uses its narrow RPC, and never forwards tokens or raw failures to responses/logs',async()=>{
  const token=`vba_dev_${id}.${'a'.repeat(64)}`,logs=[];let captured;
  const handler=createHandler({...config,mode:'automation',logger:line=>logs.push(line),fetcher:async(url,options)=>{captured={url,options};return Response.json({entry_id:id,action:'save',version:1,secret_hash:'must-not-return',p_token:token});}});
  const request=(body,extra={})=>new Request('https://devtest.supabase.co/functions/v1/automation-api/v1/articles',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Idempotency-Key':id,...extra},body:JSON.stringify(body)});
  const body={entry_id:id,locale:'en',expected_version:0,slug:'dev-test',content};
  assert.equal((await handler(request(body,{Origin:'http://127.0.0.1:5173'}))).status,403);assert.equal(captured,undefined);
  const response=await handler(request(body));assert.equal(response.status,200);
  assert.ok(captured.url.endsWith('cms_automation_write'));assert.equal(captured.options.headers.Authorization,undefined);
  assert.equal(JSON.parse(captured.options.body).p_token,token);assert.ok(!(await response.text()).includes(token));assert.equal(logs.length,0);
  const bad=createHandler({...config,mode:'automation',logger:line=>logs.push(line),fetcher:async()=>{throw new Error(`sensitive ${token}`);}});
  const failure=await bad(request(body));assert.equal(failure.status,503);assert.ok(!(await failure.text()).includes(token));assert.ok(!logs.join('').includes(token));assert.ok(logs[0].includes('database-write'));
});
test('automation failures map expiry/revocation, scope and revision errors without leaking database messages',async()=>{
  const token=`vba_dev_${id}.${'b'.repeat(64)}`;
  for(const [code,status] of [['28000',401],['42501',403],['40001',409],['23505',409],['P0001',422]]) {
    const handler=createHandler({...config,mode:'automation',fetcher:async()=>Response.json({code,message:`sensitive ${token}`},{status:400})});
    const response=await handler(new Request(`https://devtest.supabase.co/functions/v1/automation-api/v1/articles/${id}/publish`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Idempotency-Key':id},body:JSON.stringify({locale:'en',expected_version:1,confirm_publish:true})}));
    assert.equal(response.status,status);assert.ok(!(await response.text()).includes(token));
  }
});
test('shared content validation runs before a human or automation draft reaches the database',async()=>{
  let writes=0;const handler=createHandler({...config,fetcher:async url=>{if(url.endsWith('/user'))return Response.json({id});if(url.endsWith('cms_is_admin'))return Response.json(true);writes++;return Response.json({});}});
  for(const bad of [{...content,schema_version:2},{...content,seo:{...content.seo,canonical:'https://unsafe.test'}},{...content,body:{type:'html',text:'unsafe'}}]) assert.equal((await handler(req({entry_id:id,locale:'en',expected_version:0,slug:'dev-test',content:bad}))).status,422);
  assert.equal(writes,0);
});
