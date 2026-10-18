import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

test('CMS grants resist Supabase direct default EXECUTE grants without changing unrelated defaults', async () => {
  const db = new PGlite(), admin = randomUUID(), stranger = randomUUID();
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon,authenticated;
      grant execute on function auth.uid() to anon,authenticated;
      create schema storage;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
      alter table storage.objects enable row level security;
      grant usage on schema storage,public to anon,authenticated;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      alter default privileges in schema public grant execute on functions to anon,authenticated;
      create function public.unrelated_probe() returns integer language sql as $$ select 1 $$;
      insert into auth.users values('${admin}'),('${stranger}');`);
    const migration = '202610180009_explicit_function_grants.sql';
    for (const file of readdirSync('supabase/migrations').filter(x => x.endsWith('.sql') && x !== migration).sort()) {
      await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
    }
    const privilege = async (role, signature) => (await db.query('select has_function_privilege($1,$2,\'EXECUTE\') as allowed', [role, signature])).rows[0].allowed;
    // Reproduce the actual environment mismatch: PUBLIC revokes leave direct grants intact.
    assert.equal(await privilege('anon', 'public.cms_write(uuid,jsonb)'), true);
    assert.equal(await privilege('anon', 'public.cms_publication_dates()'), true);
    assert.equal(await privilege('authenticated', 'public.cms_validate_content(jsonb,text,boolean)'), true);
    const defaultsBefore = (await db.query('select defaclrole,defaclnamespace,defaclobjtype,defaclacl::text from pg_default_acl order by oid')).rows;
    await db.exec(readFileSync(`supabase/migrations/${migration}`, 'utf8'));

    const publicGates = new Set(['cms_public_route', 'cms_public_sitemap', 'cms_automation_write']);
    const adminGates = new Set(['cms_is_admin', 'cms_write', 'cms_approve_media', 'cms_save_seo',
      'cms_register_automation_credential', 'cms_revoke_automation_credential', 'cms_list_automation_credentials', 'cms_accept_ai_proposal']);
    const routines = (await db.query(`select p.proname,p.oid::regprocedure::text as signature,
      has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
      has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
      exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl where acl.grantee=0 and acl.privilege_type='EXECUTE') as public_execute
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and left(p.proname,4)='cms_' order by p.proname`)).rows;
    assert.equal(routines.length, 20);
    for (const routine of routines) {
      assert.equal(routine.public_execute, false, `${routine.signature}: PUBLIC`);
      assert.equal(routine.anon_execute, publicGates.has(routine.proname), `${routine.signature}: anon`);
      assert.equal(routine.authenticated_execute, publicGates.has(routine.proname) || adminGates.has(routine.proname), `${routine.signature}: authenticated`);
    }
    assert.deepEqual((await db.query('select defaclrole,defaclnamespace,defaclobjtype,defaclacl::text from pg_default_acl order by oid')).rows, defaultsBefore);
    assert.equal(await privilege('anon', 'public.unrelated_probe()'), true);
    assert.equal(await privilege('authenticated', 'public.unrelated_probe()'), true);
    await db.query('insert into public.cms_admins(user_id) values($1)', [admin]);
    const as = async (role, id = '') => {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
      await db.exec(`set role ${role}`);
    };

    await as('anon');
    await assert.rejects(db.query('select public.cms_write($1,$2::jsonb)', [randomUUID(), '{}']), /permission denied/);
    await assert.rejects(db.query('select public.cms_publication_dates()'), /permission denied/);
    await assert.rejects(db.query('select public.cms_automation_write($1,$2,$3::jsonb)', ['invalid', randomUUID(), '{}']), /Invalid automation credential/);
    await as('authenticated', stranger);
    await assert.rejects(db.query('select public.cms_list_automation_credentials()'), /Administrator access required/);
    await assert.rejects(db.query('select public.cms_validate_content($1::jsonb,$2,$3)', ['{}', 'page', false]), /permission denied/);
    await assert.rejects(db.query('select public.cms_write_internal($1,$2,$3,$4::jsonb)', [admin, null, randomUUID(), '{}']), /permission denied/);

    // Publication still reaches private validators/date+generation triggers as owner,
    // while authenticated membership and fresh anonymous reading remain operational.
    await as('authenticated', admin);
    const entry = randomUUID(), content = {
      schema_version: 1, title: 'DEV TEST grant correction', summary: 'DEV TEST only.', introduction: '',
      body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'DEV TEST isolated policy fixture.' }] }] },
      data: { page_key: 'site-seo:home' }, seo: { title: 'DEV TEST metadata', description: 'DEV TEST only.', noindex: true }, media: [], links: []
    };
    const request = { action: 'save', kind: 'page', entry_id: entry, locale: 'en', slug: 'dev-test-grants', expected_version: 0, content };
    await db.query('select public.cms_write($1,$2::jsonb)', [randomUUID(), JSON.stringify(request)]);
    await db.query('select public.cms_write($1,$2::jsonb)', [randomUUID(), JSON.stringify({ ...request, action: 'publish', expected_version: 1 })]);
    await as('anon');
    const published = (await db.query("select public.cms_public_route('site-seo','en') as bundle")).rows[0].bundle;
    assert.equal(published.publications.length, 1);
    assert.equal(published.publications[0].snapshot.content.title, content.title);
    assert.ok((await db.query('select generation from public.cms_publication_state')).rows[0].generation > 1);
  } finally {
    await db.close();
  }
});
