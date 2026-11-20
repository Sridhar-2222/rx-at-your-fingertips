-- Owners find their staff's photos (owner, 20 Nov 2026: "Make owners find their staff's photos and change the
-- database permission"). Read only. No change to the drafts table policy (pages keep seeing only their own drafts);
-- the voice photo finder uses this function instead. Staff still see only their own captures.
-- Product photos and purchase bills only; sale slips are never included.
create or replace function public.find_capture_photos(p_business uuid)
returns table(id uuid, operation text, created_at timestamptz, photos jsonb, details jsonb, own boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  return query
    select d.id, d.operation::text, d.created_at, d.photos::jsonb, d.details::jsonb, d.created_by = auth.uid()
      from public.chemist_capture_drafts d
     where d.business_id = p_business and d.operation in ('product', 'purchase')
       and (d.created_by = auth.uid() or public.is_business_admin(p_business))
     order by d.created_at desc
     limit 500;
end $$;
revoke all on function public.find_capture_photos(uuid) from public, anon;
grant execute on function public.find_capture_photos(uuid) to authenticated;

-- Shop owners/admins may VIEW the photo files of their shop's product and purchase captures.
create or replace function public.can_owner_view_capture_object(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chemist_capture_drafts d
    where d.business_id::text = split_part(p_path, '/', 1) and d.id::text = split_part(p_path, '/', 2)
      and d.operation in ('product', 'purchase') and public.is_business_admin(d.business_id));
$$;
revoke all on function public.can_owner_view_capture_object(text) from public, anon;
grant execute on function public.can_owner_view_capture_object(text) to authenticated;
drop policy if exists capture_photo_owner_read on storage.objects;
create policy capture_photo_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'chemist-captures' and public.can_owner_view_capture_object(name));
