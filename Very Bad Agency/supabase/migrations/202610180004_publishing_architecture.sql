-- Development publishing architecture. No credentials, content cutover or production changes.
begin;
create table public.cms_automation_credentials (
  id uuid primary key,
  name text not null check(length(trim(name)) between 1 and 100),
  secret_hash text not null unique check(secret_hash ~ '^[0-9a-f]{64}$'),
  scopes text[] not null check(cardinality(scopes)>0 and array_position(scopes,null) is null and scopes <@ array['article:draft','seo:draft','article:publish']),
  allowed_entry_ids uuid[] check(allowed_entry_ids is null or (cardinality(allowed_entry_ids)>0 and array_position(allowed_entry_ids,null) is null)),
  publish_enabled boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check(expires_at>created_at),
  check(not ('seo:draft'=any(scopes)) or (allowed_entry_ids is not null and cardinality(allowed_entry_ids)>0))
);
alter table public.cms_automation_credentials enable row level security;
revoke all on public.cms_automation_credentials from public,anon,authenticated;
-- Hashes and tokens are never selectable through PostgREST, including by administrators.
alter table public.cms_revisions add column credential_id uuid references public.cms_automation_credentials(id);
alter table public.cms_requests add column credential_id uuid references public.cms_automation_credentials(id);
alter table public.cms_publication_logs add column credential_id uuid references public.cms_automation_credentials(id);
create index cms_logs_credential_idx on public.cms_publication_logs(credential_id,created_at desc) where credential_id is not null;

-- SQL remains the final authority, including clients that bypass HTTP validation.
alter function public.cms_validate_content(jsonb,text,boolean) rename to cms_validate_content_v2;
create function public.cms_validate_content(c jsonb, kind text, publishing boolean) returns void
language plpgsql set search_path='' as $$
declare value text;
begin
  if c ? 'schema_version' and c->'schema_version' is distinct from '1'::jsonb then raise exception 'Unsupported content schema version'; end if;
  if length(c->'seo'->>'title')>200 or length(c->'seo'->>'description')>500 then raise exception 'SEO title or description is too long'; end if;
  for value in select field.value #>> '{}' from jsonb_each(c->'data') field where field.key like '%_url'
    union all select x->'attrs'->>'href' from jsonb_path_query(c->'body','$.**.marks[*]') x where x->>'type'='link'
    union all select x->>'url' from jsonb_array_elements(coalesce(c->'sources','[]'::jsonb)) x
  loop
    if value<>'' and (value ~ '[[:space:]\\]' or value ~ '^https://[^/]*@' or (value !~ '^https://[^/[:space:]][^[:space:]]*$' and value !~ '^/[^/[:space:]][^[:space:]]*$')) then raise exception 'Invalid content URL'; end if;
  end loop;
  perform public.cms_validate_content_v2(c-'schema_version',kind,publishing);
end $$;
revoke all on function public.cms_validate_content(jsonb,text,boolean) from public;

