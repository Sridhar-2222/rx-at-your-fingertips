-- Shop hours from a WhatsApp page (owner, 10 Dec 2026: "start with the shop hours screen", "Closed now for all staff").
-- Two service-role wrappers. Each acts as the number's linked person (wa_act_as sets auth.uid()) and then calls the
-- page's own set_shop_hours / set_shop_now, so the rules do not change: regular hours = owner/admin only, closed/open
-- now = any member of the chemist shop. The person must belong to exactly one chemist shop (more than one: use the page).
-- Returns the shop name only. No medicine, patient or phone data. Additive: two functions.
-- Rollback: drop function if exists public.wa_set_shop_hours(text, boolean, time, time, smallint[]), public.wa_set_shop_now(text, text, integer);

create or replace function public.wa_my_chemist_one(p_number text) returns table (id uuid, name text)
language plpgsql security definer set search_path = public as $$
declare uid uuid; n int;
begin
  uid := public.wa_act_as(p_number);
  if uid is null then raise exception 'not_linked'; end if;
  select count(*) into n from public.business_members m join public.businesses b on b.id = m.business_id
    where m.user_id = uid and b.kind = 'chemist';
  if n = 0 then raise exception 'no_shop'; end if;
  if n > 1 then raise exception 'many_shops'; end if;
  return query select b.id, b.legal_name from public.business_members m join public.businesses b on b.id = m.business_id
    where m.user_id = uid and b.kind = 'chemist';
end $$;
revoke all on function public.wa_my_chemist_one(text) from public, anon, authenticated;
grant execute on function public.wa_my_chemist_one(text) to service_role;

create or replace function public.wa_set_shop_hours(p_number text, p_open_24x7 boolean, p_opens time, p_closes time,
  p_closed_days smallint[]) returns text
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from public.wa_my_chemist_one(p_number);
  perform public.set_shop_hours(s.id, p_open_24x7, p_opens, p_closes, p_closed_days);
  return s.name;
end $$;
revoke all on function public.wa_set_shop_hours(text, boolean, time, time, smallint[]) from public, anon, authenticated;
grant execute on function public.wa_set_shop_hours(text, boolean, time, time, smallint[]) to service_role;

-- p_state 'open' | 'closed' with minutes 15..1440, or null to clear (back to regular hours).
create or replace function public.wa_set_shop_now(p_number text, p_state text, p_minutes integer) returns text
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from public.wa_my_chemist_one(p_number);
  perform public.set_shop_now(s.id, p_state, p_minutes);
  return s.name;
end $$;
revoke all on function public.wa_set_shop_now(text, text, integer) from public, anon, authenticated;
grant execute on function public.wa_set_shop_now(text, text, integer) to service_role;
