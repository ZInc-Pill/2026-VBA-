-- Development CMS. No existing website content is imported or connected.
begin;

create table public.cms_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.cms_admins enable row level security;
revoke all on public.cms_admins from anon, authenticated;

create function public.cms_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.cms_admins where user_id = auth.uid());
$$;
revoke all on function public.cms_is_admin() from public;
grant execute on function public.cms_is_admin() to authenticated;

create table public.cms_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('page','service','team','faq','contact','work','case_study','article','author','category','video')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, kind)
);

create table public.cms_media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  filename text not null,
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  approved boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$')
);

create table public.cms_translations (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null,
  kind text not null,
  locale text not null check (locale in ('en','ka')),
  slug text not null check (slug ~ '^[a-z0-9ა-ჰ]+(-[a-z0-9ა-ჰ]+)*$'),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  version integer not null default 1 check (version > 0),
  status text not null default 'draft' check (status in ('draft','published')),
  scheduled_at timestamptz, -- Stored only; scheduling is not operational.
  updated_at timestamptz not null default now(),
  foreign key(entry_id, kind) references public.cms_entries(id, kind),
  unique (entry_id, locale),
  unique (kind, locale, slug)
);

create table public.cms_links (
  translation_id uuid not null references public.cms_translations(id) on delete cascade,
  target_id uuid not null references public.cms_entries(id),
  relation text not null check (relation in ('author','category','related','case_study')),
  primary key (translation_id, relation, target_id)
);
create table public.cms_media_uses (
  translation_id uuid not null references public.cms_translations(id) on delete cascade,
  media_id uuid not null references public.cms_media(id),
  role text not null check (role in ('hero','social','gallery')),
  alt text not null,
  primary key (translation_id, role, media_id)
);

