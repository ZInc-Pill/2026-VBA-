-- Additive development migration. No seed data, public-site cutover or policy relaxation.
begin;
alter table public.cms_media add column width integer, add column height integer,
  add constraint cms_media_dimensions check ((width is null and height is null) or (width is not null and height is not null and width between 1 and 16000 and height between 1 and 16000));
create unique index cms_page_key_translation_unique on public.cms_translations(locale,(content->'data'->>'page_key')) where kind='page' and coalesce(content->'data'->>'page_key','')<>'';
create unique index cms_page_key_publication_unique on public.cms_publications(locale,(snapshot->'content'->'data'->>'page_key')) where kind='page' and coalesce(snapshot->'content'->'data'->>'page_key','')<>'';

alter function public.cms_valid_document(jsonb,integer) rename to cms_valid_document_v1;
create function public.cms_valid_document(n jsonb, depth integer default 0) returns boolean
language plpgsql immutable set search_path='' as $$
declare typ text:=n->>'type'; k text; child jsonb;
begin
  if depth>30 or jsonb_typeof(n) is distinct from 'object' or typ is null then return false; end if;
  if typ not in ('image','table','tableRow','tableCell','tableHeader') then return public.cms_valid_document_v1(n,depth); end if;
  for k in select jsonb_object_keys(n) loop
    if k not in ('type','attrs','content') then return false; end if;
  end loop;
  if typ='image' then
    if n ? 'content' or jsonb_typeof(n->'attrs') is distinct from 'object' or coalesce(n->'attrs'->>'mediaId','') !~ '^[0-9a-f-]{36}$' then return false; end if;
    for k in select jsonb_object_keys(n->'attrs') loop
      if k not in ('mediaId','caption') or jsonb_typeof(n->'attrs'->k) is distinct from 'string' then return false; end if;
    end loop;
    return true;
  end if;
  if n ? 'attrs' then
    for k in select jsonb_object_keys(n->'attrs') loop
      if typ<>'table' or k<>'caption' or jsonb_typeof(n->'attrs'->k) is distinct from 'string' then return false; end if;
    end loop;
  end if;
  if jsonb_typeof(n->'content') is distinct from 'array' or jsonb_array_length(n->'content')=0 then return false; end if;
  for child in select value from jsonb_array_elements(n->'content') loop
    if typ='table' and child->>'type'<>'tableRow' then return false; end if;
    if typ='tableRow' and child->>'type' not in ('tableCell','tableHeader') then return false; end if;
    if typ in ('tableCell','tableHeader') and child->>'type' not in ('paragraph','bulletList','orderedList') then return false; end if;
    if not public.cms_valid_document(child,depth+1) then return false; end if;
  end loop;
  return true;
exception when others then return false;
end $$;
revoke all on function public.cms_valid_document(jsonb,integer) from public;

