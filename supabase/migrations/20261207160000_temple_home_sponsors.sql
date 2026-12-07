-- Sanatani AI · SX batch 4 (7 Dec 2026). Pujari-controlled temple home page + sponsorship box. ADDITIVE ONLY; nothing
-- existing is redefined (temple_space_admin, temple_space_do, temple_roles_do stay as they are).
-- Owner (SX, 7 Dec): the Pujari decorates the official temple home page or authorises chosen people for specific activities;
-- a dedicated advertisement/sponsorship box; devotees, outsiders, businesses, artists and institutions approach the Pujari;
-- the Pujari decides what shows, who and for how long, subject to temple-management authorisation for commercial items;
-- official advertisement revenue belongs to the temple; lightweight (fixed boxes, compact cards, scheduled expiry);
-- Bhaktula Vedika stays independently reachable. Owner, 7 Dec: "You decide" → decisions below.
-- Decisions:
--   * Commercial authorisation (an advertisement, or anything from a business) = the temple's top person (who added the
--     temple, temple_temples.added_by) OR an approved Pujari labelled 'committee' (temple_member_roles). It is recorded
--     with who and when. Nothing commercial is shown without it.
--   * Delegation is per activity with an end date (max 180 days): 'decorate' (home page boxes, colour, greeting) and
--     'sponsors' (review requests, set dates). A delegate never gives commercial authorisation and never delegates further.
--   * No money moves in the app (payment stays off). The card says the revenue goes to the temple; amounts are not stored.
--   * Sponsor cards are text only (no links, no phone numbers: temple_text_ok), at most 6 shown, each for at most 90 days,
--     and disappear by themselves after their end date. A person may have at most 3 open requests per temple.
--   * The devotees' space (Bhaktula Vedika) is not a box the Pujari can hide: it always stays reachable.
-- Rollback (nothing else depends on it):
--   drop function if exists public.temple_space_home_public(uuid), public.temple_space_home_do(text, text, uuid, jsonb),
--     public.temple_commercial_ok(text, uuid), public.temple_space_can(text, uuid, text);
--   drop table if exists public.temple_space_sponsors, public.temple_space_delegates, public.temple_space_home;

create table if not exists public.temple_space_home (
  temple_id uuid primary key references public.temple_temples(id) on delete cascade,
  boxes jsonb not null default '[]'::jsonb,
  tone text not null default 'maroon' check (tone in ('maroon', 'orange', 'green', 'blue', 'purple')),
  greeting text check (greeting is null or char_length(greeting) <= 120),
  updated_by text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.temple_space_delegates (
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  activity text not null check (activity in ('decorate', 'sponsors')),
  until_on date not null,
  granted_by text not null,
  granted_at timestamptz not null default now(),
  primary key (temple_id, phone_e164, activity)
);

create table if not exists public.temple_space_sponsors (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  by_phone text not null references public.temple_bot_users(phone_e164) on delete cascade,
  from_kind text not null check (from_kind in ('devotee', 'outsider', 'business', 'artist', 'institution')),
  kind text not null check (kind in ('ad', 'sponsorship', 'programme', 'contribution')),
  name text not null check (char_length(name) between 2 and 60),
  title text not null check (char_length(title) between 3 and 60),
  body text check (body is null or char_length(body) <= 200),
  status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'ended')),
  starts_on date,
  ends_on date,
  commercial_ok_by text,
  commercial_ok_at timestamptz,
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on is null or (starts_on is not null and ends_on >= starts_on and ends_on <= starts_on + 90))
);
create index if not exists temple_space_sponsors_temple on public.temple_space_sponsors (temple_id, status, ends_on);

alter table public.temple_space_home enable row level security;
alter table public.temple_space_delegates enable row level security;
alter table public.temple_space_sponsors enable row level security;
revoke all on public.temple_space_home, public.temple_space_delegates, public.temple_space_sponsors from anon, authenticated;
grant all on public.temple_space_home, public.temple_space_delegates, public.temple_space_sponsors to service_role;

