-- Fresh, route-scoped reads of publication snapshots. No draft access or cache.
begin;

create index cms_publications_article_page_idx on public.cms_publications(locale, published_at desc, entry_id)
  where kind='article';
create index cms_publications_entry_locale_idx on public.cms_publications(entry_id, locale);
create index cms_publications_links_idx on public.cms_publications using gin ((snapshot->'content'->'links') jsonb_path_ops);
create index cms_publications_collection_idx on public.cms_publications(kind,locale,(snapshot->'content'->'data'->>'collection_key'));
create index cms_publications_section_idx on public.cms_publications(kind,locale,(snapshot->'content'->'data'->>'page_key'));

-- A tiny generation marker detects changes while streaming sitemap batches.
-- It stores no content and is not a rendered-page cache.
create table public.cms_publication_state (
  id boolean primary key default true check(id),
  generation bigint not null default 1
);
insert into public.cms_publication_state(id) values(true);
alter table public.cms_publication_state enable row level security;
revoke all on public.cms_publication_state from anon,authenticated;
grant select on public.cms_publication_state to anon,authenticated;
create policy public_generation_read on public.cms_publication_state for select to anon,authenticated using(true);
create function public.cms_publication_generation() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.cms_publication_state set generation=generation+1 where id;
  return null;
end $$;
revoke all on function public.cms_publication_generation() from public;
create trigger cms_publication_generation after insert or update or delete on public.cms_publications
for each statement execute function public.cms_publication_generation();

-- SECURITY INVOKER deliberately retains table grants and RLS. Each bundle is
-- produced by one statement, so its content, SEO, dependencies and count agree.
create function public.cms_public_route(p_route text, p_locale text default 'en', p_slug text default '', p_page integer default 1, p_category text default '')
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
  if p_route is null or p_route not in ('blog','article','ai-video','site-seo') or p_locale is null or p_locale not in ('en','ka')
    or p_page is null or p_page<1 or p_page>1000000 or p_slug is null or length(p_slug)>250 or p_category is null or length(p_category)>250 then
    raise exception 'Invalid public route query' using errcode='22023';
  end if;
  with eligible as not materialized (
    select p.* from public.cms_publications p where p.kind='article' and p.locale=p_locale
  ), categories as (
    select c.entry_id as id,c.slug,c.snapshot->'content'->>'title' as title
    from public.cms_publications c where p_route='blog' and c.kind='category' and c.locale=p_locale
      and exists(select 1 from eligible a where a.snapshot->'content'->'links' @> jsonb_build_array(jsonb_build_object('id',c.entry_id::text,'relation','category')))
  ), filtered as not materialized (
    select a.* from eligible a where p_category='' or exists (
      select 1 from categories c where c.slug=p_category and a.snapshot->'content'->'links' @> jsonb_build_array(jsonb_build_object('id',c.id::text,'relation','category'))
    )
  ), selected as (
    select a.* from filtered a where p_route='blog' order by a.published_at desc,a.entry_id limit 9 offset ((p_page-1)::bigint*9)
  ), requested_article as (
    select p.* from public.cms_publications p where p_route='article' and p.kind='article' and p.locale=p_locale and p.slug=p_slug
  ), roots as (
    select * from selected
    union
    select p.* from public.cms_publications p where p_route='article' and p.kind='article' and (
      p.entry_id in (select a.entry_id from requested_article a) or (p.locale=p_locale and exists (
        select 1 from requested_article a where a.snapshot->'content'->'links' @> jsonb_build_array(jsonb_build_object('id',p.entry_id::text,'relation','related'))
      ))
    )
    union
    select p.* from public.cms_publications p where p.kind='page' and (
      (p_route='blog' and p.snapshot->'content'->'data'->>'page_key'='blog') or
      (p_route='site-seo' and p.locale='en' and p.snapshot->'content'->'data'->>'page_key' in ('site-seo:home','site-seo:about','site-seo:services','site-seo:works','site-seo:contact')) or
      (p_route='ai-video' and p.locale=p_locale and p.snapshot->'content'->'data'->>'page_key' in ('ai-video','ai-video-contact'))
    )
    union
    select p.* from public.cms_publications p where p_route='ai-video' and p.locale=p_locale and (
      (p.kind='video' and p.snapshot->'content'->'data'->>'collection_key'='ai-video') or
      (p.kind='faq' and p.snapshot->'content'->'data'->>'page_key'='ai-video')
    )
  ), bundle as (
    select * from roots
    union
    select d.* from public.cms_publications d where d.kind in ('author','category') and exists (
      select 1 from roots r where d.locale=r.locale and r.snapshot->'content'->'links' @> jsonb_build_array(jsonb_build_object('id',d.entry_id::text,'relation',d.kind))
    )
  )
  select jsonb_build_object(
    'publications',coalesce((select jsonb_agg(to_jsonb(b) order by b.translation_id) from bundle b),'[]'::jsonb),
    'media',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'path',m.path,'mime_type',m.mime_type,'approved',m.approved,'width',m.width,'height',m.height) order by m.id)
      from public.cms_media m where m.approved and exists(select 1 from bundle b where b.snapshot->'content'->'media' @> jsonb_build_array(jsonb_build_object('id',m.id::text)))),'[]'::jsonb),
    'listing',case when p_route='blog' then jsonb_build_object(
      'count',(select count(*) from filtered),
      'indexable_count',(select count(*) from eligible a where a.snapshot->'content'->'seo'->>'noindex'='false'),
      'has_listing',p_locale='en' or exists(select 1 from eligible) or exists(select 1 from roots p where p.kind='page' and p.locale=p_locale and p.snapshot->'content'->'data'->>'page_key'='blog'),
      'alternate_locales',coalesce((select jsonb_agg(p.locale order by p.locale) from roots p where p.kind='page' and p.snapshot->'content'->'data'->>'page_key'='blog'
        and p.snapshot->'content'->'seo'->>'noindex'='false' and exists(select 1 from public.cms_publications a where a.kind='article' and a.locale=p.locale and a.snapshot->'content'->'seo'->>'noindex'='false')),'[]'::jsonb),
      'categories',coalesce((select jsonb_agg(to_jsonb(c) order by c.title,c.id) from categories c),'[]'::jsonb)
    ) else null end
  ) into result;
  return result;
