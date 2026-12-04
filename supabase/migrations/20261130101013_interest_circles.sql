-- Interest Circles in WhatsApp (owner, 30 Nov 2026: "we are going to work only in bot. Let us attend jobs relevant to bot
-- groups" → "and you start building it"). Stand Circle (v37) for every youth interest: job circles by trade, Spoken
-- English, the town, fun & talent. Anyone who messages the bot can join with a nickname (no app account, no phone number
-- ever shown). A circle has a WALL (text, voice notes kept as WhatsApp audio, video links; 48 hours), WHO's in, JOBS (3 open
-- jobs from hj_wa_jobs that fit the circle), REPORT (3 reports hide a post) and TALK (numbers only after the other's YES).
--
-- Additive. Tables with RLS ON and no policies or grants (no client access at all); service-role-only functions the bot
-- calls with the sender's WhatsApp number. Text rules reuse gr_text_problem / gr_link_ok (Groups, 20261130040713).
-- Nothing about medicines, patients or rides is stored here.

create table if not exists public.ic_circles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z]{2,12}$'),
  name_en text not null check (char_length(name_en) between 3 and 40),
  name_te text not null check (char_length(name_te) between 2 and 60),
  job_words text,
  sort integer not null default 0
);

create table if not exists public.ic_people (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  nickname text check (nickname is null or char_length(nickname) between 2 and 20),
  circle_id uuid references public.ic_circles(id) on delete set null,
  pending_circle uuid references public.ic_circles(id) on delete set null,
  pick_until timestamptz,
  name_until timestamptz,
  post_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ic_members (
  circle_id uuid not null references public.ic_circles(id) on delete cascade,
  phone text not null references public.ic_people(phone) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (circle_id, phone)
);
create index if not exists ic_members_seen_idx on public.ic_members (circle_id, last_seen desc);

create table if not exists public.ic_posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.ic_circles(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  kind text not null check (kind in ('text', 'voice', 'link')),
  body text check (body is null or char_length(body) <= 300),
  media_id text check (media_id is null or media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  link_url text check (link_url is null or char_length(link_url) <= 300),
  reports integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  check ((kind = 'text' and body is not null) or (kind = 'voice' and media_id is not null) or (kind = 'link' and link_url is not null))
);
create index if not exists ic_posts_circle_idx on public.ic_posts (circle_id, created_at desc);
create index if not exists ic_posts_phone_idx on public.ic_posts (phone, created_at desc);

create table if not exists public.ic_reports (
  post_id uuid not null references public.ic_posts(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  created_at timestamptz not null default now(),
  primary key (post_id, phone)
);

create table if not exists public.ic_intros (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.ic_circles(id) on delete cascade,
  from_phone text not null check (from_phone ~ '^[0-9]{6,15}$'),
  to_phone text not null check (to_phone ~ '^[0-9]{6,15}$' and to_phone <> from_phone),
  status text not null default 'pending' check (status in ('pending', 'yes', 'no')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists ic_intros_to_idx on public.ic_intros (to_phone, status, expires_at);

alter table public.ic_circles enable row level security;
alter table public.ic_people enable row level security;
alter table public.ic_members enable row level security;
alter table public.ic_posts enable row level security;
alter table public.ic_reports enable row level security;
alter table public.ic_intros enable row level security;
revoke all on public.ic_circles, public.ic_people, public.ic_members, public.ic_posts, public.ic_reports, public.ic_intros
  from public, anon, authenticated;

insert into public.ic_circles (code, name_en, name_te, job_words, sort) values
  ('nurses', 'Nurses & Health jobs', 'నర్సులు & ఆరోగ్య ఉద్యోగాలు', 'nurs|health|hospital|lab|ward|clinic|care|aaya|ayah', 1),
  ('drivers', 'Drivers & Delivery', 'డ్రైవర్లు & డెలివరీ', 'driv|delivery|rider|auto|cab|car|bike|van|lorry', 2),
  ('office', 'Office & Computer jobs', 'ఆఫీస్ & కంప్యూటర్ ఉద్యోగాలు', 'office|computer|data|account|reception|clerk|tally|typist|admin', 3),
  ('shop', 'Shop & Sales jobs', 'షాప్ & సేల్స్ ఉద్యోగాలు', 'shop|sales|store|counter|cashier|billing|marketing|salesman', 4),
  ('trades', 'Skilled trades', 'నైపుణ్య పనులు', 'electric|plumb|mechanic|tailor|carpent|weld|painter|beaut|mason|ac tech', 5),
  ('english', 'Spoken English', 'స్పోకెన్ ఇంగ్లీష్', null, 6),
  ('town', 'Karimnagar Youth', 'కరీంనగర్ యువత', null, 7),
  ('fun', 'Fun & Talent', 'సరదా & టాలెంట్', null, 8)
on conflict (code) do nothing;

create or replace function public.ic_circle_json(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', c.id, 'code', c.code, 'name_en', c.name_en, 'name_te', c.name_te, 'jobs', c.job_words is not null)
  from public.ic_circles c where c.id = p_id
$$;

-- Who am I in the circles (and which step is waiting).
create or replace function public.ic_me_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object(
      'known', true, 'nickname', p.nickname,
      'circle', case when p.circle_id is not null then public.ic_circle_json(p.circle_id) end,
      'picking', coalesce(p.pick_until > now(), false),
      'naming', coalesce(p.name_until > now(), false),
      'posting', coalesce(p.post_until > now(), false))
    from public.ic_people p where p.phone = p_phone), jsonb_build_object('known', false))
$$;

-- The list of circles (opens a 10-minute "pick a number" window).
create or replace function public.ic_list_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_phone !~ '^[0-9]{6,15}$' then raise exception 'bad_phone'; end if;
  insert into public.ic_people (phone, pick_until) values (p_phone, now() + interval '10 minutes')
  on conflict (phone) do update set pick_until = now() + interval '10 minutes', name_until = null, post_until = null;
  return coalesce((select jsonb_agg(jsonb_build_object('n', x.rn, 'code', x.code, 'name_en', x.name_en, 'name_te', x.name_te,
      'members', x.members) order by x.rn)
    from (select c.code, c.name_en, c.name_te, row_number() over (order by c.sort, c.code) as rn,
                 (select count(*) from public.ic_members m where m.circle_id = c.id) as members
          from public.ic_circles c) x), '[]'::jsonb);
end $$;

-- Join circle number p_n (1-based, list order). Without a nickname yet, asks for one first.
create or replace function public.ic_pick_svc(p_phone text, p_n integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; nick text;
begin
  select x.id into c from (select id, row_number() over (order by sort, code) as rn from public.ic_circles) x where x.rn = p_n;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  insert into public.ic_people (phone) values (p_phone) on conflict (phone) do nothing;
  select nickname into nick from public.ic_people where phone = p_phone;
  if nick is null then
    update public.ic_people set pending_circle = c, name_until = now() + interval '10 minutes', pick_until = null where phone = p_phone;
    return jsonb_build_object('ok', false, 'reason', 'no_name', 'circle', public.ic_circle_json(c));
  end if;
  insert into public.ic_members (circle_id, phone) values (c, p_phone) on conflict (circle_id, phone) do update set last_seen = now();
  update public.ic_people set circle_id = c, pick_until = null, pending_circle = null where phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'nickname', nick);
end $$;

-- Set the nickname (2–20 characters, a letter needed, no phone number); joins the circle waiting for it.
create or replace function public.ic_name_svc(p_phone text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); c uuid;
begin
  if char_length(nm) not between 2 and 20 or nm !~ '[[:alpha:]]' then return jsonb_build_object('ok', false, 'reason', 'bad_name'); end if;
  if public.gr_text_problem(nm) is not null then return jsonb_build_object('ok', false, 'reason', public.gr_text_problem(nm)); end if;
  insert into public.ic_people (phone) values (p_phone) on conflict (phone) do nothing;
  update public.ic_people set nickname = nm, name_until = null where phone = p_phone returning pending_circle into c;
  if c is not null then
    insert into public.ic_members (circle_id, phone) values (c, p_phone) on conflict (circle_id, phone) do update set last_seen = now();
    update public.ic_people set circle_id = c, pending_circle = null where phone = p_phone;
  end if;
  return jsonb_build_object('ok', true, 'nickname', nm, 'circle', case when c is not null then public.ic_circle_json(c) end);
end $$;

-- "Post": the next message within 5 minutes goes on the wall.
create or replace function public.ic_post_open_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  update public.ic_people set post_until = now() + interval '5 minutes' where phone = p_phone and circle_id is not null returning circle_id into c;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c));
end $$;

create or replace function public.ic_post_cancel_svc(p_phone text)
returns void language sql security definer set search_path = public as $$
  update public.ic_people set post_until = null where phone = p_phone
$$;

-- Put a post on my circle's wall (text, voice note media id, or a video link from a known site). 10 posts an hour.
create or replace function public.ic_post_svc(p_phone text, p_kind text, p_body text, p_media_id text, p_link text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; b text := nullif(btrim(coalesce(p_body, '')), ''); l text := nullif(btrim(coalesce(p_link, '')), ''); bad text;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  if (select count(*) from public.ic_posts where phone = p_phone and created_at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  if b is not null and char_length(b) > 300 then b := left(b, 300); end if;
  bad := public.gr_text_problem(b);
  if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;
  if p_kind = 'link' then
    if l is null or not public.gr_link_ok(l) or char_length(l) > 300 then return jsonb_build_object('ok', false, 'reason', 'link_not_allowed'); end if;
  elsif p_kind = 'voice' then
    if p_media_id is null or p_media_id !~ '^[0-9A-Za-z_-]{1,100}$' then return jsonb_build_object('ok', false, 'reason', 'bad_media'); end if;
  elsif p_kind = 'text' then
    if b is null then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  else return jsonb_build_object('ok', false, 'reason', 'bad_kind');
  end if;
  insert into public.ic_posts (circle_id, phone, kind, body, media_id, link_url)
  values (c, p_phone, p_kind, b, case when p_kind = 'voice' then p_media_id end, case when p_kind = 'link' then l end);
  update public.ic_people set post_until = null where phone = p_phone;
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c));
end $$;

-- The wall: last 8 visible posts of 48 hours, oldest first, numbered (REPORT <n> uses the same numbers).
create or replace function public.ic_wall_rows(p_circle uuid)
returns table (n integer, id uuid, kind text, phone text, body text, media_id text, link_url text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select (row_number() over (order by x.created_at))::integer, x.id, x.kind, x.phone, x.body, x.media_id, x.link_url, x.created_at
  from (select * from public.ic_posts where circle_id = p_circle and not hidden and expires_at > now()
        order by created_at desc limit 8) x
$$;

create or replace function public.ic_wall_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'posts', coalesce((select jsonb_agg(jsonb_build_object(
      'n', w.n, 'kind', w.kind, 'name', coalesce(p.nickname, 'Member'), 'me', w.phone = p_phone, 'body', w.body,
      'media_id', w.media_id, 'link', w.link_url, 'at', w.created_at) order by w.n)
    from public.ic_wall_rows(c) w left join public.ic_people p on p.phone = w.phone), '[]'::jsonb));
end $$;

-- Report wall post number p_n; 3 different reporters hide it at once (nobody needs to be watching).
create or replace function public.ic_report_svc(p_phone text, p_n integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; pid uuid; owner text; k integer;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  select w.id, w.phone into pid, owner from public.ic_wall_rows(c) w where w.n = p_n;
  if pid is null then return jsonb_build_object('ok', false, 'reason', 'no_post'); end if;
  if owner = p_phone then
    update public.ic_posts set hidden = true where id = pid;
    return jsonb_build_object('ok', true, 'removed', true);
  end if;
  insert into public.ic_reports (post_id, phone) values (pid, p_phone) on conflict do nothing;
  select count(*) into k from public.ic_reports where post_id = pid;
  update public.ic_posts set reports = k, hidden = hidden or k >= 3 where id = pid;
  return jsonb_build_object('ok', true, 'reports', k, 'hidden', k >= 3);
end $$;

-- Who's in my circle: member count and first names seen in the last 24 hours (never numbers).
create or replace function public.ic_who_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c),
    'members', (select count(*) from public.ic_members where circle_id = c),
    'active', coalesce((select jsonb_agg(x.nickname order by x.last_seen desc) from (
       select p.nickname, m.last_seen from public.ic_members m join public.ic_people p on p.phone = m.phone
       where m.circle_id = c and m.last_seen > now() - interval '24 hours' and p.nickname is not null
       order by m.last_seen desc limit 12) x), '[]'::jsonb));
end $$;

create or replace function public.ic_leave_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  delete from public.ic_members where circle_id = c and phone = p_phone;
  update public.ic_people set circle_id = null, post_until = null where phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c));