-- Top person, or an approved Pujari labelled 'committee', of this temple.
create or replace function public.temple_commercial_ok(p_phone text, p_temple uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_phone is not null and p_temple is not null and exists (
    select 1 from public.temple_temples t where t.id = p_temple and not t.hidden and (t.added_by = p_phone or exists (
      select 1 from public.temple_member_roles r join public.temple_pujaris p on p.temple_id = r.temple_id and p.phone_e164 = r.phone_e164
      where r.temple_id = t.id and r.phone_e164 = p_phone and r.role = 'committee' and p.status = 'approved')));
$$;

-- A temple admin, or someone delegated this activity until a date not yet passed.
create or replace function public.temple_space_can(p_phone text, p_temple uuid, p_activity text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.temple_space_admin(p_phone, p_temple) or exists (
    select 1 from public.temple_space_delegates d join public.temple_temples t on t.id = d.temple_id
    where d.temple_id = p_temple and d.phone_e164 = p_phone and d.activity = p_activity and not t.hidden
      and d.until_on >= (now() at time zone 'Asia/Kolkata')::date);
$$;

-- Public: the temple's home decoration and the sponsor cards showing today. No phone numbers.
create or replace function public.temple_space_home_public(p_temple uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'home', (select jsonb_build_object('boxes', h.boxes, 'tone', h.tone, 'greeting', h.greeting)
             from public.temple_space_home h join public.temple_temples t on t.id = h.temple_id where h.temple_id = p_temple and not t.hidden),
    'sponsors', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'from_kind', s.from_kind, 'name', s.name,
        'title', s.title, 'body', s.body, 'ends_on', s.ends_on) order by s.starts_on, s.created_at)
      from (select x.* from public.temple_space_sponsors x join public.temple_temples t on t.id = x.temple_id
            where x.temple_id = p_temple and not t.hidden and x.status = 'approved'
              and (now() at time zone 'Asia/Kolkata')::date between x.starts_on and x.ends_on
              and (x.kind <> 'ad' and x.from_kind <> 'business' or x.commercial_ok_at is not null)
            order by x.starts_on, x.created_at limit 6) s), '[]'::jsonb));
$$;

