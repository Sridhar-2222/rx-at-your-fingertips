-- Chemist / distributor desk in WhatsApp (bot v35; owner, 29 Nov 2026: "A big disappointment is chemist features ...
-- Not even the simple today to do things. Also not on WhatsApp bot." → "Yes, please").
--
-- Additive. Four service-role-only functions that act AS the linked person (wa_act_as) and check membership themselves
-- (SECURITY DEFINER bypasses RLS, so every read below is limited to a business the person is a member of), plus one
-- wa_pending action 'chem' for the desk's numbered replies.
--
-- Rule 00 (nothing medicine-related on WhatsApp): wa_chem_inputs never returns a product or patient name. Products are
-- grouped by md5 of the same normalised name the page uses (lower case, single spaces), patients by md5 of their id
-- (only while the patient is joined, as list_shop_preorders shows names). The bot tells counts and money only.

alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check check (action in (
  'order', 'pick_shop', 'save_media', 'item_category', 'seva', 'shop', 'vault_hold', 'vault_pick', 'find', 'hj_resume', 'hj_jobs',
  'chem'));

-- The linked person's medical shops and distributors (max 9, by name).
create or replace function public.wa_chem_shops(p_number text)
returns table(business_id uuid, name text, kind text, role text)
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  uid := public.wa_act_as(p_number);
  if uid is null then raise exception 'not_linked'; end if;
  return query
    select b.id, b.legal_name, b.kind, m.role
    from public.business_members m join public.businesses b on b.id = m.business_id
    where m.user_id = uid and b.kind in ('chemist', 'distributor')
    order by b.legal_name, b.id limit 9;
end $$;

-- Everything the morning list and the money / dues / GST replies need, in one call. Mirrors src/lib/morning-list-data.ts.
create or replace function public.wa_chem_inputs(p_number text, p_business uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  k text;
  nm text;
  d date := (now() at time zone 'Asia/Kolkata')::date;
  mstart date := date_trunc('month', (now() at time zone 'Asia/Kolkata'))::date;
  wk_lines bigint; wk_value numeric; yd_lines bigint; yd_value numeric;
begin
  uid := public.wa_act_as(p_number);
  if uid is null then raise exception 'not_linked'; end if;
  select b.kind, b.legal_name into k, nm from public.businesses b where b.id = p_business;
  if k is null or k not in ('chemist', 'distributor') or not public.is_business_member(p_business) then
    raise exception 'not_allowed';
  end if;

  select count(*), round(coalesce(sum(abs(m.qty) * m.rate) filter (where m.rate is not null), 0), 2)
    into wk_lines, wk_value
    from public.stock_movements m where m.business_id = p_business and m.kind = 'sale' and m.moved_on between d - 7 and d - 1;
  select count(*), round(coalesce(sum(abs(m.qty) * m.rate) filter (where m.rate is not null), 0), 2)
    into yd_lines, yd_value
    from public.stock_movements m where m.business_id = p_business and m.kind = 'sale' and m.moved_on = d - 1;

  return jsonb_build_object(
    'name', nm,
    'role', k,
    'today', d,
    'stock', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'k', md5(lower(regexp_replace(btrim(s.product_name), '\s+', ' ', 'g'))),
        'quantity', s.quantity, 'mrp', s.mrp, 'expiry_date', s.expiry_date))
      from public.shop_stock_entries s where s.business_id = p_business), '[]'::jsonb),
    'sales', coalesce((
      select jsonb_agg(jsonb_build_object('entry_id', m.entry_id, 'qty', m.qty, 'moved_on', m.moved_on))
      from public.stock_movements m
      where m.business_id = p_business and m.kind = 'sale' and m.moved_on >= d - 30 and m.moved_on < d), '[]'::jsonb),
    'orders', case when k = 'chemist' then coalesce((
      select jsonb_agg(x.j) from (
        select jsonb_build_object(
          'id', o.id, 'status', o.status,
          'p', case when l.status = 'active' then md5(o.patient_id::text) else '' end,
          'created_at', o.created_at, 'updated_at', o.updated_at) j
        from public.patient_preorders o
        left join public.patient_shop_links l on l.patient_id = o.patient_id and l.business_id = o.business_id
        where o.business_id = p_business
        order by (o.status in ('requested', 'ready')) desc, o.created_at desc
        limit 200) x), '[]'::jsonb) else '[]'::jsonb end,
    'totals', jsonb_build_object(
      'yesterday', case when yd_lines > 0 then yd_value when wk_lines > 0 then 0 else null end,
      'weekAvg', case when wk_lines > 0 then round(wk_value / 7, 2) else null end),
    'balances', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', b.legal_name,
        'outstanding', (select s.outstanding from public.party_ledger_summary(l.distributor_id, l.chemist_id) s),
        'i_am', case when l.chemist_id = p_business then 'chemist' else 'distributor' end))
      from (select * from public.distributor_chemist_links dl
            where (dl.chemist_id = p_business or dl.distributor_id = p_business) and dl.status = 'active'
            order by dl.created_at desc limit 40) l
      join public.businesses b on b.id = case when l.chemist_id = p_business then l.distributor_id else l.chemist_id end), '[]'::jsonb),
    'money', (
      select jsonb_build_object(
        'today', round(coalesce(sum(abs(m.qty) * m.rate) filter (where m.kind = 'sale' and m.moved_on = d and m.rate is not null), 0), 2),
        'month_sale', round(coalesce(sum(abs(m.qty) * m.rate) filter (where m.kind = 'sale' and m.rate is not null), 0), 2),
        'month_buy', round(coalesce(sum(abs(m.qty) * m.rate) filter (where m.kind = 'purchase' and m.rate is not null), 0), 2))
      from public.stock_movements m
      where m.business_id = p_business and m.kind in ('sale', 'purchase') and m.moved_on between mstart and d),
    'last_payment', (
      select jsonb_build_object('amount', pp.amount, 'paid_on', pp.paid_on, 'party', b.legal_name,
        'i_am', case when pp.chemist_id = p_business then 'chemist' else 'distributor' end)
      from public.party_payments pp
      join public.businesses b on b.id = case when pp.chemist_id = p_business then pp.distributor_id else pp.chemist_id end
      where pp.chemist_id = p_business or pp.distributor_id = p_business
      order by pp.paid_on desc, pp.created_at desc limit 1));
