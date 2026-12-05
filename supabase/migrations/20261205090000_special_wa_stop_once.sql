-- Weekly special-category WhatsApp count: respect STOP and hand each chemist over once (Platform lane, 5 Dec 2026).
-- Fixes two confirmed gaps in special_wa_due_svc (20261128130000):
--  1. STOP was ignored: wa_contacts was LEFT JOINed with "and c.opted_in", so a number that sent STOP still came back.
--     Now a number is handed over only if its wa_contacts row says opted_in = true (STOP sets false, START sets true).
--     A number that never wrote to the bot has no row and is not messaged (it would be outside WhatsApp's window anyway).
--  2. A retried or overlapping call could send twice: the "told" row was inserted with ON CONFLICT DO NOTHING but the
--     row was returned even when another call had already claimed it. Now a row is returned only when THIS call
--     inserted the claim (row_count = 1). The bot calls this every few seconds from the ride-news timer, so overlap is real.
-- Additive: same signature, same grants. Rollback: re-run the function body from 20261128130000_special_weekly_wa.sql.
create or replace function public.special_wa_due_svc()
returns table(phone text, open_count int, lang text)
language plpgsql security definer set search_path = public as $$
declare r record; got int;
begin
  for r in
    select o.business_id, l.user_id, l.wa_number, count(*)::int as n, coalesce(max(c.lang), 'te') as lang
    from public.special_watch_open o
    join public.business_members m on m.business_id = o.business_id
    join public.businesses b on b.id = o.business_id and b.kind = 'chemist'
    join public.wa_links l on l.user_id = m.user_id
    join public.wa_contacts c on c.wa_number = l.wa_number and c.opted_in is true
    where not exists (select 1 from public.special_wa_told t where t.business_id = o.business_id and t.user_id = l.user_id and t.told_on > (now() at time zone 'Asia/Kolkata')::date - 6)
    group by o.business_id, l.user_id, l.wa_number
  loop
    insert into public.special_wa_told(business_id, user_id, told_on) values (r.business_id, r.user_id, (now() at time zone 'Asia/Kolkata')::date) on conflict do nothing;
    get diagnostics got = row_count;
    if got = 1 then phone := r.wa_number; open_count := r.n; lang := r.lang; return next; end if;
  end loop;
end $$;
revoke all on function public.special_wa_due_svc() from public, anon, authenticated;
grant execute on function public.special_wa_due_svc() to service_role;
