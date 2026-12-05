-- Bharosa Universal Voice AI (owner job card, 4 Dec 2026). ADDITIVE only: new tables and functions, nothing existing is touched.
-- Business data lives in bz_* tables with RLS on and NO client grants; every read/write is a SECURITY DEFINER function that is
-- executable by service_role only (the WhatsApp bot). The business id always comes from bz_staff / bz_state, never from message text.
-- Rollback: drop the functions and tables listed at the bottom (all new; no existing object depends on them).

create table if not exists public.bz_businesses (
  id uuid primary key default gen_random_uuid(),
  word text not null unique check (word ~ '^[a-z0-9]{3,20}$'),
  name text not null check (char_length(name) between 2 and 80),
  kind text not null check (kind in ('hospital','clinic','pharmacy','hotel','shop','general')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.bz_staff (
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{10,15}$'),
  role text not null check (role in ('owner','staff')),
  created_at timestamptz not null default now(),
  primary key (biz_id, phone)
);
create table if not exists public.bz_kb (
  id bigserial primary key,
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  topic text not null check (topic in ('hours','location','price','contact','service','policy','faq')),
  title text not null check (char_length(title) between 1 and 80),
  body text not null check (char_length(body) between 1 and 600),
  keywords text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists bz_kb_biz on public.bz_kb (biz_id) where active;
create table if not exists public.bz_leads (
  id bigserial primary key,
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  phone text not null,
  kind text not null check (kind in ('enquiry','booking','complaint')),
  text text not null check (char_length(text) <= 400),
  status text not null default 'open' check (status in ('open','done')),
  dedupe_key text not null check (char_length(dedupe_key) = 64),
  day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now(),
  unique (biz_id, dedupe_key, day)
);
create table if not exists public.bz_reports (
  id bigserial primary key,
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  phone text not null,
  kind text not null check (kind in ('expense','collection','issue')),
  paise bigint check (paise is null or (paise > 0 and paise <= 1000000000)),
  note text not null check (char_length(note) <= 80),
  dedupe_key text not null check (char_length(dedupe_key) = 64),
  day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now(),
  unique (biz_id, dedupe_key, day)
);
create table if not exists public.bz_state (
  phone text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.bz_tts_usage (
  day date primary key,
  chars integer not null default 0
);
alter table public.bz_businesses enable row level security;
alter table public.bz_staff enable row level security;
alter table public.bz_kb enable row level security;
alter table public.bz_leads enable row level security;
alter table public.bz_reports enable row level security;
alter table public.bz_state enable row level security;
alter table public.bz_tts_usage enable row level security;
revoke all on public.bz_businesses, public.bz_staff, public.bz_kb, public.bz_leads, public.bz_reports, public.bz_state, public.bz_tts_usage from anon, authenticated;

create or replace function public.bz_open(p_word text, p_phone text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('id', b.id, 'word', b.word, 'name', b.name, 'kind', b.kind,
    'role', coalesce((select s.role from bz_staff s where s.biz_id = b.id and s.phone = p_phone), 'customer'))
  from bz_businesses b where b.word = lower(p_word) and b.active limit 1;
$$;
create or replace function public.bz_staff_of(p_phone text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object('id', b.id, 'word', b.word, 'name', b.name, 'kind', b.kind, 'role', s.role)
  from bz_staff s join bz_businesses b on b.id = s.biz_id and b.active
  where s.phone = p_phone order by s.role = 'owner' desc, s.created_at limit 1;
$$;
create or replace function public.bz_state_get(p_phone text) returns jsonb
language sql security definer set search_path = public as $$
  select state from bz_state where phone = p_phone and updated_at > now() - interval '30 minutes';
$$;
create or replace function public.bz_state_set(p_phone text, p_state jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_state is null then delete from bz_state where phone = p_phone; return; end if;
  insert into bz_state (phone, state, updated_at) values (p_phone, p_state, now())
  on conflict (phone) do update set state = excluded.state, updated_at = now();
end $$;
create or replace function public.bz_kb_list(p_biz uuid) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'topic', topic, 'title', title, 'body', body, 'keywords', keywords) order by id), '[]'::jsonb)
  from (select * from bz_kb where biz_id = p_biz and active order by id limit 300) k;
$$;
create or replace function public.bz_lead_add(p_biz uuid, p_phone text, p_kind text, p_text text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if not exists (select 1 from bz_businesses where id = p_biz and active) then return null; end if;
  -- at most 30 leads per phone per business per day
  if (select count(*) from bz_leads where biz_id = p_biz and phone = p_phone and day = (now() at time zone 'Asia/Kolkata')::date) >= 30 then
    return jsonb_build_object('id', 0, 'dup', true);
  end if;
  insert into bz_leads (biz_id, phone, kind, text, dedupe_key) values (p_biz, p_phone, p_kind, left(p_text, 400), p_key)
  on conflict (biz_id, dedupe_key, day) do nothing returning id into v;
  return jsonb_build_object('id', coalesce(v, 0), 'dup', v is null);
end $$;
create or replace function public.bz_report_add(p_biz uuid, p_phone text, p_kind text, p_paise bigint, p_note text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  -- only registered staff of THIS business may report
  if not exists (select 1 from bz_staff where biz_id = p_biz and phone = p_phone) then return null; end if;
  insert into bz_reports (biz_id, phone, kind, paise, note, dedupe_key) values (p_biz, p_phone, p_kind, p_paise, left(p_note, 80), p_key)
  on conflict (biz_id, dedupe_key, day) do nothing returning id into v;
  return jsonb_build_object('id', coalesce(v, 0), 'dup', v is null);
end $$;
create or replace function public.bz_kb_add(p_biz uuid, p_phone text, p_topic text, p_title text, p_body text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from bz_staff where biz_id = p_biz and phone = p_phone and role = 'owner') then return false; end if;
  if (select count(*) from bz_kb where biz_id = p_biz and active) >= 200 then return false; end if;
  insert into bz_kb (biz_id, topic, title, body) values (p_biz, p_topic, left(p_title, 80), left(p_body, 600));
  return true;
end $$;
create or replace function public.bz_summary(p_biz uuid, p_phone text, p_day date) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from bz_staff where biz_id = p_biz and phone = p_phone and role = 'owner') then return null; end if;
  return jsonb_build_object(
    'enquiries', (select count(*) from bz_leads where biz_id = p_biz and day = p_day and kind = 'enquiry'),
    'bookings', (select count(*) from bz_leads where biz_id = p_biz and day = p_day and kind = 'booking'),
    'complaints', (select count(*) from bz_leads where biz_id = p_biz and day = p_day and kind = 'complaint'),
    'open_complaints', (select count(*) from bz_leads where biz_id = p_biz and kind = 'complaint' and status = 'open'),
    'expenses_paise', coalesce((select sum(paise) from bz_reports where biz_id = p_biz and day = p_day and kind = 'expense'), 0),
    'collections_paise', coalesce((select sum(paise) from bz_reports where biz_id = p_biz and day = p_day and kind = 'collection'), 0),
    'issues', (select count(*) from bz_reports where biz_id = p_biz and day = p_day and kind = 'issue'));
end $$;
create or replace function public.bz_owners(p_biz uuid) returns text[]
language sql security definer set search_path = public as $$
  select coalesce(array_agg(phone), '{}') from bz_staff where biz_id = p_biz and role = 'owner';
$$;
-- Daily character allowance for audio replies (the free allowance can never be run past).
create or replace function public.bz_tts_claim(p_n integer, p_cap integer default 20000) returns boolean
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date; v integer;
begin
  if p_n is null or p_n < 1 or p_n > 2500 then return false; end if;
  insert into bz_tts_usage (day, chars) values (d, 0) on conflict (day) do nothing;
  update bz_tts_usage set chars = chars + p_n where day = d and chars + p_n <= p_cap returning chars into v;
  return v is not null;
end $$;

do $$ declare f text; begin
  foreach f in array array['bz_open(text,text)','bz_staff_of(text)','bz_state_get(text)','bz_state_set(text,jsonb)','bz_kb_list(uuid)',
    'bz_lead_add(uuid,text,text,text,text)','bz_report_add(uuid,text,text,bigint,text,text)','bz_kb_add(uuid,text,text,text,text)',
    'bz_summary(uuid,text,date)','bz_owners(uuid)','bz_tts_claim(integer,integer)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ROLLBACK (all new objects):
--   drop function public.bz_open(text,text), public.bz_staff_of(text), public.bz_state_get(text), public.bz_state_set(text,jsonb), public.bz_kb_list(uuid),
--     public.bz_lead_add(uuid,text,text,text,text), public.bz_report_add(uuid,text,text,bigint,text,text), public.bz_kb_add(uuid,text,text,text,text),
--     public.bz_summary(uuid,text,date), public.bz_owners(uuid), public.bz_tts_claim(integer,integer);
--   drop table public.bz_tts_usage, public.bz_state, public.bz_reports, public.bz_leads, public.bz_kb, public.bz_staff, public.bz_businesses;
-- (Soft off: update temple_flows set enabled = false where name in ('bharose_voice_ai','bharose_voice_reply'); no code change needed.)
