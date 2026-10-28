alter table public.bills add column if not exists file_path text;
create unique index if not exists bills_one_per_order on public.bills(order_id);
create unique index if not exists bills_number_per_distributor on public.bills(distributor_id, lower(bill_number));

create table public.party_payments (
  id uuid primary key default gen_random_uuid(),
  distributor_id uuid not null references public.businesses(id),
  chemist_id uuid not null references public.businesses(id),
  amount numeric(12,2) not null,
  paid_on date not null,
  method text not null,
  reference text,
  note text,
  recorded_by uuid not null,
  created_at timestamptz not null default now()
);
create index party_payments_pair on public.party_payments(distributor_id, chemist_id);
grant select on public.party_payments to authenticated;
grant all on public.party_payments to service_role;
alter table public.party_payments enable row level security;
create policy payments_read_parties on public.party_payments for select to authenticated
  using (public.is_business_member(distributor_id) or public.is_business_member(chemist_id));

create or replace function public.record_bill(p_order uuid, p_bill_number text, p_subtotal numeric, p_tax numeric, p_file_path text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare o record; bn text := btrim(coalesce(p_bill_number,'')); bid uuid;
begin
  select * into o from public.orders where id = p_order;
  if o.id is null or not public.is_business_member(o.distributor_id) then raise exception 'not_allowed'; end if;
  if o.status not in ('accepted','part_fulfilled') then raise exception 'order_not_ready'; end if;
  if exists(select 1 from public.bills where order_id = p_order) then raise exception 'already_billed'; end if;
  if length(bn) < 1 or length(bn) > 60 then raise exception 'bad_bill_number'; end if;
  if p_subtotal is null or p_subtotal < 0 or p_subtotal > 100000000 or p_tax is null or p_tax < 0 or p_tax > 100000000 then raise exception 'bad_amount'; end if;
  if p_file_path is null or split_part(p_file_path,'/',1) <> o.distributor_id::text or split_part(p_file_path,'/',2) <> o.id::text
     or not exists(select 1 from storage.objects s where s.bucket_id = 'bill-files' and s.name = p_file_path) then raise exception 'bad_file'; end if;
  if exists(select 1 from public.bills where distributor_id = o.distributor_id and lower(bill_number) = lower(bn)) then raise exception 'duplicate_bill_number'; end if;
  insert into public.bills(order_id, distributor_id, chemist_id, bill_number, subtotal, tax_total, grand_total, issued_by, file_path)
  values (o.id, o.distributor_id, o.chemist_id, bn, round(p_subtotal,2), round(p_tax,2), round(p_subtotal,2) + round(p_tax,2), auth.uid(), p_file_path)
  returning id into bid;
  update public.orders set status = 'billed', updated_at = now() where id = o.id;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), o.distributor_id, 'bill', bid, 'record', jsonb_build_object('order', o.id, 'total', round(p_subtotal,2) + round(p_tax,2)));
  return bid;
end $$;

create or replace function public.record_payment(p_distributor uuid, p_chemist uuid, p_amount numeric, p_paid_on date, p_method text, p_reference text, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare pid uuid;
begin
  if not public.is_business_member(p_distributor) then raise exception 'not_allowed'; end if;
  if not public.is_active_trade_link(p_distributor, p_chemist) then raise exception 'not_linked'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 or p_amount <> round(p_amount,2) then raise exception 'bad_amount'; end if;
  if p_paid_on is null or p_paid_on > current_date + 1 or p_paid_on < current_date - 3650 then raise exception 'bad_date'; end if;
  if p_method not in ('cash','upi','bank','cheque','other') then raise exception 'bad_method'; end if;
  if length(coalesce(p_reference,'')) > 60 or length(coalesce(p_note,'')) > 300 then raise exception 'text_too_long'; end if;
  insert into public.party_payments(distributor_id, chemist_id, amount, paid_on, method, reference, note, recorded_by)
  values (p_distributor, p_chemist, p_amount, p_paid_on, p_method, nullif(btrim(coalesce(p_reference,'')),''), nullif(btrim(coalesce(p_note,'')),''), auth.uid())
  returning id into pid;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_distributor, 'payment', pid, 'record', jsonb_build_object('chemist', p_chemist, 'amount', p_amount, 'method', p_method));
  return pid;
end $$;

revoke all on function public.record_bill(uuid,text,numeric,numeric,text), public.record_payment(uuid,uuid,numeric,date,text,text,text) from public, anon;
grant execute on function public.record_bill(uuid,text,numeric,numeric,text), public.record_payment(uuid,uuid,numeric,date,text,text,text) to authenticated;

create policy bill_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'bill-files' and exists (
    select 1 from public.orders o where o.id::text = (storage.foldername(name))[2]
      and o.distributor_id::text = (storage.foldername(name))[1] and public.is_business_member(o.distributor_id)));
create policy bill_files_read on storage.objects for select to authenticated
  using (bucket_id = 'bill-files' and (
    exists (select 1 from public.bills b where b.file_path = storage.objects.name
      and (public.is_business_member(b.distributor_id) or public.is_business_member(b.chemist_id)))
    or exists (select 1 from public.orders o where o.id::text = (storage.foldername(name))[2]
      and o.distributor_id::text = (storage.foldername(name))[1] and public.is_business_member(o.distributor_id))));