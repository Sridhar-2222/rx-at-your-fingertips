-- Sanatana AI (#560, owner-approved layout 4 Dec 2026): live temple reports — crowd/wait, events, stay, food, transport —
-- from verified temple admins ("official") and signed-in devotees ("visitor"). ADDITIVE ONLY: one table, three functions.
-- Visitor reports start "pending" and show only after a temple admin approves; every report expires; admins can hide any report.
-- Phone numbers are never returned. NOT APPLIED: owner approval required (dry-run in a rolled-back transaction first).
-- Rollback: drop function if exists public.temple_space_reports(uuid), public.temple_space_report_add(text, uuid, text, text, int),
--           public.temple_space_report_mod(text, uuid, text); drop table if exists public.temple_space_reports;
create table if not exists public.temple_space_reports (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  kind text not null check (kind in ('crowd', 'event', 'stay', 'food', 'transport', 'note')),
  source text not null check (source in ('official', 'visitor')),
  body text not null check (char_length(body) between 3 and 300),
  wait_minutes int check (wait_minutes between 0 and 600),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists temple_space_reports_temple_idx on public.temple_space_reports (temple_id, created_at desc);
alter table public.temple_space_reports enable row level security;
revoke all on public.temple_space_reports from anon, authenticated;
grant all on public.temple_space_reports to service_role;

-- Public: approved, unexpired reports of one temple (newest first, at most 30). No phone numbers.
create or replace function public.temple_space_reports(p_temple uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'source', r.source, 'body', r.body,
    'wait_minutes', r.wait_minutes, 'at', r.created_at, 'expires_at', r.expires_at) order by r.created_at desc), '[]'::jsonb)
  from (select * from public.temple_space_reports where temple_id = p_temple and status = 'approved' and expires_at > now()
        order by created_at desc limit 30) r;
$$;

-- Add: a temple admin's report is official and live at once (expires in 24 h); a devotee's is a visitor report, pending, expires in 6 h.
-- At most 5 reports per person per day.
create or replace function public.temple_space_report_add(p_token text, p_temple uuid, p_kind text, p_body text, p_wait int default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); adm boolean;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if p_kind not in ('crowd', 'event', 'stay', 'food', 'transport', 'note') or not public.temple_text_ok(p_body)
     or char_length(btrim(coalesce(p_body, ''))) not between 3 and 300 then raise exception 'bad_text'; end if;
  if (select count(*) from public.temple_space_reports where phone_e164 = v and created_at > now() - interval '1 day') >= 5 then raise exception 'too_many'; end if;
  adm := public.temple_space_admin(v, p_temple);
  insert into public.temple_space_reports(temple_id, phone_e164, kind, source, body, wait_minutes, status, expires_at)
    values (p_temple, v, p_kind, case when adm then 'official' else 'visitor' end, btrim(p_body), p_wait,
            case when adm then 'approved' else 'pending' end, now() + case when adm then interval '24 hours' else interval '6 hours' end);
  return jsonb_build_object('ok', true, 'live', adm);
end $$;

-- Moderate (temple admin of that report's temple only): approve, hide.
create or replace function public.temple_space_report_mod(p_token text, p_id uuid, p_op text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); t uuid;
begin
  select temple_id into t from public.temple_space_reports where id = p_id;
  if t is null or not public.temple_space_admin(v, t) then raise exception 'not_admin'; end if;
  if p_op not in ('approve', 'hide') then raise exception 'bad_op'; end if;
  update public.temple_space_reports set status = case p_op when 'approve' then 'approved' else 'hidden' end where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.temple_space_reports(uuid), public.temple_space_report_add(text, uuid, text, text, int), public.temple_space_report_mod(text, uuid, text) from public;
grant execute on function public.temple_space_reports(uuid), public.temple_space_report_add(text, uuid, text, text, int), public.temple_space_report_mod(text, uuid, text) to anon, authenticated, service_role;
