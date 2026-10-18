import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { createHandler } from '../supabase/functions/blog-api/handler.mjs';

// Real PostgreSQL execution in memory. Auth JWT and Storage services are emulated;
// this does NOT claim a connection or end-to-end Supabase service verification.
test('development CMS migrations and PostgreSQL access policies', async t => {
  const db=new PGlite();
  const admin=randomUUID(), stranger=randomUUID();
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated;
    grant select,insert,update,delete on storage.objects to anon,authenticated;
    grant usage on schema public to anon,authenticated;
    insert into auth.users values('${admin}'),('${stranger}');`);
  for(const path of readdirSync('supabase/migrations').filter(p=>p.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${path}`,'utf8'));
  await db.query('insert into cms_admins(user_id) values($1)',[admin]);
  const as=async(role,id='')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec(`set role ${role}`);};
  const write=async(payload,key=randomUUID())=>(await db.query('select cms_write($1,$2::jsonb) as result',[key,JSON.stringify(payload)])).rows[0].result;
  const base=(title)=>({title,summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Clearly identified development test content.'}]}]},data:{},seo:{title,description:'DEV TEST description',noindex:true},media:[],links:[]});
  const author=randomUUID(), article=randomUUID(), mediaId=randomUUID();
  let draft, revision, request;
  await t.test('anonymous cannot read drafts/revisions or write content',async()=>{
    await as('anon');
    await assert.rejects(db.query('select * from cms_translations'),/permission denied/);
    await assert.rejects(db.query('select * from cms_revisions'),/permission denied/);
    await assert.rejects(write({}),/permission denied/);
    assert.equal((await db.query('select * from cms_publications')).rows.length,0);
  });
  await t.test('signed-in non-admin cannot escalate or write',async()=>{
    await as('authenticated',stranger);
    assert.equal((await db.query('select cms_is_admin() as ok')).rows[0].ok,false);
    assert.equal((await db.query('select * from cms_translations')).rows.length,0);
    await assert.rejects(db.query('insert into cms_admins values($1,now())',[stranger]),/permission denied/);
    await assert.rejects(write({}),/Administrator access/);
    await assert.rejects(db.query('insert into cms_entries(kind) values(\'article\')'),/permission denied/);
  });
  await t.test('administrator saves author and publishes a validated snapshot',async()=>{
    await as('authenticated',admin);
    const req={action:'save',entry_id:author,kind:'author',locale:'en',slug:'dev-test-author',expected_version:0,content:base('DEV TEST author')};
    await write(req);
    await write({...req,action:'publish',expected_version:1});
    assert.equal((await db.query('select * from cms_publications')).rows.length,1);
  });
  await t.test('private uploads require admin; approval requires an uploaded object',async()=>{
    const path=`${admin}/${mediaId}.png`;
    await as('authenticated',stranger);
    await assert.rejects(db.query("insert into cms_media(id,path,filename,mime_type,size_bytes) values($1,$2,'DEV TEST.png','image/png',100)",[mediaId,path]),/row-level security/);
    await as('authenticated',admin);
    await db.query("insert into cms_media(id,path,filename,mime_type,size_bytes) values($1,$2,'DEV TEST.png','image/png',100)",[mediaId,path]);
    await assert.rejects(db.query('select cms_approve_media($1,true)',[mediaId]),/Upload must exist/);
    await db.query("insert into storage.objects(bucket_id,name) values('cms-media',$1)",[path]);
    await as('anon');
    assert.equal((await db.query('select * from storage.objects')).rows.length,0);
    assert.equal((await db.query('select * from cms_media')).rows.length,0);
    await as('authenticated',stranger);
    await assert.rejects(db.query('select cms_approve_media($1,true)',[mediaId]),/Administrator access/);
    await as('authenticated',admin);
    await db.query('select cms_approve_media($1,true)',[mediaId]);
    await as('anon');
    assert.equal((await db.query('select * from storage.objects')).rows.length,1);
    await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values('cms-media','unauthorized.png')"),/row-level security/);
  });
  await t.test('article drafts are isolated, validation blocks incomplete publication',async()=>{
    await as('authenticated',admin);
    request={action:'save',entry_id:article,kind:'article',locale:'en',slug:'dev-test-article',expected_version:0,content:base('DEV TEST article')};
    draft=await write(request);
    await assert.rejects(write({...request,action:'publish',expected_version:1}),/published author/);
    await as('anon');
    assert.equal((await db.query("select * from cms_publications where kind='article'")).rows.length,0);
    await as('authenticated',admin);
    request={...request,expected_version:1,content:{...request.content,links:[{relation:'author',id:author}],media:[{role:'hero',id:mediaId,alt:''}]}};
    draft=await write(request);
    await assert.rejects(write({...request,action:'publish',expected_version:2}),/localized alt text/);
  });
  await t.test('duplicate requests create one revision; changed payload and stale version fail',async()=>{
    request={...request,expected_version:2,content:{...request.content,media:[{role:'hero',id:mediaId,alt:'DEV TEST English alt'}]}};
    const key=randomUUID();draft=await write(request,key); revision=draft.revision_id;
    assert.deepEqual(await write(request,key),draft);
    assert.equal((await db.query('select * from cms_revisions where translation_id=$1',[draft.translation_id])).rows.length,3);
    await assert.rejects(write({...request,slug:'changed'},key),/Idempotency key reused/);
    await assert.rejects(write(request),/Revision conflict/);
    await write({...request,action:'publish',expected_version:3});
  });
  await t.test('new drafts cannot alter the published content or history',async()=>{
    const changed={...request,expected_version:3,content:{...request.content,title:'PRIVATE DRAFT title'}};
    await write(changed);
    await assert.rejects(db.query("update cms_revisions set snapshot='{}'"),/permission denied/);
    await assert.rejects(db.query("update cms_publications set snapshot='{}'"),/permission denied/);
    await as('anon');
    const live=(await db.query("select * from cms_publications where kind='article'")).rows[0];
    assert.equal(live.snapshot.content.title,'DEV TEST article');assert.equal(live.revision_id,revision);
  });
  await t.test('translation status and slugs are independent; duplicate slugs rejected',async()=>{
    await as('authenticated',admin);
    const ka={...request,locale:'ka',slug:'ტესტი',expected_version:0,content:base('DEV TEST ქართული')};
    await write(ka);
    await assert.rejects(write({...ka,entry_id:randomUUID()}),/unique constraint/);
    await assert.rejects(write({...ka,action:'publish',expected_version:1}),/published author/);
    await as('anon');assert.equal((await db.query("select * from cms_publications where locale='ka'")).rows.length,0);
  });
  await t.test('script URLs and presentation controls are rejected',async()=>{
    await as('authenticated',admin);
    const invalid={...request,entry_id:randomUUID(),expected_version:0,slug:'bad-data',content:{...base('DEV TEST invalid'),data:{css:'display:none'}}};
    await assert.rejects(write(invalid),/Unsupported/);
    invalid.content={...base('DEV TEST invalid'),body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'bad',marks:[{type:'link',attrs:{href:'javascript:alert(1)'}}]}]}]}};
    await assert.rejects(write(invalid),/Invalid rich-text|Invalid content URL/);
  });
  await t.test('unpublishing removes public content, protects references, and logs actions',async()=>{
    await assert.rejects(write({action:'unpublish',kind:'author',entry_id:author,locale:'en',expected_version:1}),/referencing content/);
    await assert.rejects(db.query('select cms_approve_media($1,false)',[mediaId]),/referencing content/);
    await write({...request,action:'unpublish',expected_version:4});
    await db.query('select cms_approve_media($1,false)',[mediaId]);
    assert.ok((await db.query("select * from cms_publication_logs where action='unpublish'")).rows.length>0);
    await as('anon');
    assert.equal((await db.query("select * from cms_publications where kind='article'")).rows.length,0);
    assert.equal((await db.query('select * from storage.objects')).rows.length,0);
  });
  await t.test('duplicate HTTP API requests create one PostgreSQL revision',async()=>{
    await as('authenticated',admin);
    const entry=randomUUID(), key=randomUUID();
    const handler=createHandler({url:'https://devtest.supabase.co',key:'public-test',projectRef:'devtest',fetcher:async(url,options)=>{
      if(url.endsWith('/user'))return Response.json({id:admin});
      if(url.endsWith('cms_is_admin'))return Response.json(true);
      const body=JSON.parse(options.body);
      try{return Response.json(await write(body.p_request,body.p_request_key));}
      catch(error){return Response.json({code:error.code,message:error.message},{status:400});}
    }});
    const body={entry_id:entry,locale:'en',expected_version:0,slug:'dev-test-api-retry',content:base('DEV TEST API retry')};
    const send=value=>handler(new Request('https://devtest.supabase.co/functions/v1/blog-api/v1/articles',{method:'POST',headers:{Authorization:'Bearer test-admin','Idempotency-Key':key},body:JSON.stringify(value)}));
    const first=await send(body), second=await send(body);
    assert.equal(first.status,200);assert.equal(second.status,200);assert.deepEqual(await first.json(),await second.json());
    assert.equal((await db.query('select count(*)::int as n from cms_revisions r join cms_translations t on t.id=r.translation_id where t.entry_id=$1',[entry])).rows[0].n,1);
    assert.equal((await send({...body,slug:'changed-retry'})).status,409);
  });
  await t.test('page structures validate tables, media associations, and publication dates',async()=>{
    await as('authenticated',admin);
    const id=randomUUID(),content=base('DEV TEST dates');
    const save={action:'save',entry_id:id,kind:'page',locale:'en',slug:'dev-test-dates',expected_version:0,content};
    content.data={page_key:'ai-video',cta_label:'Contact',cta_url:'/contact'};
    content.body.content.push({type:'table',attrs:{caption:'DEV TEST'},content:[{type:'tableRow',content:[{type:'tableHeader',content:[{type:'paragraph',content:[{type:'text',text:'Heading'}]}]},{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'Value'}]}]}]}]});
    await write(save);await write({...save,action:'publish',expected_version:1});
    await assert.rejects(write({...save,entry_id:randomUUID(),slug:'duplicate-page-key'}),/unique constraint/);
    const first=(await db.query('select published_at,updated_at from cms_publications where entry_id=$1',[id])).rows[0];
    await write({...save,action:'publish',expected_version:1});
    assert.deepEqual((await db.query('select published_at,updated_at from cms_publications where entry_id=$1',[id])).rows[0],first);
    await write({...save,expected_version:1,content:{...content,seo:{...content.seo,title:'Changed SEO only'}}});
    await write({...save,action:'publish',expected_version:2});
    assert.deepEqual((await db.query('select published_at,updated_at from cms_publications where entry_id=$1',[id])).rows[0],first);
    await write({...save,action:'unpublish',expected_version:2});await write({...save,action:'publish',expected_version:2});
    assert.deepEqual((await db.query('select published_at,updated_at from cms_publications where entry_id=$1',[id])).rows[0],first);
    await assert.rejects(write({...save,expected_version:2,content:{...content,body:{type:'doc',content:[{type:'image',attrs:{mediaId:mediaId,caption:''}}]}}}),/Inline image must be selected/);
    await assert.rejects(write({...save,expected_version:2,content:{...content,body:{type:'doc',content:[{type:'image',attrs:{mediaId,src:'https://evil.example/image.png'}}]}}}),/Invalid rich-text/);
  });
  await db.close();
});
