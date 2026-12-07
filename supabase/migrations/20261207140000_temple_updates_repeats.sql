-- Sanatani AI · SX batch 3 (7 Dec 2026; issues #560/#593; owner "please go ahead"). ADDITIVE ONLY. Nothing is redefined.
-- 1. temple_space_report_queue: a temple admin sees the PENDING visitor updates of their temple, so the live
--    temple_space_reports (crowd/wait, stay, food, transport, notes; migration 20261204090000) can be approved or hidden.
--    Until now nobody could see a pending update, so no visitor update could ever be approved.
-- 2. temple_space_repeats: recurring programmes entered ONCE (every week on a day, or every month on a date, at a time),
--    e.g. "Every Saturday 6 pm Hanuman Chalisa", "Every month on the 11th Abhishekam". The screen works out the next date.
-- Corrections ("this timing is wrong") need no table: they go into the existing help queue (temple_space_help) as topic 'other'.
-- Phone numbers are never returned.
-- Rollback (nothing else depends on it):
--   drop function if exists public.temple_space_report_queue(text, uuid), public.temple_space_repeats(uuid),
--     public.temple_space_repeat_do(text, text, uuid, jsonb);
--   drop table if exists public.temple_space_repeats;

create or replace function public.temple_space_report_queue(p_token text, p_temple uuid) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token);
begin
  if not public.temple_space_admin(v, p_temple) then raise exception 'not_admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'body', r.body, 'wait_minutes', r.wait_minutes,
      'at', r.created_at, 'expires_at', r.expires_at) order by r.created_at desc)
    from (select * from public.temple_space_reports where temple_id = p_temple and status = 'pending' and expires_at > now()
          order by created_at desc limit 30) r), '[]'::jsonb);
end $$;

create table if not exists public.temple_space_repeats (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  by_phone text not null,
  title text not null check (char_length(title) between 3 and 80),
  place text check (place is null or char_length(place) <= 80),
  rule text not null check (rule in ('weekly', 'monthly')),
  weekday int check (weekday between 0 and 6),          -- 0 = Sunday (weekly)
  monthday int check (monthday between 1 and 28),       -- 1..28 so every month has it (monthly)
  at_time time not null,                                -- India time
  until_on date,
  created_at timestamptz not null default now(),
  check ((rule = 'weekly' and weekday is not null and monthday is null) or (rule = 'monthly' and monthday is not null and weekday is null))
);
create index if not exists temple_space_repeats_temple on public.temple_space_repeats (temple_id);
alter table public.temple_space_repeats enable row level security;
revoke all on public.temple_space_repeats from anon, authenticated;
grant all on public.temple_space_repeats to service_role;

-- Public: the temple's repeating programmes that have not ended.
create or replace function public.temple_space_repeats(p_temple uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'place', r.place, 'rule', r.rule, 'weekday', r.weekday,
      'monthday', r.monthday, 'at_time', to_char(r.at_time, 'HH24:MI'), 'until_on', r.until_on) order by r.rule desc, r.weekday, r.monthday, r.at_time), '[]'::jsonb)
  from public.temple_space_repeats r join public.temple_temples t on t.id = r.temple_id
  where r.temple_id = p_temple and not t.hidden and (r.until_on is null or r.until_on >= (now() at time zone 'Asia/Kolkata')::date);
$$;

-- Temple admin only: add / del. At most 20 per temple.
create or replace function public.temple_space_repeat_do(p_token text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); t text; pl text; ru text; wd int; md int; tm time; un date; nid uuid;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;
  if p_op = 'del' then
    delete from public.temple_space_repeats where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;
  if p_op <> 'add' then raise exception 'bad_op'; end if;
  t := btrim(coalesce(a->>'title', '')); pl := nullif(btrim(coalesce(a->>'place', '')), ''); ru := a->>'rule';
  if char_length(t) not between 3 and 80 or char_length(coalesce(pl, '')) > 80 or not public.temple_text_ok(t) or not public.temple_text_ok(pl) then raise exception 'bad_text'; end if;
  begin
    wd := nullif(a->>'weekday', '')::int; md := nullif(a->>'monthday', '')::int; tm := (a->>'at_time')::time; un := nullif(a->>'until_on', '')::date;
  exception when others then raise exception 'bad_time';
  end;
  if ru = 'weekly' then md := null; if wd is null or wd not between 0 and 6 then raise exception 'bad_time'; end if;
  elsif ru = 'monthly' then wd := null; if md is null or md not between 1 and 28 then raise exception 'bad_time'; end if;
  else raise exception 'bad_time'; end if;
  if tm is null or (un is not null and un < (now() at time zone 'Asia/Kolkata')::date) then raise exception 'bad_time'; end if;
  if (select count(*) from public.temple_space_repeats where temple_id = p_temple) >= 20 then raise exception 'too_many'; end if;
  insert into public.temple_space_repeats(temple_id, by_phone, title, place, rule, weekday, monthday, at_time, until_on)
    values (p_temple, v, t, pl, ru, wd, md, tm, un) returning id into nid;
  return jsonb_build_object('id', nid);
end $$;

revoke all on function public.temple_space_report_queue(text, uuid), public.temple_space_repeats(uuid),
  public.temple_space_repeat_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_space_report_queue(text, uuid), public.temple_space_repeats(uuid),
  public.temple_space_repeat_do(text, text, uuid, jsonb) to anon, authenticated, service_role;