end $$;
revoke all on function public.cms_public_route(text,text,text,integer,text) from public;
grant execute on function public.cms_public_route(text,text,text,integer,text) to anon,authenticated;

-- Compact keyset batches exclude article bodies/media. A fingerprint lets the
-- server detect intervening publications and retry rather than mix revisions.
create function public.cms_public_sitemap(p_after uuid default null,p_limit integer default 500)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
  if p_limit is null or p_limit<1 or p_limit>500 then raise exception 'Invalid sitemap batch size' using errcode='22023'; end if;
  with batch as (
    select p.translation_id,p.entry_id,p.revision_id,p.kind,p.locale,p.slug,p.updated_at,
      p.snapshot->'content'->'data'->>'page_key' as page_key,
      (p.snapshot->'content'->'seo'->>'noindex')::boolean as noindex
    from public.cms_publications p where (p_after is null or p.translation_id>p_after) and
      (p.kind='article' or (p.kind='page' and p.snapshot->'content'->'data'->>'page_key' in ('blog','site-seo:home','site-seo:about','site-seo:services','site-seo:works','site-seo:contact')))
    order by p.translation_id limit p_limit
  )
  select jsonb_build_object(
    'fingerprint',(select md5(generation::text) from public.cms_publication_state where id),
    'records',coalesce((select jsonb_agg(to_jsonb(b)-'revision_id' order by b.translation_id) from batch b),'[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function public.cms_public_sitemap(uuid,integer) from public;
grant execute on function public.cms_public_sitemap(uuid,integer) to anon,authenticated;
commit;
