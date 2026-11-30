-- Interest Circles: "3 jobs for you" once a day (owner, 30 Nov 2026: "Yes, do 1, 2 and 3" — 3 = daily jobs at no cost).
-- WhatsApp lets a business reply free of charge only inside 24 hours of the person's last message, so the bot only
-- writes to circle members whose LAST message to the bot was under 23 hours ago (wa_contacts.last_inbound_at) — never a
-- paid template. One message per person per India day, only when their job circle has open matching jobs.
-- STOP JOBS / START JOBS (ic_jobs_daily_svc) turn it off and on. 7 PM India time (13:30 UTC) the database timer wakes
-- the bot with the same Vault key the ride-news timer uses (as special_wa_kick_svc does).
-- Additive: one column, one table (RLS on, no client access), service-role functions, one cron job.

alter table public.ic_people add column if not exists jobs_off boolean not null default false;

create table if not exists public.ic_jobs_told (
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  told_on date not null,
  primary key (phone, told_on)
);
alter table public.ic_jobs_told enable row level security;
revoke all on public.ic_jobs_told from public, anon, authenticated;

create or replace function public.ic_jobs_daily_svc(p_phone text, p_on boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update public.ic_people set jobs_off = not p_on where phone = p_phone;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true, 'on', p_on);
end $$;

-- Who gets today's jobs: members of a job circle, daily jobs on, last message to the bot under 23 hours ago, not told
-- today. Their current circle if it has jobs, else the job circle they joined first. Marks each one told.
create or replace function public.ic_jobs_due_svc()
returns table (phone text, lang text, circle_en text, circle_te text, jobs jsonb)
language plpgsql security definer set search_path = public as $$
declare r record; today date := (now() at time zone 'Asia/Kolkata')::date; js jsonb;
begin
  for r in
    select distinct on (p.phone) p.phone, coalesce(ct.lang, 'te') as lang, c.name_en, c.name_te, c.job_words
    from public.ic_people p
    join public.ic_members m on m.phone = p.phone
    join public.ic_circles c on c.id = m.circle_id and c.job_words is not null
    join public.wa_contacts ct on ct.wa_number = p.phone
    where not p.jobs_off and p.nickname is not null
      and ct.opted_out_at is null and ct.last_inbound_at > now() - interval '23 hours'
      and not exists (select 1 from public.ic_jobs_told t where t.phone = p.phone and t.told_on = today)
    order by p.phone, (m.circle_id = p.circle_id) desc, m.joined_at
  loop
    select coalesce(jsonb_agg(jsonb_build_object('code', j.code, 'title', j.title, 'place', j.place, 'pay', j.pay) order by j.created_at desc), '[]'::jsonb)
      into js
    from (select * from public.hj_wa_jobs where status = 'open' and closes_at > now()
          and (title ~* r.job_words or coalesce(note, '') ~* r.job_words) order by created_at desc limit 3) j;
    if jsonb_array_length(js) = 0 then continue; end if;
    insert into public.ic_jobs_told (phone, told_on) values (r.phone, today) on conflict do nothing;
    phone := r.phone; lang := r.lang; circle_en := r.name_en; circle_te := r.name_te; jobs := js;
    return next;
  end loop;
end $$;

create or replace function public.ic_jobs_kick_svc()
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare url text; secret text;
begin
  select decrypted_secret into url    from vault.decrypted_secrets where name = 'fingertip_bot_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'fingertip_bot_secret';
  if url is null or secret is null then return false; end if;
  perform net.http_post(url := url, headers := jsonb_build_object('Content-Type', 'application/json', 'x-auto-notify', secret), body := '{"kind":"ic_daily_jobs"}'::jsonb);
  return true;
end $$;

revoke all on function public.ic_jobs_daily_svc(text, boolean), public.ic_jobs_due_svc(), public.ic_jobs_kick_svc() from public, anon, authenticated;
grant execute on function public.ic_jobs_daily_svc(text, boolean), public.ic_jobs_due_svc() to service_role;

do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'rxf-ic-daily-jobs';
  perform cron.schedule('rxf-ic-daily-jobs', '30 13 * * *', 'select public.ic_jobs_kick_svc()');
end $$;
