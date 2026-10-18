-- Schema version markers and social metadata do not imply an editorial update.
begin;
create function public.cms_substantive_content(c jsonb) returns jsonb
language sql immutable set search_path='' as $$
  select jsonb_set(c-'seo'-'schema_version','{media}',
    coalesce((select jsonb_agg(m order by position) from jsonb_array_elements(c->'media') with ordinality as uses(m,position) where m->>'role'<>'social'),'[]'::jsonb));
$$;
revoke all on function public.cms_substantive_content(jsonb) from public, anon, authenticated;
create or replace function public.cms_publication_dates() returns trigger
language plpgsql security definer set search_path='' as $$
declare first_date timestamptz; previous_snapshot jsonb;
begin
  if tg_op='UPDATE' then
    new.published_at:=old.published_at;
    if public.cms_substantive_content(new.snapshot->'content') is not distinct from public.cms_substantive_content(old.snapshot->'content') then new.updated_at:=old.updated_at; end if;
  else
    select min(created_at) into first_date from public.cms_publication_logs where translation_id=new.translation_id and action='publish';
    if first_date is not null then
      new.published_at:=first_date;
      select r.snapshot into previous_snapshot from public.cms_publication_logs l join public.cms_revisions r on r.id=l.revision_id where l.translation_id=new.translation_id and l.action='publish' order by l.id desc limit 1;
      if public.cms_substantive_content(new.snapshot->'content') is not distinct from public.cms_substantive_content(previous_snapshot->'content') then
        select min(l.created_at) into new.updated_at from public.cms_publication_logs l join public.cms_revisions r on r.id=l.revision_id
        where l.translation_id=new.translation_id and l.action='publish'
          and l.id>coalesce((select max(l2.id) from public.cms_publication_logs l2 join public.cms_revisions r2 on r2.id=l2.revision_id where l2.translation_id=new.translation_id and l2.action='publish' and public.cms_substantive_content(r2.snapshot->'content') is distinct from public.cms_substantive_content(new.snapshot->'content')),0);
      end if;
    end if;
  end if;
  return new;
end $$;
commit;
