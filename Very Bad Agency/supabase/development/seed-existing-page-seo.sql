-- DEVELOPMENT ONLY: selected project frewjafewmpgzzmgwdxe.
-- Run once after the Step 6 migrations, as the existing CMS administrator.
-- For the SQL Editor, a DBA may wrap this in a transaction and set
-- request.jwt.claim.sub to the already-authorized administrator's Auth UUID.
-- This does not create users, grant access, import visible page content, or overwrite edits.
-- Records use the same validated cms_write path and publication logs as the editor/API.
do $$
declare
  item jsonb; eid uuid; save_key uuid; publish_key uuid; c jsonb; ordinal integer := 0;
  result jsonb;
begin
  if not public.cms_is_admin() then raise exception 'Run as an existing CMS administrator'; end if;
  for item in select value from jsonb_array_elements($data$[
    {"key":"home","title":"Very Bad Agency | Digital Pharmacy & Design Studio","description":"We are a Digital Pharmacy. We cure bad design. Top-tier UX/UI, Motion Design, and Web Development agency in Tbilisi."},
    {"key":"about","title":"About Us | Very Bad Agency - Digital Pharmacy","description":"Meet Very Bad Agency, an independent digital studio in Tbilisi combining strategy, design, and development to build clear, purposeful digital experiences."},
    {"key":"services","title":"Services | Very Bad Agency - UX/UI, Motion Design, Web Development","description":"Explore UX/UI design, brand identity, motion design, 3D design, and web development services from Very Bad Agency."},
    {"key":"works","title":"Our Work | Very Bad Agency - Portfolio & Case Studies","description":"Explore projects by Very Bad Agency, including brand experiences, motion design, and websites built around strategic design and technical excellence."},
    {"key":"contact","title":"Contact Us | Very Bad Agency - Let's Work Together","description":"Contact Very Bad Agency to discuss your brand, website, or digital experience. Schedule a meeting or reach our independent studio at lab@verybad.agency."}
  ]$data$::jsonb) loop
    ordinal := ordinal + 1;
    eid := ('60000000-0000-4000-8000-' || lpad(ordinal::text,12,'0'))::uuid;
    save_key := ('61000000-0000-4000-8000-' || lpad(ordinal::text,12,'0'))::uuid;
    publish_key := ('62000000-0000-4000-8000-' || lpad(ordinal::text,12,'0'))::uuid;
    if exists(select 1 from public.cms_translations where entry_id=eid and locale='en') then
      if not exists(select 1 from public.cms_translations where entry_id=eid and kind='page' and locale='en'
        and content->'data'->>'page_key'='site-seo:' || (item->>'key')) then
        raise exception 'Reserved SEO entry ID already used for another record';
      end if;
      continue; -- Never overwrite later owner edits, drafts, or publication state.
    end if;
    if exists(select 1 from public.cms_translations where kind='page' and locale='en'
      and content->'data'->>'page_key'='site-seo:' || (item->>'key')) then
      raise exception 'SEO page key already belongs to another entry; inspect before seeding';
    end if;
    c := jsonb_build_object('schema_version',1,'title',item->>'title','summary',item->>'description',
      'introduction','','body',jsonb_build_object('type','doc','content',jsonb_build_array(
        jsonb_build_object('type','paragraph','content',jsonb_build_array(jsonb_build_object('type','text','text',item->>'description'))))),
      'data',jsonb_build_object('page_key','site-seo:' || (item->>'key')),
      'seo',jsonb_build_object('title',item->>'title','description',item->>'description','noindex',false),
      'media','[]'::jsonb,'links','[]'::jsonb);
    result := public.cms_write(save_key,jsonb_build_object('action','save','entry_id',eid,'kind','page','locale','en',
      'slug','site-seo-' || (item->>'key'),'sort_order',ordinal,'expected_version',0,'content',c));
    perform public.cms_write(publish_key,jsonb_build_object('action','publish','entry_id',eid,'kind','page','locale','en',
      'slug','site-seo-' || (item->>'key'),'sort_order',ordinal,'expected_version',(result->>'version')::integer));
  end loop;
end $$;
