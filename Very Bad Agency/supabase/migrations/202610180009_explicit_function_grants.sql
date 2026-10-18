-- Supabase may grant EXECUTE directly to anon/authenticated through default ACLs.
-- REVOKE FROM PUBLIC alone does not remove those independent grants. Normalize
-- only this CMS's functions; leave project-wide defaults and other schemas alone.
begin;

revoke all on function
  public.cms_is_admin(),
  public.cms_valid_document_v1(jsonb,integer),
  public.cms_valid_document(jsonb,integer),
  public.cms_validate_content_v1(jsonb,text,boolean),
  public.cms_validate_content_v2(jsonb,text,boolean),
  public.cms_validate_content(jsonb,text,boolean),
  public.cms_write(uuid,jsonb),
  public.cms_write_internal(uuid,uuid,uuid,jsonb),
  public.cms_approve_media(uuid,boolean),
  public.cms_save_seo(uuid,jsonb),
  public.cms_register_automation_credential(uuid,text,text,text[],timestamptz,uuid[],boolean),
  public.cms_revoke_automation_credential(uuid),
  public.cms_list_automation_credentials(),
  public.cms_automation_write(text,uuid,jsonb),
  public.cms_public_route(text,text,text,integer,text),
  public.cms_public_sitemap(uuid,integer),
  public.cms_publication_generation(),
  public.cms_publication_dates(),
  public.cms_substantive_content(jsonb),
  public.cms_accept_ai_proposal(uuid,jsonb)
from public,anon,authenticated;

-- Database membership checks still protect each administrative entry point.
grant execute on function
  public.cms_is_admin(),
  public.cms_write(uuid,jsonb),
  public.cms_approve_media(uuid,boolean),
  public.cms_save_seo(uuid,jsonb),
  public.cms_register_automation_credential(uuid,text,text,text[],timestamptz,uuid[],boolean),
  public.cms_revoke_automation_credential(uuid),
  public.cms_list_automation_credentials(),
  public.cms_accept_ai_proposal(uuid,jsonb)
to authenticated;

-- Reads retain SECURITY INVOKER/RLS. Automation retains its scoped token gate.
grant execute on function
  public.cms_public_route(text,text,text,integer,text),
  public.cms_public_sitemap(uuid,integer),
  public.cms_automation_write(text,uuid,jsonb)
to anon,authenticated;

commit;