end $$;

-- Who has access to the shop: owner/admin only (names and roles; never emails or phones).
create or replace function public.wa_chem_staff(p_number text, p_business uuid)
returns table(name text, role text)
language plpgsql security definer set search_path = public as $$
begin
  if public.wa_act_as(p_number) is null then raise exception 'not_linked'; end if;
  if coalesce(public.member_role(p_business), '') not in ('owner', 'admin') then raise exception 'not_allowed'; end if;
  return query
    select coalesce(nullif(btrim(p.full_name), ''), ''), m.role
    from public.business_members m left join public.profiles p on p.user_id = m.user_id
    where m.business_id = p_business
    order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, p.full_name nulls last
    limit 30;
end $$;

-- STAFF ADD from WhatsApp = the app's own add_business_member (owner/admin, confirmed email, audited), as the linked person.
create or replace function public.wa_chem_add_staff(p_number text, p_business uuid, p_email text, p_role text)
returns text
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if public.wa_act_as(p_number) is null then raise exception 'not_linked'; end if;
  select b.kind into k from public.businesses b where b.id = p_business;
  if k is null or k not in ('chemist', 'distributor') then raise exception 'not_allowed'; end if;
  return public.add_business_member(p_business, p_email, p_role);
end $$;

revoke all on function public.wa_chem_shops(text), public.wa_chem_inputs(text, uuid), public.wa_chem_staff(text, uuid),
  public.wa_chem_add_staff(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.wa_chem_shops(text), public.wa_chem_inputs(text, uuid), public.wa_chem_staff(text, uuid),
  public.wa_chem_add_staff(text, uuid, text, text) to service_role;
