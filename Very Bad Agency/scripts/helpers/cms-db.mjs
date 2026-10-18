import { readFileSync, readdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

// PostgreSQL semantics with a minimal local Auth/Storage harness, not a live Supabase service.
export async function createCmsTestDb() {
  const db = new PGlite();
  const admin = randomUUID(), stranger = randomUUID();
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
  for (const file of readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
  await db.query('insert into public.cms_admins(user_id) values($1)',[admin]);
  const as = async(role,id='') => {await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]); if(role!=='owner') await db.exec(`set role ${role}`);};
  const write = async(payload,key=randomUUID()) => (await db.query('select public.cms_write($1,$2::jsonb) as result',[key,JSON.stringify(payload)])).rows[0].result;
  const base = title => ({title,summary:'DEV TEST summary',introduction:'DEV TEST introduction',body:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'DEV TEST fixture only.'}]}]},data:{},seo:{title,description:'DEV TEST description',noindex:true},media:[],links:[]});
  return {db,admin,stranger,as,write,base};
}