alter function public.cms_validate_content(jsonb,text,boolean) rename to cms_validate_content_v1;
create function public.cms_validate_content(c jsonb, kind text, publishing boolean) returns void
language plpgsql set search_path='' as $$
declare legacy jsonb:=c-'cover_caption'-'show_toc'-'sources'; k text; source jsonb; image_node jsonb; image_id uuid; extra text[];
begin
  if jsonb_typeof(c) is distinct from 'object' or octet_length(c::text)>500000 then raise exception 'Invalid content size or shape'; end if;
  if (c ? 'cover_caption' or c ? 'show_toc' or c ? 'sources') and kind<>'article' then raise exception 'Editorial fields belong to articles'; end if;
  if c ? 'cover_caption' and jsonb_typeof(c->'cover_caption') is distinct from 'string' then raise exception 'Caption must be text'; end if;
  if c ? 'show_toc' and jsonb_typeof(c->'show_toc') is distinct from 'boolean' then raise exception 'Table of contents must be boolean'; end if;
  if c ? 'sources' then
    if jsonb_typeof(c->'sources') is distinct from 'array' or jsonb_array_length(c->'sources')>50 then raise exception 'Invalid sources'; end if;
    for source in select value from jsonb_array_elements(c->'sources') loop
      if jsonb_typeof(source->'label') is distinct from 'string' or length(trim(source->>'label'))=0 or coalesce(source->>'url','') !~ '^https://[^[:space:]\\]+$' then raise exception 'Source label and HTTPS URL required'; end if;
      for k in select jsonb_object_keys(source) loop if k not in ('label','url') then raise exception 'Unsupported source field'; end if; end loop;
    end loop;
  end if;
  extra:=case kind when 'page' then array['cta_label','cta_url'] when 'faq' then array['page_key'] when 'video' then array['collection_key'] else array[]::text[] end;
  foreach k in array extra loop
    if c->'data' ? k and jsonb_typeof(c->'data'->k) is distinct from 'string' then raise exception 'Text field required: %',k; end if;
    if k='cta_url' and coalesce(c->'data'->>k,'')<>'' and c->'data'->>k !~ '^(https://[^[:space:]\\]+|/[^/[:space:]\\][^[:space:]\\]*)$' then raise exception 'Valid HTTPS or internal CTA URL required'; end if;
  end loop;
  legacy:=jsonb_set(legacy,'{data}',(legacy->'data')-extra);
  perform public.cms_validate_content_v1(legacy,kind,publishing);
  -- Inline images refer to the same approved/alt-text media associations as covers.
  for image_node in select value from jsonb_path_query(c->'body','$.** ? (@.type == "image")') as nodes(value) loop
    image_id:=(image_node->'attrs'->>'mediaId')::uuid;
    if not exists(select 1 from jsonb_array_elements(c->'media') m where m->>'id'=image_id::text) then raise exception 'Inline image must be selected in article media'; end if;
    if publishing and not exists(select 1 from public.cms_media where id=image_id and approved and width is not null and height is not null) then raise exception 'Inline image needs approved media and dimensions'; end if;
  end loop;
end $$;
revoke all on function public.cms_validate_content(jsonb,text,boolean) from public;

-- A no-op republish or SEO-only edit must not refresh the article modification date.
-- History also preserves first publication across unpublish/republish cycles.
create function public.cms_publication_dates() returns trigger
language plpgsql security definer set search_path='' as $$
declare first_date timestamptz; previous_snapshot jsonb; previous_date timestamptz;
begin
  if tg_op='UPDATE' then
    new.published_at:=old.published_at;
    if (new.snapshot->'content')-'seo' is not distinct from (old.snapshot->'content')-'seo' then new.updated_at:=old.updated_at; end if;
  else
    select min(created_at) into first_date from public.cms_publication_logs where translation_id=new.translation_id and action='publish';
    if first_date is not null then
      new.published_at:=first_date;
      select r.snapshot,l.created_at into previous_snapshot,previous_date from public.cms_publication_logs l join public.cms_revisions r on r.id=l.revision_id where l.translation_id=new.translation_id and l.action='publish' order by l.id desc limit 1;
      if (new.snapshot->'content')-'seo' is not distinct from (previous_snapshot->'content')-'seo' then
        -- Find the beginning of the latest run of identical substantive content.
        select min(l.created_at) into new.updated_at from public.cms_publication_logs l join public.cms_revisions r on r.id=l.revision_id
        where l.translation_id=new.translation_id and l.action='publish'
          and l.id>coalesce((select max(l2.id) from public.cms_publication_logs l2 join public.cms_revisions r2 on r2.id=l2.revision_id where l2.translation_id=new.translation_id and l2.action='publish' and (r2.snapshot->'content')-'seo' is distinct from (new.snapshot->'content')-'seo'),0);
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.cms_publication_dates() from public;
create trigger cms_publication_dates before insert or update on public.cms_publications for each row execute function public.cms_publication_dates();
commit;