create or replace function public.temple_space_home_do(p_token text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); today date := (now() at time zone 'Asia/Kolkata')::date;
  b jsonb; x jsonb; ids text[] := array[]::text[]; sp public.temple_space_sponsors; nid uuid; d1 date; d2 date; who text;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.temple_temples where id = p_temple and not hidden) then raise exception 'no_temple'; end if;

  if p_op = 'rights' then
    return jsonb_build_object('admin', public.temple_space_admin(v, p_temple), 'decorate', public.temple_space_can(v, p_temple, 'decorate'),
      'sponsors', public.temple_space_can(v, p_temple, 'sponsors'), 'commercial', public.temple_commercial_ok(v, p_temple));
  end if;

  if p_op = 'set_home' then
    if not public.temple_space_can(v, p_temple, 'decorate') then raise exception 'not_allowed'; end if;
    b := coalesce(a->'boxes', '[]'::jsonb);
    if jsonb_typeof(b) <> 'array' or jsonb_array_length(b) > 10 then raise exception 'bad_boxes'; end if;
    for x in select * from jsonb_array_elements(b) loop
      if x->>'id' not in ('live', 'daily', 'special', 'seva', 'sadhana', 'pilgrimage', 'knowledge', 'sponsors') or x->>'id' = any(ids)
         or jsonb_typeof(x->'on') <> 'boolean' or char_length(coalesce(x->>'title', '')) > 30 or not public.temple_text_ok(x->>'title') then
        raise exception 'bad_boxes';
      end if;
      ids := ids || (x->>'id');
    end loop;
    if char_length(coalesce(a->>'greeting', '')) > 120 or not public.temple_text_ok(a->>'greeting') then raise exception 'bad_text'; end if;
    insert into public.temple_space_home(temple_id, boxes, tone, greeting, updated_by)
      values (p_temple, (select coalesce(jsonb_agg(jsonb_build_object('id', e->>'id', 'on', (e->>'on')::boolean, 'title', nullif(btrim(coalesce(e->>'title', '')), ''))), '[]'::jsonb) from jsonb_array_elements(b) e),
              coalesce(a->>'tone', 'maroon'), nullif(btrim(coalesce(a->>'greeting', '')), ''), v)
      on conflict (temple_id) do update set boxes = excluded.boxes, tone = excluded.tone, greeting = excluded.greeting, updated_by = v, updated_at = now();
    return jsonb_build_object('ok', true);
  end if;

  if p_op in ('delegates', 'delegate', 'undelegate') then
    if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;
    if p_op = 'delegate' then
      who := regexp_replace(coalesce(a->>'phone', ''), '[^0-9]', '', 'g');
      if char_length(who) = 10 then who := '91' || who; end if;   -- stored as 12 digits, no '+' (same as temple_bot_users)
      if not exists (select 1 from public.temple_bot_users where phone_e164 = who) then raise exception 'not_registered'; end if;
      d1 := (a->>'until_on')::date;
      if a->>'activity' not in ('decorate', 'sponsors') or d1 is null or d1 < today or d1 > today + 180 then raise exception 'bad_time'; end if;
      if (select count(*) from public.temple_space_delegates where temple_id = p_temple) >= 10 then raise exception 'too_many'; end if;
      insert into public.temple_space_delegates(temple_id, phone_e164, activity, until_on, granted_by) values (p_temple, who, a->>'activity', d1, v)
        on conflict (temple_id, phone_e164, activity) do update set until_on = excluded.until_on, granted_by = v, granted_at = now();
    elsif p_op = 'undelegate' then
      delete from public.temple_space_delegates where temple_id = p_temple and phone_e164 = a->>'phone' and activity = a->>'activity';
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('phone', d.phone_e164, 'name', u.display_name, 'activity', d.activity, 'until_on', d.until_on) order by d.until_on)
      from public.temple_space_delegates d left join public.temple_bot_users u on u.phone_e164 = d.phone_e164 where d.temple_id = p_temple), '[]'::jsonb);
  end if;

  if p_op = 'sponsor_ask' then
    if a->>'from_kind' not in ('devotee', 'outsider', 'business', 'artist', 'institution') or a->>'kind' not in ('ad', 'sponsorship', 'programme', 'contribution')
       or char_length(btrim(coalesce(a->>'name', ''))) not between 2 and 60 or char_length(btrim(coalesce(a->>'title', ''))) not between 3 and 60
       or char_length(coalesce(a->>'body', '')) > 200 or not public.temple_text_ok(a->>'name') or not public.temple_text_ok(a->>'title') or not public.temple_text_ok(a->>'body') then
      raise exception 'bad_text';
    end if;
    if (select count(*) from public.temple_space_sponsors where temple_id = p_temple and by_phone = v and status = 'requested') >= 3 then raise exception 'too_many'; end if;
    insert into public.temple_space_sponsors(temple_id, by_phone, from_kind, kind, name, title, body)
      values (p_temple, v, a->>'from_kind', a->>'kind', btrim(a->>'name'), btrim(a->>'title'), nullif(btrim(coalesce(a->>'body', '')), '')) returning id into nid;
    return jsonb_build_object('id', nid);
  end if;

  if p_op = 'my_sponsors' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'title', s.title, 'status', s.status, 'starts_on', s.starts_on,
        'ends_on', s.ends_on, 'at', s.created_at) order by s.created_at desc)
      from public.temple_space_sponsors s where s.temple_id = p_temple and s.by_phone = v), '[]'::jsonb);
  end if;

  if p_op = 'sponsor_list' then
    if not public.temple_space_can(v, p_temple, 'sponsors') then raise exception 'not_allowed'; end if;
    return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'from_kind', s.from_kind, 'name', s.name, 'title', s.title,
        'body', s.body, 'status', case when s.status = 'approved' and s.ends_on < today then 'ended' else s.status end, 'starts_on', s.starts_on, 'ends_on', s.ends_on,
        'commercial', (s.kind = 'ad' or s.from_kind = 'business'), 'commercial_ok', s.commercial_ok_at is not null, 'phone', s.by_phone, 'at', s.created_at)
        order by (s.status = 'requested') desc, s.created_at desc)
      from (select * from public.temple_space_sponsors where temple_id = p_temple order by created_at desc limit 60) s), '[]'::jsonb);
  end if;

  if p_op in ('sponsor_approve', 'sponsor_reject', 'sponsor_end', 'commercial_ok') then
    select * into sp from public.temple_space_sponsors where id = (a->>'id')::uuid and temple_id = p_temple;
    if sp.id is null then raise exception 'not_found'; end if;
    if p_op = 'commercial_ok' then
      if not public.temple_commercial_ok(v, p_temple) then raise exception 'not_management'; end if;
      update public.temple_space_sponsors set commercial_ok_by = v, commercial_ok_at = now() where id = sp.id;
      return jsonb_build_object('ok', true);
    end if;
    if not public.temple_space_can(v, p_temple, 'sponsors') then raise exception 'not_allowed'; end if;
    if p_op = 'sponsor_reject' then
      update public.temple_space_sponsors set status = 'rejected', decided_by = v, decided_at = now() where id = sp.id;
    elsif p_op = 'sponsor_end' then
      update public.temple_space_sponsors set status = 'ended', decided_by = v, decided_at = now() where id = sp.id;
    else
      d1 := (a->>'starts_on')::date; d2 := (a->>'ends_on')::date;
      if d1 is null or d2 is null or d1 < today or d2 < d1 or d2 > d1 + 90 then raise exception 'bad_time'; end if;
      if (sp.kind = 'ad' or sp.from_kind = 'business') and sp.commercial_ok_at is null then raise exception 'needs_management'; end if;
      update public.temple_space_sponsors set status = 'approved', starts_on = d1, ends_on = d2, decided_by = v, decided_at = now() where id = sp.id;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  raise exception 'bad_op';
end $$;

revoke all on function public.temple_commercial_ok(text, uuid), public.temple_space_can(text, uuid, text) from public, anon, authenticated;
grant execute on function public.temple_commercial_ok(text, uuid), public.temple_space_can(text, uuid, text) to service_role;
revoke all on function public.temple_space_home_public(uuid), public.temple_space_home_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_space_home_public(uuid), public.temple_space_home_do(text, text, uuid, jsonb) to anon, authenticated, service_role;