end $$;

-- Up to 3 newest open jobs (hj_wa_jobs) that fit my circle.
create or replace function public.ic_jobs_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; words text;
begin
  select p.circle_id, ci.job_words into c, words from public.ic_people p join public.ic_circles ci on ci.id = p.circle_id where p.phone = p_phone;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  if words is null then return jsonb_build_object('ok', false, 'reason', 'no_jobs_here', 'circle', public.ic_circle_json(c)); end if;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'jobs', coalesce((select jsonb_agg(jsonb_build_object(
      'code', j.code, 'title', j.title, 'place', j.place, 'pay', j.pay) order by j.created_at desc)
    from (select * from public.hj_wa_jobs where status = 'open' and closes_at > now()
          and (title ~* words or coalesce(note, '') ~* words) order by created_at desc limit 3) j), '[]'::jsonb));
end $$;

-- TALK <nickname>: ask a member of my circle to chat; numbers are given to both only on their YES.
create or replace function public.ic_talk_svc(p_phone text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; me text; them text; them_name text; i uuid;
begin
  select circle_id, nickname into c, me from public.ic_people where phone = p_phone;
  if c is null or me is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  select p.phone, p.nickname into them, them_name from public.ic_members m join public.ic_people p on p.phone = m.phone
  where m.circle_id = c and lower(p.nickname) = lower(btrim(coalesce(p_name, ''))) and p.phone <> p_phone
  order by m.last_seen desc limit 1;
  if them is null then return jsonb_build_object('ok', false, 'reason', 'no_member'); end if;
  if (select count(*) from public.ic_intros where from_phone = p_phone and created_at > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  insert into public.ic_intros (circle_id, from_phone, to_phone) values (c, p_phone, them) returning id into i;
  return jsonb_build_object('ok', true, 'id', i, 'to_phone', them, 'to_name', them_name, 'from_name', me, 'circle', public.ic_circle_json(c));
end $$;

create or replace function public.ic_talk_answer_svc(p_phone text, p_id uuid, p_yes boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.ic_intros; a text; b text;
begin
  select * into r from public.ic_intros where id = p_id and to_phone = p_phone and status = 'pending' and expires_at > now();
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  update public.ic_intros set status = case when p_yes then 'yes' else 'no' end where id = p_id;
  select nickname into a from public.ic_people where phone = r.from_phone;
  select nickname into b from public.ic_people where phone = r.to_phone;
  return jsonb_build_object('ok', true, 'yes', p_yes, 'from_name', a, 'to_name', b, 'from_phone', r.from_phone,
    'to_phone', case when p_yes then r.to_phone end);
end $$;

revoke all on function public.ic_circle_json(uuid), public.ic_me_svc(text), public.ic_list_svc(text), public.ic_pick_svc(text, integer),
  public.ic_name_svc(text, text), public.ic_post_open_svc(text), public.ic_post_cancel_svc(text), public.ic_post_svc(text, text, text, text, text),
  public.ic_wall_rows(uuid), public.ic_wall_svc(text), public.ic_report_svc(text, integer), public.ic_who_svc(text), public.ic_leave_svc(text),
  public.ic_jobs_svc(text), public.ic_talk_svc(text, text), public.ic_talk_answer_svc(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.ic_me_svc(text), public.ic_list_svc(text), public.ic_pick_svc(text, integer),
  public.ic_name_svc(text, text), public.ic_post_open_svc(text), public.ic_post_cancel_svc(text), public.ic_post_svc(text, text, text, text, text),
  public.ic_wall_svc(text), public.ic_report_svc(text, integer), public.ic_who_svc(text), public.ic_leave_svc(text),
  public.ic_jobs_svc(text), public.ic_talk_svc(text, text), public.ic_talk_answer_svc(text, uuid, boolean) to service_role;
