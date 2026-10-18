import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { validateContent, normalizeContent } from '../supabase/functions/_shared/content-contract.mjs';
import { createAutomationCredentialMaterial } from '../supabase/functions/_shared/automation-credentials.mjs';

const base=title=>({title,summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'DEV TEST fixture body, never live content.'}]}]},data:{},seo:{title,description:'DEV TEST metadata',noindex:true},media:[],links:[]});
test('shared versioned content validation rejects unsupported presentation, versions and unsafe URLs',()=>{
  assert.deepEqual(validateContent(base('DEV TEST'),'article'),[]);
  assert.equal(normalizeContent(base('DEV TEST')).schema_version,1);
  for(const content of [null,{}, {...base('DEV TEST'),summary:42,introduction:{}}, {...base('DEV TEST'),media:[null]}, {...base('DEV TEST'),media:{}}, {...base('DEV TEST'),schema_version:99}, {...base('DEV TEST'),css:'display:none'}, {...base('DEV TEST'),seo:{...base('x').seo,canonical:'https://other.example'}}, {...base('DEV TEST'),body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'x',marks:[{type:'link',attrs:{href:'https://user:password@example.test'}}]}]}]}}]) assert.ok(validateContent(content,'article',{publishing:true}).length);
});
test('server-only issuance creates unique 256-bit material and a hash of the complete credential',async()=>{
  const a=await createAutomationCredentialMaterial(),b=await createAutomationCredentialMaterial();
  assert.notEqual(a.token,b.token);assert.match(a.token,/^vba_dev_[0-9a-f-]{36}\.[0-9a-f]{64}$/);
  assert.equal(a.secretHash,createHash('sha256').update(a.token).digest('hex'));
});

