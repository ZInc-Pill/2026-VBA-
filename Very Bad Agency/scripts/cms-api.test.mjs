import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/blog-api/handler.mjs';
const config={url:'https://devtest.supabase.co',key:'public-test-key',projectRef:'devtest'};
const id='11111111-1111-4111-8111-111111111111';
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
  assert.equal((await handler(req({entry_id:id,locale:'en',expected_version:0,slug:'dev-test'}))).status,409);
  assert.equal((await createHandler({...config,projectRef:''})(req({}))).status,503);
});
