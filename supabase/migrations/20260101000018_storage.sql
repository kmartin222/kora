-- Storage buckets and access policies. All buckets are private (public =
-- false) — every read goes through a signed URL minted server-side, never a
-- long-lived public link (architecture plan §12).
--
-- Path convention, enforced by every policy below via storage.foldername():
--   {company_id}/{...rest}
-- The leading path segment is always the tenant, checked against the
-- caller's memberships exactly like every other table's company_id.

insert into storage.buckets (id, name, public)
values
  ('inspection-media', 'inspection-media', false),
  ('damage-media', 'damage-media', false),
  ('work-order-media', 'work-order-media', false),
  ('company-assets', 'company-assets', false),
  ('avatars', 'avatars', false)
on conflict (id) do nothing;

-- inspection-media / damage-media / work-order-media -----------------------
-- Same rule for all three: read/upload if you belong to the company in the
-- path; no update or delete policy at all (immutable evidence — see
-- inspection_media_update above, which only allows the *metadata* row's
-- deleted_at to be soft-set by leadership; the underlying object is kept).

create policy "company members can read operational media"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('inspection-media', 'damage-media', 'work-order-media')
    and auth_user_in_company((storage.foldername(name))[1]::uuid)
  );

create policy "company members can upload operational media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('inspection-media', 'damage-media', 'work-order-media')
    and auth_user_in_company((storage.foldername(name))[1]::uuid)
  );

-- company-assets --------------------------------------------------------
-- Logos and branding. Company admins manage it, everyone in the company can
-- view it (it's shown on shared screens like inspection PDFs).

create policy "company members can read company assets"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'company-assets'
    and auth_user_in_company((storage.foldername(name))[1]::uuid)
  );

create policy "company admins can manage company assets"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'company-assets'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['company_admin']::user_role_code[])
  );

create policy "company admins can replace company assets"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'company-assets'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['company_admin']::user_role_code[])
  )
  with check (
    bucket_id = 'company-assets'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['company_admin']::user_role_code[])
  );

create policy "company admins can remove company assets"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'company-assets'
    and auth_user_has_role((storage.foldername(name))[1]::uuid, array['company_admin']::user_role_code[])
  );

-- avatars -----------------------------------------------------------------
-- Path convention: {user_id}/{filename} — not company-scoped, since a
-- profile photo is a global-identity thing. Anyone can view any avatar
-- (harmless, and needed to render other employees' pictures); only the
-- owner can write their own.

create policy "anyone signed in can view avatars"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars');

create policy "users can upload their own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users can replace their own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users can remove their own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