create table public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  translation_id uuid not null references public.cms_translations(id),
  version integer not null,
  snapshot jsonb not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (translation_id, version)
);
-- Only this immutable snapshot is public. Mutable drafts never share a public row.
create table public.cms_publications (
  translation_id uuid primary key references public.cms_translations(id),
  entry_id uuid not null references public.cms_entries(id),
  revision_id uuid not null references public.cms_revisions(id),
  kind text not null,
  locale text not null check (locale in ('en','ka')),
  slug text not null,
  snapshot jsonb not null,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, locale, slug)
);
create table public.cms_requests (
  actor_id uuid not null references auth.users(id),
  request_key uuid not null,
  payload jsonb not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key(actor_id, request_key)
);
create table public.cms_publication_logs (
  id bigint generated always as identity primary key,
  actor_id uuid not null references auth.users(id),
  translation_id uuid not null references public.cms_translations(id),
  revision_id uuid references public.cms_revisions(id),
  action text not null check (action in ('save','publish','unpublish')),
  request_key uuid not null,
  created_at timestamptz not null default now()
);
create index cms_entries_order_idx on public.cms_entries(kind, sort_order, id);
create index cms_translations_status_idx on public.cms_translations(kind, locale, status, updated_at desc);
create index cms_links_target_idx on public.cms_links(target_id);
create index cms_media_uses_media_idx on public.cms_media_uses(media_id);
create index cms_revisions_history_idx on public.cms_revisions(translation_id, created_at desc);
create index cms_publications_listing_idx on public.cms_publications(kind, locale, published_at desc);
create index cms_logs_translation_idx on public.cms_publication_logs(translation_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['cms_entries','cms_media','cms_translations','cms_links','cms_media_uses','cms_revisions','cms_publications','cms_requests','cms_publication_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy admin_read on public.%I for select to authenticated using (public.cms_is_admin())', t);
  end loop;
end $$;
grant select on public.cms_publications to anon;
create policy published_read on public.cms_publications for select to anon, authenticated using (true);
grant select on public.cms_media to anon;
create policy approved_media_read on public.cms_media for select to anon, authenticated using (approved);
grant insert on public.cms_media to authenticated;
create policy admin_media_insert on public.cms_media for insert to authenticated
with check (public.cms_is_admin() and not approved and created_by = auth.uid() and split_part(path,'/',1) = auth.uid()::text);

-- A restricted ProseMirror document: no raw HTML, executable attributes or CSS.
create function public.cms_valid_document(n jsonb, depth integer default 0) returns boolean
language plpgsql immutable set search_path = '' as $$
declare child jsonb; mark jsonb; k text; typ text := n->>'type';
begin
  if depth > 30 or jsonb_typeof(n) <> 'object' or typ is null or typ not in
    ('doc','paragraph','text','heading','bulletList','orderedList','listItem','blockquote','hardBreak','horizontalRule') then return false; end if;
  for k in select jsonb_object_keys(n) loop
    if k not in ('type','content','text','marks','attrs') then return false; end if;
  end loop;
  if typ = 'text' and jsonb_typeof(n->'text') is distinct from 'string' then return false; end if;
  if n ? 'attrs' then
    for k in select jsonb_object_keys(n->'attrs') loop
      if not ((typ='heading' and k='level' and n->'attrs'->>'level' in ('2','3')) or
              (typ='orderedList' and k='start' and n->'attrs'->>'start' ~ '^[0-9]{1,4}$')) then return false; end if;
    end loop;
  end if;
  if n ? 'marks' then
    for mark in select value from jsonb_array_elements(n->'marks') loop
      if mark->>'type' not in ('bold','italic','strike','link') or mark->>'type' is null then return false; end if;
      if mark->>'type' = 'link' and coalesce(mark->'attrs'->>'href','') !~ '^(https://|/[^/])' then return false; end if;
      if mark->>'type' <> 'link' and mark ? 'attrs' then return false; end if;
      for k in select jsonb_object_keys(mark) loop
        if k not in ('type','attrs') then return false; end if;
      end loop;
      if mark ? 'attrs' then
        for k in select jsonb_object_keys(mark->'attrs') loop
          if k not in ('href','target','rel','class') then return false; end if;
          if k='class' and mark->'attrs'->>k is not null then return false; end if;
        end loop;
      end if;
    end loop;
  end if;
  if n ? 'content' then
    for child in select value from jsonb_array_elements(n->'content') loop
      if not public.cms_valid_document(child,depth+1) then return false; end if;
    end loop;
  end if;
  return true;
exception when others then return false;
end $$;

create function public.cms_validate_content(c jsonb, kind text, publishing boolean) returns void
language plpgsql set search_path = '' as $$
declare k text; allowed text[]; text_body text; item jsonb;
begin
  if octet_length(c::text)>500000 or jsonb_typeof(c) <> 'object' then raise exception 'Invalid content size or shape'; end if;
  for k in select jsonb_object_keys(c) loop
    if k not in ('title','summary','introduction','body','data','seo','media','links') then raise exception 'Unknown content field: %',k; end if;
  end loop;
  foreach k in array array['title','summary','introduction'] loop
    if jsonb_typeof(c->k) is distinct from 'string' then raise exception 'Text field required: %',k; end if;
  end loop;
  if length(trim(coalesce(c->>'title',''))) = 0 then raise exception 'Title is required'; end if;
  if not public.cms_valid_document(c->'body') or c->'body'->>'type' is distinct from 'doc' then raise exception 'Invalid rich-text document'; end if;
  if jsonb_typeof(c->'data') is distinct from 'object' or jsonb_typeof(c->'seo') is distinct from 'object'
    or jsonb_typeof(c->'media') is distinct from 'array' or jsonb_typeof(c->'links') is distinct from 'array' then raise exception 'Invalid field types'; end if;
  allowed := case kind
    when 'page' then array['page_key'] when 'service' then array['destination_url']
    when 'team' then array['role','profile_url'] when 'faq' then array[]::text[]
    when 'contact' then array['email','phone','address','destination_url']
    when 'work' then array['destination_url'] when 'case_study' then array['outcomes']
    when 'article' then array[]::text[] when 'author' then array['profile_url']
    when 'category' then array[]::text[]
    when 'video' then array['media_url','captions_url','transcript','duration_seconds'] else array[]::text[] end;
  for k in select jsonb_object_keys(c->'data') loop
    if not k = any(allowed) then raise exception 'Unsupported % field: %',kind,k; end if;
    if jsonb_typeof(c->'data'->k) is distinct from 'string' then raise exception 'Text value required: %',k; end if;
    if k like '%_url' and coalesce(c->'data'->>k,'') <> '' and c->'data'->>k !~ '^https://[^[:space:]]+$' then raise exception 'HTTPS URL required: %',k; end if;
  end loop;
  for k in select jsonb_object_keys(c->'seo') loop
    if k not in ('title','description','noindex') then raise exception 'Unsupported SEO field'; end if;
  end loop;
  if jsonb_typeof(c->'seo'->'noindex') is distinct from 'boolean' then raise exception 'SEO noindex must be boolean'; end if;
  foreach k in array array['title','description'] loop
    if jsonb_typeof(c->'seo'->k) is distinct from 'string' then raise exception 'SEO text required: %',k; end if;
  end loop;
  if jsonb_array_length(c->'media')>50 or jsonb_array_length(c->'links')>100 then raise exception 'Too many content references'; end if;
  for item in select value from jsonb_array_elements(c->'media') loop
    for k in select jsonb_object_keys(item) loop
      if k not in ('id','role','alt') then raise exception 'Unsupported media field'; end if;
    end loop;
    if jsonb_typeof(item->'alt') is distinct from 'string' then raise exception 'Localized alt text field required'; end if;
  end loop;
  for item in select value from jsonb_array_elements(c->'links') loop
    for k in select jsonb_object_keys(item) loop
      if k not in ('id','relation') then raise exception 'Unsupported relationship field'; end if;
    end loop;
  end loop;
  if publishing then
    if length(trim(coalesce(c->'seo'->>'title','')))=0 or length(trim(coalesce(c->'seo'->>'description','')))=0 then raise exception 'SEO title and description required'; end if;
    select string_agg(value #>> '{}',' ') into text_body from jsonb_path_query(c->'body','$.**.text') as parts(value);
    if kind in ('article','case_study','page','service','faq','author') and length(trim(coalesce(text_body,'')))=0 then raise exception 'Body content required'; end if;
    if kind='article' and (length(trim(coalesce(c->>'summary','')))=0 or length(trim(coalesce(c->>'introduction','')))=0) then raise exception 'Article summary and introduction required'; end if;
    if kind='work' and (coalesce(c->'data'->>'destination_url','')='' or coalesce(c->>'summary','')='') then raise exception 'Work description and external destination required'; end if;
    if kind='video' and (coalesce(c->'data'->>'media_url','')='' or coalesce(c->>'summary','')='') then raise exception 'Video URL and description required'; end if;
    if kind='contact' and coalesce(c->'data'->>'email',c->'data'->>'phone',c->'data'->>'address','')='' then raise exception 'Contact details required'; end if;
  end if;
end $$;

-- One transaction handles manual and API writes, optimistic concurrency, history and logs.
create function public.cms_write(p_request_key uuid, p_request jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  prev public.cms_requests; tr public.cms_translations; ent public.cms_entries;
  op text := p_request->>'action'; eid uuid := (p_request->>'entry_id')::uuid;
  loc text := p_request->>'locale'; c jsonb := p_request->'content';
  ver integer := (p_request->>'expected_version')::integer;
  rev uuid; snap jsonb; result jsonb; link jsonb; medium jsonb; target public.cms_entries;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_request_key is null or eid is null or loc is null or loc not in ('en','ka') or ver is null or op is null or op not in ('save','publish','unpublish') then raise exception 'Invalid request'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_request_key::text,0));
  select * into prev from public.cms_requests where actor_id=auth.uid() and request_key=p_request_key;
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
  if op='save' then
    perform public.cms_validate_content(c,ent.kind,false);
    if tr.id is null then
      insert into public.cms_translations(entry_id,kind,locale,slug,content) values(eid,ent.kind,loc,trim(p_request->>'slug'),c) returning * into tr;
    else
      -- Published slugs remain stable until a separate redirect workflow exists.
      if exists(select 1 from public.cms_publications where translation_id=tr.id and slug<>trim(p_request->>'slug')) then raise exception 'Unpublish before changing a live slug; redirects are not implemented'; end if;
      update public.cms_translations set content=c,slug=trim(p_request->>'slug'),version=version+1,updated_at=now() where id=tr.id returning * into tr;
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
    insert into public.cms_revisions(translation_id,version,snapshot,created_by) values(tr.id,tr.version,snap,auth.uid()) returning id into rev;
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
  insert into public.cms_publication_logs(actor_id,translation_id,revision_id,action,request_key) values(auth.uid(),tr.id,rev,op,p_request_key);
  insert into public.cms_requests(actor_id,request_key,payload,response) values(auth.uid(),p_request_key,p_request,result);
  return result;
end $$;

create function public.cms_approve_media(p_id uuid, p_approved boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if not p_approved and exists(select 1 from public.cms_publications p, jsonb_array_elements(p.snapshot->'content'->'media') m where m->>'id'=p_id::text) then raise exception 'Unpublish referencing content before withdrawing media'; end if;
  if p_approved and not exists(select 1 from public.cms_media m join storage.objects o on o.name=m.path and o.bucket_id='cms-media' where m.id=p_id) then raise exception 'Upload must exist before approval'; end if;
  update public.cms_media set approved=p_approved where id=p_id;
  if not found then raise exception 'Media not found'; end if;
end $$;

revoke all on function public.cms_write(uuid,jsonb), public.cms_approve_media(uuid,boolean), public.cms_valid_document(jsonb,integer), public.cms_validate_content(jsonb,text,boolean) from public;
grant execute on function public.cms_write(uuid,jsonb), public.cms_approve_media(uuid,boolean) to authenticated;

commit;
