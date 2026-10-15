begin;
-- Keep the bucket private: even approved files go through Storage RLS.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('cms-media','cms-media',false,10485760,array['image/jpeg','image/png','image/webp']);

create policy cms_media_read on storage.objects for select to anon, authenticated
using (bucket_id='cms-media' and exists(select 1 from public.cms_media m where m.path=name and m.approved));
create policy cms_media_admin_read on storage.objects for select to authenticated
using (bucket_id='cms-media' and public.cms_is_admin());
create policy cms_media_upload on storage.objects for insert to authenticated
with check (bucket_id='cms-media' and public.cms_is_admin() and exists(
  select 1 from public.cms_media m where m.path=name and not m.approved and m.created_by=auth.uid()
));
-- No overwrite/delete policy: immutable uploads keep existing revisions reproducible.
commit;