test('scoped automation uses the same PostgreSQL transaction without exposing privileged identity',async t=>{
  const db=new PGlite(), admin=randomUUID(), stranger=randomUUID();
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
    create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));alter table storage.objects enable row level security;
    grant usage on schema storage,public to anon,authenticated;grant select,insert,update,delete on storage.objects to anon,authenticated;
    insert into auth.users values('${admin}'),('${stranger}');`);
  for(const file of ['202610160001_cms_foundation.sql','202610160002_cms_storage.sql','202610160003_page_structures.sql','202610180004_publishing_architecture.sql']) await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
  await db.query('insert into cms_admins(user_id) values($1)',[admin]);
  const as=async(role,id='')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);if(role)await db.exec(`set role ${role}`);};
  const write=async(payload,key=randomUUID())=>(await db.query('select cms_write($1,$2::jsonb) as result',[key,JSON.stringify(payload)])).rows[0].result;
  const auto=async(token,payload,key=randomUUID())=>(await db.query('select cms_automation_write($1,$2,$3::jsonb) as result',[token,key,JSON.stringify(payload)])).rows[0].result;
  const register=async(scopes,allow=null,publish=false)=>{
    const id=randomUUID(),token=`vba_dev_${id}.${randomBytes(32).toString('hex')}`,hash=createHash('sha256').update(token).digest('hex');
    await db.query("select cms_register_automation_credential($1,'DEV TEST credential',$2,$3,now()+interval '1 day',$4,$5)",[id,hash,scopes,allow,publish]);return{id,token};
  };
  const entry=randomUUID(), page=randomUUID(), author=randomUUID(), medium=randomUUID();
  let draftToken, pubDisabled, publishToken, seoToken, saved, request={action:'save',entry_id:entry,kind:'article',locale:'en',slug:'dev-test-automation',expected_version:0,content:base('DEV TEST automation')};
  await t.test('anonymous and non-admin cannot call internal writer, register credentials, or inspect token hashes',async()=>{
    for(const [role,id] of [['anon',''],['authenticated',stranger]]) {
      await as(role,id);
      await assert.rejects(db.query('select * from cms_automation_credentials'),/permission denied/);
      await assert.rejects(db.query('select cms_write_internal($1,null,$2,$3)',[admin,randomUUID(),JSON.stringify(request)]),/permission denied/);
      await assert.rejects(register(['article:draft']),/permission denied|Administrator access/);
      await assert.rejects(auto('invalid',request),/Invalid automation credential/);
      await assert.rejects(auto(`vba_dev_${'-'.repeat(36)}.${'a'.repeat(64)}`,request),/Invalid automation credential/);
    }
  });
  await t.test('credential defaults and allowlists fail closed, including SQL NULL arrays',async()=>{
    await as('authenticated',admin);
    await assert.rejects(register(['seo:draft']),/check constraint/);
    await assert.rejects(register([null]),/check constraint/);
    await assert.rejects(register(['article:draft'],[null]),/check constraint/);
    draftToken=await register(['article:draft']); pubDisabled=await register(['article:draft','article:publish']);
    const metadata=(await db.query('select * from cms_list_automation_credentials()')).rows;
    assert.equal(metadata.length,2);assert.ok(metadata.every(c=>!c.publish_enabled && !('secret_hash'in c)));
    await assert.rejects(db.query('select * from cms_automation_credentials'),/permission denied/);
  });
  await t.test('automation saves isolated drafts, namespaces retry keys, and rejects changed payloads and stale versions',async()=>{
    await as('anon');const key=randomUUID();saved=await auto(draftToken.token,request,key);
    assert.deepEqual(await auto(draftToken.token,request,key),saved);
    await assert.rejects(auto(draftToken.token,{...request,slug:'changed'},key),/Idempotency key reused/);
    await assert.rejects(auto(draftToken.token,request),/Revision conflict/);
    await assert.rejects(db.query('select * from cms_translations'),/permission denied/);
    assert.equal((await db.query('select * from cms_publications')).rows.length,0);
    await as('authenticated',admin);
    const revisions=(await db.query('select * from cms_revisions where translation_id=$1',[saved.translation_id])).rows;
    assert.equal(revisions.length,1);assert.equal(revisions[0].credential_id,draftToken.id);
    assert.equal(revisions[0].snapshot.content.schema_version,1);
    await write({...request,expected_version:1},key); // Human retry key belongs to another namespace.
    assert.equal((await db.query('select * from cms_revisions where translation_id=$1',[saved.translation_id])).rows.length,2);
  });
  await t.test('unknown content versions are rejected before normalization and concurrency requires the current revision',async()=>{
    await as('anon');
    await assert.rejects(auto(draftToken.token,{...request,expected_version:2,content:{...request.content,schema_version:99}}),/Unsupported content schema version/);
    await assert.rejects(auto(draftToken.token,{...request,expected_version:2,content:{...request.content,summary:'x'.repeat(550001)}}),/Invalid request size/);
    const competing=await Promise.allSettled([auto(draftToken.token,{...request,expected_version:2}),auto(draftToken.token,{...request,expected_version:2})]);
    assert.equal(competing.filter(r=>r.status==='fulfilled').length,1);assert.match(competing.find(r=>r.status==='rejected').reason.message,/Revision conflict/);
    await assert.rejects(auto(draftToken.token,{...request,entry_id:randomUUID(),kind:'page'}),/articles only/);
    await assert.rejects(auto(draftToken.token,{...request,action:'unpublish',expected_version:3}),/scope/);
  });
  await t.test('publishing requires separate scope, enabled setting, explicit intent and valid same-language dependencies',async()=>{
    const publish={action:'publish',kind:'article',entry_id:entry,locale:'en',expected_version:3,confirm_publish:true};
    await assert.rejects(auto(draftToken.token,publish),/scope/);await assert.rejects(auto(pubDisabled.token,publish),/scope/);
    await as('authenticated',admin);publishToken=await register(['article:publish'],[entry],true);
    await as('anon');
    await assert.rejects(auto(publishToken.token,{...publish,confirm_publish:false}),/Explicit confirm/);
    await assert.rejects(auto(publishToken.token,{...publish,entry_id:randomUUID()}),/scope/);
    await assert.rejects(auto(publishToken.token,publish),/published author/);
    await as('authenticated',admin);
    const authorDraft={action:'save',kind:'author',entry_id:author,locale:'en',slug:'dev-test-author',expected_version:0,content:base('DEV TEST author')};
    await write(authorDraft);await write({...authorDraft,action:'publish',expected_version:1});
    await db.query("insert into cms_media(id,path,filename,mime_type,size_bytes,width,height) values($1,$2,'DEV TEST.png','image/png',100,10,10)",[medium,`${admin}/${medium}.png`]);
    await db.query("insert into storage.objects(bucket_id,name) values('cms-media',$1)",[`${admin}/${medium}.png`]);await db.query('select cms_approve_media($1,true)',[medium]);
    request={...request,content:{...request.content,media:[{id:medium,role:'hero',alt:'DEV TEST image'}],links:[{id:author,relation:'author'}]}};
    await write({...request,expected_version:3});
    await as('anon');const key=randomUUID(),done=await auto(publishToken.token,{...publish,expected_version:4},key);
    assert.deepEqual(await auto(publishToken.token,{...publish,expected_version:4},key),done);
    assert.equal((await db.query("select * from cms_publications where kind='article'")).rows.length,1);
    await auto(draftToken.token,{...request,locale:'ka',slug:'ტესტი',expected_version:0});
    await assert.rejects(auto(publishToken.token,{...publish,locale:'ka',expected_version:1}),/published author/);
    assert.equal((await db.query("select * from cms_publications where locale='ka'")).rows.length,0);
  });
  await t.test('SEO-only credentials edit allowed draft fields without changing content or publishing',async()=>{
    await as('authenticated',admin);
    const pageContent={...base('DEV TEST page'),data:{page_key:'site-seo:home'}};
    const payload={action:'save',entry_id:page,kind:'page',locale:'en',slug:'dev-test-page',expected_version:0,content:pageContent};
    await write(payload);await write({...payload,action:'publish',expected_version:1});seoToken=await register(['seo:draft'],[page]);
    await as('anon');const key=randomUUID(),seo={action:'save_seo',entry_id:page,locale:'en',expected_version:1,seo:{title:'DEV TEST revised metadata',description:'DEV TEST description',noindex:true}};
    const result=await auto(seoToken.token,seo,key);assert.deepEqual(await auto(seoToken.token,seo,key),result);
    assert.equal((await db.query('select snapshot from cms_publications where entry_id=$1',[page])).rows[0].snapshot.content.seo.title,pageContent.seo.title);
    await assert.rejects(auto(seoToken.token,{...seo,content:base('Attempted overwrite')}),/Unsupported SEO/);
    await assert.rejects(auto(seoToken.token,{...seo,entry_id:entry}),/scope/);
    await as('authenticated',admin);
    const draft=(await db.query('select content from cms_translations where entry_id=$1',[page])).rows[0].content;
    assert.deepEqual(draft.body,pageContent.body);assert.equal(draft.title,pageContent.title);assert.equal(draft.seo.title,seo.seo.title);
    await write({...payload,action:'publish',expected_version:2});
    assert.equal((await db.query('select snapshot from cms_publications where entry_id=$1',[page])).rows[0].snapshot.content.seo.title,seo.seo.title);
  });
  await t.test('ever-published slugs and page identifiers stay stable after unpublishing',async()=>{
    await write({...request,action:'unpublish',expected_version:4});
    await assert.rejects(write({...request,expected_version:4,slug:'changed-after-unpublish'}),/slugs are locked/);
    const pageDraft=(await db.query('select * from cms_translations where entry_id=$1',[page])).rows[0];
    await assert.rejects(write({action:'save',entry_id:page,kind:'page',locale:'en',slug:pageDraft.slug,expected_version:2,content:{...pageDraft.content,data:{page_key:'site-seo:about'}}}),/identifiers are immutable/);
  });
  await t.test('revoked, expired, wrong-secret and removed-admin credentials cannot write or replay successful writes',async()=>{
    await db.query('select cms_revoke_automation_credential($1)',[draftToken.id]);
    await as('anon');await assert.rejects(auto(draftToken.token,{...request,expected_version:4}),/Invalid automation/);
    await assert.rejects(auto(pubDisabled.token.replace(/.$/,'x'),request),/Invalid automation/);
    await as(null);await db.query("update cms_automation_credentials set created_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=$1",[pubDisabled.id]);
    await as('anon');await assert.rejects(auto(pubDisabled.token,{...request,expected_version:4}),/Invalid automation/);
    await as(null);await db.query('delete from cms_admins where user_id=$1',[admin]);
    await as('anon');await assert.rejects(auto(seoToken.token,{action:'save_seo',entry_id:page,locale:'en',expected_version:2,seo:base('x').seo}),/Invalid automation/);
    await as(null);assert.equal((await db.query("select count(*)::int as count from cms_publication_logs where credential_id=$1 and action='publish'",[publishToken.id])).rows[0].count,1);
  });
  await db.close();
});
