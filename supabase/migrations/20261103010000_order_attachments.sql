-- Original order photo/PDF (pending item "orderFile"). The ordering chemist attaches the handwritten
-- order, a photo or a PDF; only members of the order's two parties (chemist + distributor) can see it.
-- Files are immutable: there is no update/delete policy, and a retry with the same id is idempotent.
-- Attaching a file never changes quantities, status, bills or stock.

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('order-files', 'order-files', false, 10485760, array[
  'image/jpeg','image/png','image/webp','application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv'])
on conflict (id) do nothing;

create table public.order_attachments (
  id uuid primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  chemist_id uuid not null references public.businesses(id) on delete cascade,
  uploaded_by uuid not null,
  file_path text not null unique,
  file_name text not null check (length(file_name) between 1 and 120),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now()
);
create index order_attachments_order_idx on public.order_attachments(order_id);
alter table public.order_attachments enable row level security;
revoke all on public.order_attachments from anon, authenticated;
grant select on public.order_attachments to authenticated;
grant all on public.order_attachments to service_role;
create policy order_attachments_party_read on public.order_attachments for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_attachments.order_id
    and (public.is_business_member(o.chemist_id) or public.is_business_member(o.distributor_id))));

-- Storage: <chemist_id>/<order_id>/<attachment_id>.<ext>. Only the ordering chemist's members upload,
-- only into an open order of that chemist; both parties read. No update or delete policies.
create policy order_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'order-files' and exists (
    select 1 from public.orders o where o.id::text = (storage.foldername(name))[2]
      and o.chemist_id::text = (storage.foldername(name))[1]
      and o.status <> 'cancelled' and public.is_business_member(o.chemist_id)));
create policy order_files_read on storage.objects for select to authenticated
  using (bucket_id = 'order-files' and exists (
    select 1 from public.orders o where o.id::text = (storage.foldername(name))[2]
      and o.chemist_id::text = (storage.foldername(name))[1]
      and (public.is_business_member(o.chemist_id) or public.is_business_member(o.distributor_id))));

create or replace function public.attach_order_file(p_id uuid, p_order uuid, p_path text, p_name text, p_mime text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare o public.orders%rowtype; sz bigint; nm text := btrim(coalesce(p_name, ''));
begin
  select * into o from public.orders where id = p_order;
  if o.id is null or not public.is_business_member(o.chemist_id) then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.order_attachments a where a.id = p_id and a.order_id = p_order and a.file_path = p_path) then
    return p_id; -- retry after a lost response
  end if;
  if o.status = 'cancelled' then raise exception 'order_closed'; end if;
  if p_mime is null or p_mime <> all (array['image/jpeg','image/png','image/webp','application/pdf','application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv']) then raise exception 'bad_file'; end if;
  if nm = '' then nm := 'order'; end if;
  nm := left(regexp_replace(nm, '[\r\n\t/\\]', ' ', 'g'), 120);
  if p_path is null or split_part(p_path, '/', 1) <> o.chemist_id::text or split_part(p_path, '/', 2) <> o.id::text
     or split_part(p_path, '/', 3) !~ ('^' || p_id::text || '\.[a-z0-9]{2,5}$') then raise exception 'bad_file'; end if;
  select coalesce((s.metadata->>'size')::bigint, 0) into sz from storage.objects s where s.bucket_id = 'order-files' and s.name = p_path;
  if not found then raise exception 'bad_file'; end if;
  if sz is null or sz <= 0 then sz := 1; end if; -- metadata can lag behind the object row; the bucket enforces the 10 MB limit
  if sz > 10485760 then raise exception 'bad_file'; end if;
  if (select count(*) from public.order_attachments where order_id = o.id) >= 5 then raise exception 'too_many_files'; end if;
  insert into public.order_attachments(id, order_id, chemist_id, uploaded_by, file_path, file_name, mime_type, size_bytes)
  values (p_id, o.id, o.chemist_id, auth.uid(), p_path, nm, p_mime, sz);
  -- No file name in the audit log: it may describe a patient.
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), o.chemist_id, 'order', o.id, 'attach_file', jsonb_build_object('attachment', p_id, 'mime', p_mime));
  return p_id;
end $$;
revoke all on function public.attach_order_file(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.attach_order_file(uuid, uuid, text, text, text) to authenticated;
