import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createCmsTestDb } from './helpers/cms-db.mjs';

// Real PostgreSQL, isolated labeled fixtures. Auth/Storage services are emulated.
test('published route queries are scoped, deterministic, fresh and protected by RLS', async t => {
  const {db,admin,stranger,as,write} = await createCmsTestDb();
  const hero = randomUUID();
  await db.query("insert into cms_media(id,path,filename,mime_type,size_bytes,approved,created_by,width,height) values($1,$2,'DEV TEST hero.png','image/png',100,true,$3,640,360)",[hero,`${admin}/${hero}.png`,admin]);
  const unused=randomUUID();
  await db.query("insert into cms_media(id,path,filename,mime_type,size_bytes,approved,created_by,width,height) values($1,$2,'DEV TEST unused.png','image/png',100,true,$3,640,360)",[unused,`${admin}/${unused}.png`,admin]);
  const content=title=>({title,summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'DEV TEST body, never live editorial content.'}]}]},data:{},seo:{title,description:'DEV TEST description',noindex:false},media:[],links:[]});
  await as('authenticated',admin);
  const saved=new Map();
  async function create(kind,slug,options={}) {
    const entry=options.id||randomUUID(),locale=options.locale||'en';
    const c={...content(`DEV TEST ${slug}`),...options.content};
    const request={action:'save',entry_id:entry,kind,locale,slug,expected_version:0,content:c};
    await write(request); saved.set(entry+locale,request);
    if (!options.draft) await write({...request,action:'publish',expected_version:1});
    return entry;
  }
  const author=await create('author','dev-test-author');
  await create('author','dev-test-ka-author',{id:author,locale:'ka'});
  const category=await create('category','dev-test-category');
  const unrelatedCategory=await create('category','dev-test-unused-category');
  const articles=[];
  for(let n=0;n<25;n++) articles.push(await create('article',`dev-test-article-${n}`,{content:{
    links:[{id:author,relation:'author'},...(n%2===0?[{id:category,relation:'category'}]:[])],
    media:[{id:hero,role:'hero',alt:'DEV TEST cover'}]
  }}));
  const first=saved.get(articles[0]+'en');
  await write({...first,expected_version:1,content:{...first.content,links:[...first.content.links,{id:articles[1],relation:'related'}]}});
  await write({...first,action:'publish',expected_version:2});
  await create('article','dev-test-translated',{id:articles[0],locale:'ka',content:{links:[{id:author,relation:'author'}],media:[{id:hero,role:'hero',alt:'DEV TEST KA cover'}]}});
  await create('article','dev-test-private-draft',{draft:true});
  for(const key of ['home','about','services','works','contact']) await create('page',`dev-test-seo-${key}`,{content:{data:{page_key:`site-seo:${key}`}}});
  await create('page','dev-test-landing',{content:{data:{page_key:'ai-video'}}});
  await create('video','dev-test-gallery',{content:{data:{collection_key:'ai-video',media_url:'https://example.com/dev-test.mp4'},media:[{id:hero,role:'hero',alt:'DEV TEST poster'}]}});
  await create('video','dev-test-unrelated-gallery',{content:{data:{collection_key:'other',media_url:'https://example.com/other.mp4'},media:[{id:hero,role:'hero',alt:'DEV TEST poster'}]}});
  await create('faq','dev-test-faq',{content:{data:{page_key:'ai-video'}}});
  await db.exec('reset role');
  // Tied dates force the stable UUID tie-breaker to be exercised.
  await db.exec("alter table cms_publications disable trigger user; update cms_publications set published_at='2026-01-01T00:00:00Z' where kind='article'; alter table cms_publications enable trigger user");
  const route=async(type,locale='en',slug='',page=1,filter='')=>(await db.query('select cms_public_route($1,$2,$3,$4,$5) as result',[type,locale,slug,page,filter])).rows[0].result;
  const sitemap=async(after=null,limit=500)=>(await db.query('select cms_public_sitemap($1,$2) as result',[after,limit])).rows[0].result;
  await as('anon');
  await t.test('database pages are complete, stable and contain only required dependencies/media',async()=>{
    const seen=[];
    for(let page=1;page<=3;page++) {
      const bundle=await route('blog','en','',page);
      assert.equal(bundle.listing.count,25);
      const rows=bundle.publications.filter(p=>p.kind==='article');
      assert.equal(rows.length,page<3?9:7);
      seen.push(...rows.map(p=>p.entry_id));
      assert.ok(bundle.publications.every(p=>['article','author','category'].includes(p.kind)));
      assert.deepEqual(bundle.media.map(m=>m.id),[hero]);
      assert.deepEqual(bundle.listing.categories.map(c=>c.id),[category]);
      assert.ok(!bundle.publications.some(p=>p.entry_id===unrelatedCategory));
    }
    assert.equal(new Set(seen).size,25);
    assert.deepEqual([...seen].sort(),[...articles].sort());
    const repeated=await route('blog');
    assert.deepEqual(repeated.publications.filter(p=>p.kind==='article').map(p=>p.entry_id).sort(),[...articles].sort().slice(0,9));
    assert.equal((await route('blog','en','',1,'dev-test-category')).listing.count,13);
    assert.equal((await route('blog','en','',1,'unknown')).listing.count,0);
  });
  await t.test('article query includes requested translation, published alternate, related article and only their dependencies',async()=>{
    const bundle=await route('article','en','dev-test-article-0');
    assert.equal(bundle.publications.filter(p=>p.kind==='article').length,3);
    assert.ok(bundle.publications.some(p=>p.locale==='ka'&&p.entry_id===articles[0]));
    assert.ok(bundle.publications.some(p=>p.locale==='en'&&p.entry_id===articles[1]));
    assert.equal((await route('article','en','dev-test-private-draft')).publications.length,0);
    assert.equal((await route('article','ka','dev-test-article-1')).publications.length,0);
  });
  await t.test('landing and existing SEO queries are isolated by explicit identifiers',async()=>{
    const landing=await route('ai-video');
    assert.equal(landing.publications.filter(p=>p.kind==='video').length,1);
    assert.ok(!landing.publications.some(p=>p.slug==='dev-test-unrelated-gallery'||p.kind==='article'));
    const seo=await route('site-seo');
    assert.equal(seo.publications.length,5);
    assert.equal(seo.media.length,0);
    assert.ok(seo.publications.every(p=>p.snapshot.content.data.page_key.startsWith('site-seo:')));
  });
  await t.test('compact sitemap keyset batches are complete and fingerprints reflect publications, not drafts',async()=>{
    const batch=await sitemap(null,10); let after=null,rows=[];
    while(true) {
      const current=await sitemap(after,10); assert.equal(current.fingerprint,batch.fingerprint);
      rows.push(...current.records); if(current.records.length<10)break; after=current.records.at(-1).translation_id;
    }
    assert.equal(rows.length,31); //26 articles incl translation +5 existing SEO
    assert.equal(new Set(rows.map(r=>r.translation_id)).size,31);
    assert.ok(rows.every(r=>!('snapshot' in r)&&!('body' in r)&&!('content' in r)));
    await as('authenticated',admin);
    const req=saved.get(articles[2]+'en');
    await write({...req,expected_version:1,content:{...req.content,seo:{...req.content.seo,description:'DEV TEST changed SEO'}}});
    await as('anon');assert.equal((await sitemap()).fingerprint,batch.fingerprint);
    await as('authenticated',admin);await write({...req,action:'publish',expected_version:2});
    await as('anon');assert.notEqual((await sitemap()).fingerprint,batch.fingerprint);
  });
  await t.test('RPCs never expose drafts to anon or unauthorized users and reject abusive arguments',async()=>{
    await assert.rejects(db.query('select * from cms_translations'),/permission denied/);
    await assert.rejects(route('arbitrary-table'),/Invalid public route/);
    await assert.rejects(route('blog','en','',0),/Invalid public route/);
    await assert.rejects(sitemap(null,501),/Invalid sitemap batch/);
    await as('authenticated',stranger);
    assert.equal((await db.query('select * from cms_translations')).rows.length,0);
    assert.equal((await route('article','en','dev-test-private-draft')).publications.length,0);
  });
  await db.close();
});