create function public.cms_write_internal(p_actor_id uuid, p_credential_id uuid, p_request_key uuid, p_request jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  prev public.cms_requests; tr public.cms_translations; ent public.cms_entries;
  op text := p_request->>'action'; eid uuid := (p_request->>'entry_id')::uuid;
  loc text := p_request->>'locale'; c jsonb := p_request->'content';
  ver integer := (p_request->>'expected_version')::integer;
  rev uuid; snap jsonb; result jsonb; link jsonb; medium jsonb; target public.cms_entries;
begin
  if not exists(select 1 from public.cms_admins where user_id=p_actor_id) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if jsonb_typeof(p_request) is distinct from 'object' or octet_length(p_request::text)>550000 then raise exception 'Invalid request size or shape'; end if;
  if p_request_key is null or eid is null or loc is null or loc not in ('en','ka') or ver is null or op is null or op not in ('save','save_seo','publish','unpublish') then raise exception 'Invalid request'; end if;
  -- Serialize publication graph changes before taking entry locks. Otherwise an author
  -- could be withdrawn while another transaction publishes an article referencing it.
  -- Public reads and draft saves do not acquire this lock.
  if op in ('publish','unpublish') then perform pg_advisory_xact_lock(hashtextextended('cms-publication-graph-v1',0)); end if;
  if p_credential_id is not null then
    -- Namespace retry keys per credential without losing the owner audit identity.
    p_request_key := (substr(encode(sha256(convert_to(p_credential_id::text || ':' || p_request_key::text,'UTF8')),'hex'),1,32))::uuid;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor_id::text || p_request_key::text,0));
  select * into prev from public.cms_requests where actor_id=p_actor_id and request_key=p_request_key;
  if found then
    if prev.payload <> p_request then raise exception 'Idempotency key reused with a different payload' using errcode='23505'; end if;
    return prev.response;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(eid::text,0));
  select * into ent from public.cms_entries where id=eid for update;
  if not found then
    if op<>'save' or ver<>0 then raise exception 'Entry does not exist'; end if;
    insert into public.cms_entries(id,kind,sort_order) values(eid,p_request->>'kind',coalesce((p_request->>'sort_order')::integer,0)) returning * into ent;
  end if;
  if p_request->>'kind' is distinct from ent.kind then raise exception 'Entry type cannot change'; end if;
  select * into tr from public.cms_translations where entry_id=eid and locale=loc for update;
  if coalesce(tr.version,0)<>ver then raise exception 'Revision conflict: reload before saving' using errcode='40001'; end if;
  if op='save_seo' then
    if tr.id is null then raise exception 'SEO updates require an existing translation'; end if;
    if ent.kind not in ('article','page') then raise exception 'SEO API supports pages and articles only'; end if;
    c:=jsonb_set(tr.content,'{seo}',p_request->'seo');
    if p_request ? 'social_media' then
      if jsonb_typeof(p_request->'social_media') is distinct from 'array' or jsonb_array_length(p_request->'social_media')>1 or exists(select 1 from jsonb_array_elements(p_request->'social_media') m where m->>'role' is distinct from 'social') then raise exception 'At most one social media reference is permitted'; end if;
      c:=jsonb_set(c,'{media}',coalesce((select jsonb_agg(m) from jsonb_array_elements(c->'media') m where m->>'role'<>'social'),'[]'::jsonb) || p_request->'social_media');
    end if;
    op:='save';
  end if;
  if op='save' then
    perform public.cms_validate_content(c,ent.kind,false);
    c:=c || jsonb_build_object('schema_version',1);
    if tr.id is null then
      insert into public.cms_translations(entry_id,kind,locale,slug,content) values(eid,ent.kind,loc,case when p_request->>'action'='save_seo' then tr.slug else trim(p_request->>'slug') end,c) returning * into tr;
    else
      -- Published slugs remain stable until a separate redirect workflow exists.
      if tr.slug is distinct from (case when p_request->>'action'='save_seo' then tr.slug else trim(p_request->>'slug') end) and exists(select 1 from public.cms_publication_logs where translation_id=tr.id and action='publish') then raise exception 'Previously published slugs are locked until redirects are implemented'; end if;
      if ent.kind='page' and tr.content->'data'->>'page_key' is distinct from c->'data'->>'page_key' and exists(select 1 from public.cms_publication_logs where translation_id=tr.id and action='publish') then raise exception 'Published page identifiers are immutable'; end if;
      update public.cms_translations set content=c,slug=case when p_request->>'action'='save_seo' then tr.slug else trim(p_request->>'slug') end,version=version+1,updated_at=now() where id=tr.id returning * into tr;
    end if;
    update public.cms_entries set sort_order=coalesce((p_request->>'sort_order')::integer,sort_order) where id=eid returning * into ent;
    delete from public.cms_links where translation_id=tr.id;
    for link in select value from jsonb_array_elements(c->'links') loop
      select * into target from public.cms_entries where id=(link->>'id')::uuid;
      if not found or (link->>'relation'='author' and target.kind<>'author') or (link->>'relation'='category' and target.kind<>'category') or (link->>'relation'='related' and target.kind<>'article') or (link->>'relation'='case_study' and target.kind<>'case_study') then raise exception 'Invalid content relationship'; end if;
      insert into public.cms_links values(tr.id,target.id,link->>'relation');
    end loop;
    delete from public.cms_media_uses where translation_id=tr.id;
    for medium in select value from jsonb_array_elements(c->'media') loop
      insert into public.cms_media_uses values(tr.id,(medium->>'id')::uuid,medium->>'role',trim(coalesce(medium->>'alt','')));
    end loop;
    snap := jsonb_build_object('entry_id',eid,'kind',ent.kind,'locale',loc,'slug',tr.slug,'sort_order',ent.sort_order,'content',c);
    insert into public.cms_revisions(translation_id,version,snapshot,created_by,credential_id) values(tr.id,tr.version,snap,p_actor_id,p_credential_id) returning id into rev;
  else
    if tr.id is null then raise exception 'Save a draft first'; end if;
    select id,snapshot into rev,snap from public.cms_revisions where translation_id=tr.id and version=tr.version;
    if op='publish' then
      perform public.cms_validate_content(tr.content,ent.kind,true);
      if ent.kind='article' and not exists(select 1 from public.cms_links l join public.cms_publications p on p.entry_id=l.target_id and p.locale=loc where l.translation_id=tr.id and l.relation='author') then raise exception 'A published author in this language is required'; end if;
      if exists(select 1 from public.cms_links l where l.translation_id=tr.id and not exists(select 1 from public.cms_publications p where p.entry_id=l.target_id and p.locale=loc)) then raise exception 'Linked content must be published in this language'; end if;
      if ent.kind in ('article','work','video') and not exists(select 1 from public.cms_media_uses where translation_id=tr.id and role='hero') then raise exception 'Hero image/poster is required'; end if;
      if exists(select 1 from public.cms_media_uses u join public.cms_media m on m.id=u.media_id where u.translation_id=tr.id and (not m.approved or length(trim(u.alt))=0)) then raise exception 'Media must be approved and have localized alt text'; end if;
      insert into public.cms_publications(translation_id,entry_id,revision_id,kind,locale,slug,snapshot)
        values(tr.id,eid,rev,ent.kind,loc,tr.slug,snap)
        on conflict(translation_id) do update set revision_id=excluded.revision_id,slug=excluded.slug,snapshot=excluded.snapshot,updated_at=now();
      update public.cms_translations set status='published' where id=tr.id;
    else
      if exists(select 1 from public.cms_publications p, jsonb_array_elements(p.snapshot->'content'->'links') l where l->>'id'=eid::text and p.locale=loc and p.translation_id<>tr.id) then raise exception 'Unpublish referencing content first'; end if;
      delete from public.cms_publications where translation_id=tr.id;
      update public.cms_translations set status='draft' where id=tr.id;
    end if;
  end if;
  result := jsonb_build_object('entry_id',eid,'translation_id',tr.id,'version',tr.version,'revision_id',rev,'action',op);
  insert into public.cms_publication_logs(actor_id,translation_id,revision_id,action,request_key,credential_id) values(p_actor_id,tr.id,rev,op,p_request_key,p_credential_id);
  insert into public.cms_requests(actor_id,request_key,payload,response,credential_id) values(p_actor_id,p_request_key,p_request,result,p_credential_id);
  return result;
