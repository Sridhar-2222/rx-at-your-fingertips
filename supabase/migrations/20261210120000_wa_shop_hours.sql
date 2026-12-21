-- Shop open / closed status in WhatsApp (owner, 10 Dec 2026: "make this … also through WhatsApp bot"). The bot's
-- My chemist reply shows each joined shop's status ("🟢 Mega Pharmacy · Open now · closes 10:30 pm") above the link.
-- Service role only; acts as the number's linked person (wa_act_as) and returns only that person's actively joined
-- shops: shop name and hours. No medicine, patient or phone data. Additive: one function.
-- Rollback: drop function if exists public.wa_my_shops_hours(text);

create or replace function public.wa_my_shops_hours(p_number text)
returns table (shop_name text, open_24x7 boolean, opens time, closes time, closed_days smallint[], now_state text,
  now_until timestamptz)
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  uid := public.wa_act_as(p_number);
  if uid is null then return; end if;
  return query
    select b.legal_name, h.open_24x7, h.opens, h.closes, h.closed_days,
      case when h.now_until > now() then h.now_state end, case when h.now_until > now() then h.now_until end
    from public.patient_shop_links l
    join public.shop_hours h on h.business_id = l.business_id
    join public.businesses b on b.id = l.business_id
    where l.patient_id = uid and l.status = 'active'
    order by b.legal_name, b.id limit 5;
end $$;
revoke all on function public.wa_my_shops_hours(text) from public, anon, authenticated;
grant execute on function public.wa_my_shops_hours(text) to service_role;
