-- Provider-independent acceptance boundary only. No model, job worker, or scheduling is enabled.
begin;
create table public.cms_ai_acceptances (
  actor_id uuid not null references auth.users(id),
  proposal_id uuid not null,
  request_key uuid not null,
  proposal jsonb not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key(actor_id, proposal_id),
  unique(actor_id, request_key)
);
alter table public.cms_ai_acceptances enable row level security;
revoke all on public.cms_ai_acceptances from public, anon, authenticated;
grant select on public.cms_ai_acceptances to authenticated;
create policy admin_read on public.cms_ai_acceptances for select to authenticated using(public.cms_is_admin());

create function public.cms_accept_ai_proposal(p_request_key uuid, p_proposal jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  previous public.cms_ai_acceptances;
  source_row public.cms_translations;
  current_revision uuid;
  result jsonb;
  target_id uuid := (p_proposal->'target'->>'entry_id')::uuid;
  source_id uuid := (p_proposal->'source'->>'entry_id')::uuid;
  v_proposal_id uuid := (p_proposal->>'id')::uuid;
  operation text := p_proposal->>'operation';
  target_locale text := p_proposal->'target'->>'locale';
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_request_key is null or v_proposal_id is null or source_id is null or target_id is distinct from source_id
    or p_proposal->'contract_version' is distinct from '1'::jsonb
    or p_proposal->>'status' is distinct from 'proposed'
    or p_proposal->'evidence'->'human_review_required' is distinct from 'true'::jsonb
    or operation is null or operation not in ('draft','rewrite','translate','seo')
    or target_locale is null or target_locale not in ('en','ka')
    or octet_length(p_proposal::text)>500000 then raise exception 'Invalid editable proposal'; end if;
  -- Distinct namespace from normal content requests; exact retries work even after acceptance advances the source version.
  perform pg_advisory_xact_lock(hashtextextended('ai:'||auth.uid()::text||v_proposal_id::text,0));
  select * into previous from public.cms_ai_acceptances a where a.actor_id=auth.uid() and a.proposal_id=v_proposal_id;
  if found then
    if previous.proposal <> p_proposal or previous.request_key <> p_request_key then raise exception 'Proposal already accepted with different input' using errcode='23505'; end if;
    return previous.response;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_request_key::text,0));
  if exists(select 1 from public.cms_requests r where r.actor_id=auth.uid() and r.request_key=p_request_key) then
    raise exception 'Idempotency key already used' using errcode='23505';
  end if;
  -- Both languages share the stable entry lock also used by cms_write.
  perform pg_advisory_xact_lock(hashtextextended(source_id::text,0));
  select * into source_row from public.cms_translations where entry_id=source_id and locale=p_proposal->'source'->>'locale' for update;
  if source_row.id is null or source_row.kind <> 'article' then raise exception 'Article source required'; end if;
  select id into current_revision from public.cms_revisions where translation_id=source_row.id and version=source_row.version;
  if source_row.version is distinct from (p_proposal->'source'->>'version')::integer or current_revision is distinct from (p_proposal->'source'->>'revision_id')::uuid then
    raise exception 'Source revision conflict: review the current article' using errcode='40001';
  end if;
  if operation <> 'translate' and (target_locale <> source_row.locale or (p_proposal->'target'->>'expected_version')::integer is distinct from source_row.version) then
    raise exception 'Invalid proposal target';
  end if;
  if p_proposal->'content'->'seo'->'noindex' is distinct from source_row.content->'seo'->'noindex' then
    raise exception 'AI suggestions cannot change indexing';
  end if;
  if operation='seo' and ((p_proposal->'content')-'seo'-'schema_version') is distinct from (source_row.content-'seo'-'schema_version') then
    raise exception 'SEO proposal cannot change article content';
  end if;
  result := public.cms_write(p_request_key,jsonb_build_object(
    'action','save','kind','article','entry_id',target_id,'locale',target_locale,
    'slug',p_proposal->'target'->>'slug','expected_version',p_proposal->'target'->'expected_version',
    'sort_order',(select sort_order from public.cms_entries where id=target_id),
    'content',p_proposal->'content'));
  insert into public.cms_ai_acceptances(actor_id,proposal_id,request_key,proposal,response)
    values(auth.uid(),v_proposal_id,p_request_key,p_proposal,result);
  return result;
end $$;
revoke all on function public.cms_accept_ai_proposal(uuid,jsonb) from public, anon;
grant execute on function public.cms_accept_ai_proposal(uuid,jsonb) to authenticated;
commit;