end $$;



revoke all on function public.cms_write_internal(uuid,uuid,uuid,jsonb) from public,anon,authenticated;
create or replace function public.cms_write(p_request_key uuid,p_request jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_request->>'action' not in ('save','publish','unpublish') then raise exception 'Invalid action'; end if;
  return public.cms_write_internal(auth.uid(),null,p_request_key,p_request);
end $$;
revoke all on function public.cms_write(uuid,jsonb) from public;
grant execute on function public.cms_write(uuid,jsonb) to authenticated;

create or replace function public.cms_approve_media(p_id uuid,p_approved boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  -- Shares publication ordering so approval cannot be withdrawn during publication.
  perform pg_advisory_xact_lock(hashtextextended('cms-publication-graph-v1',0));
  if not p_approved and exists(select 1 from public.cms_publications p, jsonb_array_elements(p.snapshot->'content'->'media') m where m->>'id'=p_id::text) then raise exception 'Unpublish referencing content before withdrawing media'; end if;
  if p_approved and not exists(select 1 from public.cms_media m join storage.objects o on o.name=m.path and o.bucket_id='cms-media' where m.id=p_id) then raise exception 'Upload must exist before approval'; end if;
  update public.cms_media set approved=p_approved where id=p_id;
  if not found then raise exception 'Media not found'; end if;
end $$;
revoke all on function public.cms_approve_media(uuid,boolean) from public;
grant execute on function public.cms_approve_media(uuid,boolean) to authenticated;

create function public.cms_save_seo(p_request_key uuid,p_request jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare kind text; k text;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  for k in select jsonb_object_keys(p_request) loop if k not in ('entry_id','locale','expected_version','seo','social_media') then raise exception 'Unsupported SEO request field'; end if; end loop;
  select e.kind into kind from public.cms_entries e where e.id=(p_request->>'entry_id')::uuid;
  if kind is null or kind not in ('article','page') then raise exception 'SEO updates require an existing page or article'; end if;
  return public.cms_write_internal(auth.uid(),null,p_request_key,p_request || jsonb_build_object('action','save_seo','kind',kind));
end $$;
revoke all on function public.cms_save_seo(uuid,jsonb) from public;
grant execute on function public.cms_save_seo(uuid,jsonb) to authenticated;

-- Generate a 256-bit random secret outside the database; submit only its SHA-256 hash.
create function public.cms_register_automation_credential(p_id uuid,p_name text,p_secret_hash text,p_scopes text[],p_expires_at timestamptz,p_allowed_entry_ids uuid[] default null,p_publish_enabled boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_expires_at<=clock_timestamp() or p_expires_at>clock_timestamp()+interval '366 days' then raise exception 'Credential expiry must be within one year'; end if;
  if p_publish_enabled and not ('article:publish'=any(p_scopes)) then raise exception 'Publication requires its separate scope'; end if;
  insert into public.cms_automation_credentials(id,name,secret_hash,scopes,allowed_entry_ids,publish_enabled,created_by,expires_at)
    values(p_id,p_name,p_secret_hash,p_scopes,p_allowed_entry_ids,p_publish_enabled,auth.uid(),p_expires_at);
  return p_id;
end $$;
create function public.cms_revoke_automation_credential(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  update public.cms_automation_credentials set revoked_at=coalesce(revoked_at,now()) where id=p_id;
  if not found then raise exception 'Credential not found'; end if;
end $$;
create function public.cms_list_automation_credentials() returns table(id uuid,name text,scopes text[],allowed_entry_ids uuid[],publish_enabled boolean,created_at timestamptz,expires_at timestamptz,revoked_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  return query select c.id,c.name,c.scopes,c.allowed_entry_ids,c.publish_enabled,c.created_at,c.expires_at,c.revoked_at from public.cms_automation_credentials c order by c.created_at desc,c.id;
end $$;
revoke all on function public.cms_register_automation_credential(uuid,text,text,text[],timestamptz,uuid[],boolean),public.cms_revoke_automation_credential(uuid),public.cms_list_automation_credentials() from public;
grant execute on function public.cms_register_automation_credential(uuid,text,text,text[],timestamptz,uuid[],boolean),public.cms_revoke_automation_credential(uuid),public.cms_list_automation_credentials() to authenticated;

-- Anonymous callers can reach this narrow gate, never its internal writer or token table.
create function public.cms_automation_write(p_token text,p_request_key uuid,p_request jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare credential public.cms_automation_credentials; op text:=p_request->>'action'; k text; target_kind text; required_scope text;
begin
  if p_token is null or p_token !~ '^vba_dev_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[0-9a-f]{64}$' then raise exception 'Invalid automation credential' using errcode='28000'; end if;
  -- Serialize revocation and writes for this credential.
  select * into credential from public.cms_automation_credentials where id=split_part(substr(p_token,9),'.',1)::uuid for update;
  if not found or credential.revoked_at is not null or credential.expires_at<=clock_timestamp() or credential.secret_hash<>encode(sha256(convert_to(p_token,'UTF8')),'hex') or not exists(select 1 from public.cms_admins where user_id=credential.created_by) then raise exception 'Invalid automation credential' using errcode='28000'; end if;
  required_scope:=case op when 'save' then 'article:draft' when 'save_seo' then 'seo:draft' when 'publish' then 'article:publish' end;
  if required_scope is null or not(required_scope=any(credential.scopes)) or (op='publish' and not credential.publish_enabled) then raise exception 'Automation scope does not permit this action' using errcode='42501'; end if;
  if credential.allowed_entry_ids is not null and not((p_request->>'entry_id')::uuid=any(credential.allowed_entry_ids)) then raise exception 'Automation scope does not permit this entry' using errcode='42501'; end if;
  if op='save_seo' then
    for k in select jsonb_object_keys(p_request) loop if k not in ('action','entry_id','locale','expected_version','seo','social_media') then raise exception 'Unsupported SEO request field'; end if; end loop;
    select e.kind into target_kind from public.cms_entries e where e.id=(p_request->>'entry_id')::uuid;
    if target_kind is null or target_kind not in ('article','page') then raise exception 'SEO updates require an existing page or article'; end if;
  else
    if p_request->>'kind' is distinct from 'article' then raise exception 'Automation may write articles only' using errcode='42501'; end if;
    for k in select jsonb_object_keys(p_request) loop if k not in ('action','entry_id','kind','locale','expected_version','slug','content','sort_order','confirm_publish') then raise exception 'Unsupported article request field'; end if; end loop;
    if op='publish' and p_request->'confirm_publish' is distinct from 'true'::jsonb then raise exception 'Explicit confirm_publish is required'; end if;
    target_kind:='article';
  end if;
  return public.cms_write_internal(credential.created_by,credential.id,p_request_key,p_request || jsonb_build_object('kind',target_kind));
end $$;
revoke all on function public.cms_automation_write(text,uuid,jsonb) from public;
grant execute on function public.cms_automation_write(text,uuid,jsonb) to anon,authenticated;

commit;
