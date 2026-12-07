-- Patient Connect answers (issue #682 plan, Stage 1.1; owner "Go Stage 1" / "next go to next feature", 7 Dec 2026).
-- A chemist answers a patient's medicine request in one of three ways: Available (ready), Can arrange (arranging), or
-- Not available (unavailable), optionally with the final price and a collect-by time. Additive: no row is changed,
-- the old three-argument call (p_id, p_status, p_reply) keeps working through the new defaults.

-- 1. New status 'arranging' + optional price (paise) and collect-by time.
alter table public.patient_preorders drop constraint if exists patient_preorders_status_check;
alter table public.patient_preorders add constraint patient_preorders_status_check
  check (status in ('requested', 'arranging', 'ready', 'unavailable', 'collected', 'cancelled'));
alter table public.patient_preorders
  add column if not exists price_paise integer check (price_paise between 0 and 100000000),
  add column if not exists collect_by timestamptz,
  add column if not exists answered_at timestamptz;

-- 2. Shop member answers. requested -> ready|arranging|unavailable; arranging -> ready|arranging|unavailable;
--    ready -> ready|collected|unavailable (ready/arranging again = update price or time).
drop function if exists public.respond_preorder(uuid, text, text);
create or replace function public.respond_preorder(p_id uuid, p_status text, p_reply text,
  p_price_paise integer default null, p_collect_by timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.patient_preorders;
begin
  select * into r from public.patient_preorders where id = p_id for update;
  if r.id is null or auth.uid() is null or not public.is_business_member(r.business_id) then raise exception 'not_allowed'; end if;
  if not ((r.status = 'requested' and p_status in ('ready', 'arranging', 'unavailable'))
       or (r.status = 'arranging' and p_status in ('ready', 'arranging', 'unavailable'))
       or (r.status = 'ready' and p_status in ('ready', 'collected', 'unavailable'))) then
    raise exception 'bad_status';
  end if;
  if length(coalesce(p_reply, '')) > 300 then raise exception 'text_too_long'; end if;
  if p_price_paise is not null and (p_price_paise < 0 or p_price_paise > 100000000) then raise exception 'bad_price'; end if;
  if p_collect_by is not null and (p_collect_by < now() - interval '1 hour' or p_collect_by > now() + interval '14 days') then
    raise exception 'bad_time';
  end if;
  update public.patient_preorders set
    status = p_status,
    shop_reply = coalesce(nullif(btrim(coalesce(p_reply, '')), ''), shop_reply),
    price_paise = case when p_status in ('ready', 'arranging') then coalesce(p_price_paise, price_paise) else price_paise end,
    collect_by = case when p_status in ('ready', 'arranging') then coalesce(p_collect_by, collect_by)
                      when p_status = 'unavailable' then null else collect_by end,
    answered_at = coalesce(answered_at, case when p_status in ('ready', 'arranging', 'unavailable') then now() end),
    updated_at = now()
  where id = p_id;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), r.business_id, 'patient_preorder', p_id, p_status,
    jsonb_build_object('price', p_price_paise is not null, 'time', p_collect_by is not null));
end $$;

-- 3. Lists return the new fields (return type changes, so drop + create; same rules as before).
drop function if exists public.list_shop_preorders(uuid);
create function public.list_shop_preorders(p_business uuid)
returns table(id uuid, status text, note text, shop_reply text, created_at timestamptz, updated_at timestamptz,
  patient_name text, patient_phone text, items jsonb, price_paise integer, collect_by timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  return query
  select o.id, o.status, o.note, o.shop_reply, o.created_at, o.updated_at,
    case when l.status = 'active' then coalesce(pr.full_name, '') end,
    case when l.status = 'active' then pr.phone end,
    coalesce((select jsonb_agg(jsonb_build_object('name', i.medicine_name, 'qty', i.qty) order by i.line_no)
      from public.patient_preorder_items i where i.preorder_id = o.id), '[]'::jsonb),
    o.price_paise, o.collect_by
  from public.patient_preorders o
  left join public.patient_shop_links l on l.patient_id = o.patient_id and l.business_id = o.business_id
  left join public.profiles pr on pr.user_id = o.patient_id
  where o.business_id = p_business
  order by (o.status in ('requested', 'arranging', 'ready')) desc, o.created_at desc
  limit 200;
end $$;

drop function if exists public.list_my_preorders();
create function public.list_my_preorders()
returns table(id uuid, business_id uuid, shop_name text, status text, note text, shop_reply text,
  created_at timestamptz, updated_at timestamptz, items jsonb, price_paise integer, collect_by timestamptz)
language sql stable security definer set search_path = public as $$
  select o.id, o.business_id, b.legal_name, o.status, o.note, o.shop_reply, o.created_at, o.updated_at,
    coalesce((select jsonb_agg(jsonb_build_object('name', i.medicine_name, 'qty', i.qty) order by i.line_no)
      from public.patient_preorder_items i where i.preorder_id = o.id), '[]'::jsonb),
    o.price_paise, o.collect_by
  from public.patient_preorders o join public.businesses b on b.id = o.business_id
  where o.patient_id = auth.uid()
  order by o.created_at desc
  limit 100;
$$;

-- 4. 'arranging' counts as open for cancel, leave and the open-request limit.
create or replace function public.cancel_preorder(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare biz uuid;
begin
  update public.patient_preorders set status = 'cancelled', updated_at = now()
  where id = p_id and patient_id = auth.uid() and status in ('requested', 'arranging', 'ready') returning business_id into biz;
  if biz is null then raise exception 'not_allowed'; end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), biz, 'patient_preorder', p_id, 'cancelled', '{}'::jsonb);
end $$;

create or replace function public.leave_shop(p_business uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.patient_shop_links set status = 'left', updated_at = now()
  where patient_id = auth.uid() and business_id = p_business and status = 'active';
  if not found then raise exception 'not_joined'; end if;
  update public.patient_preorders set status = 'cancelled', updated_at = now()
  where patient_id = auth.uid() and business_id = p_business and status in ('requested', 'arranging', 'ready');
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'patient_shop_link', auth.uid(), 'left', '{}'::jsonb);
end $$;

-- 5. Grants: signed-in only, as before (each function checks auth.uid() itself).
revoke all on function public.respond_preorder(uuid, text, text, integer, timestamptz), public.list_shop_preorders(uuid),
  public.list_my_preorders(), public.cancel_preorder(uuid), public.leave_shop(uuid) from public, anon;
grant execute on function public.respond_preorder(uuid, text, text, integer, timestamptz), public.list_shop_preorders(uuid),
  public.list_my_preorders(), public.cancel_preorder(uuid), public.leave_shop(uuid) to authenticated;

-- Rollback (manual, only if needed): restore the three functions from 20261029152020_patient_qr_preorders.sql and the
-- old status check; the new columns are nullable and can stay.
