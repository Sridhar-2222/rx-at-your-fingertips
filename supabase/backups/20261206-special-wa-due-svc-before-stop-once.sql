-- Live definition of public.special_wa_due_svc taken 6 Dec 2026, just before migration 20261205090000_special_wa_stop_once was applied.
-- Grants then: EXECUTE for postgres and service_role only. Restore: run this file, then
--   revoke all on function public.special_wa_due_svc() from public, anon, authenticated; grant execute on function public.special_wa_due_svc() to service_role;
-- Before 20261205120000_sanatani_roles_library none of its objects existed live; rollback = the drop lines at the top of that migration.
CREATE OR REPLACE FUNCTION public.special_wa_due_svc()
 RETURNS TABLE(phone text, open_count integer, lang text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record;
begin
  for r in
    select o.business_id, l.user_id, l.wa_number, count(*)::int as n, coalesce(max(c.lang), 'te') as lang
    from public.special_watch_open o
    join public.business_members m on m.business_id = o.business_id
    join public.businesses b on b.id = o.business_id and b.kind = 'chemist'
    join public.wa_links l on l.user_id = m.user_id
    left join public.wa_contacts c on c.wa_number = l.wa_number and c.opted_in
    where not exists (select 1 from public.special_wa_told t where t.business_id = o.business_id and t.user_id = l.user_id and t.told_on > (now() at time zone 'Asia/Kolkata')::date - 6)
    group by o.business_id, l.user_id, l.wa_number
  loop
    insert into public.special_wa_told(business_id, user_id, told_on) values (r.business_id, r.user_id, (now() at time zone 'Asia/Kolkata')::date) on conflict do nothing;
    phone := r.wa_number; open_count := r.n; lang := r.lang; return next;
  end loop;
end $function$;
