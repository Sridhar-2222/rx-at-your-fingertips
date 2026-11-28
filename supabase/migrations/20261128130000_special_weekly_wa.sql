-- Weekly WhatsApp count of special-category drug purchases still not billed (owner, 28 Nov 2026).
-- The message carries a number only; details stay in the app. Handed over once per chemist per week.
-- Not applied and not scheduled to send anything until the owner applies it AND deploys bot v26.

create table if not exists public.special_wa_told (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null,
  told_on date not null,
  primary key (business_id, user_id, told_on)
);
alter table public.special_wa_told enable row level security; -- server only: no policy, no grant
revoke all on public.special_wa_told from anon, authenticated;

-- Chemist members with a linked WhatsApp number and open special purchases, not yet told in the last 6 days.
create or replace function public.special_wa_due_svc()
returns table(phone text, open_count int, lang text)
language plpgsql security definer set search_path = public as $$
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
end $$;
revoke all on function public.special_wa_due_svc() from public, anon, authenticated;
grant execute on function public.special_wa_due_svc() to service_role;

-- Saturday 10:00 India time (04:30 UTC): wake the bot with the same key the ride-news timer uses.
create or replace function public.special_wa_kick_svc()
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare url text; secret text;
begin
  if not exists (select 1 from public.special_watch_open) then return false; end if;
  select decrypted_secret into url    from vault.decrypted_secrets where name = 'fingertip_bot_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'fingertip_bot_secret';
  if url is null or secret is null then return false; end if;
  perform net.http_post(url := url, headers := jsonb_build_object('Content-Type', 'application/json', 'x-auto-notify', secret), body := '{"kind":"special_weekly"}'::jsonb);
  return true;
end $$;
revoke all on function public.special_wa_kick_svc() from public, anon, authenticated;

do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'rxf-special-weekly-wa';
  perform cron.schedule('rxf-special-weekly-wa', '30 4 * * 6', 'select public.special_wa_kick_svc()');
end $$;
