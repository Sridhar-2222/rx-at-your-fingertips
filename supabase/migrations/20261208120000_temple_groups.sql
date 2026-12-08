-- Temple Circles · groups (🟤 SX, 8 Dec 2026). ADDITIVE ONLY; nothing existing is redefined.
-- Owner, 8 Dec 2026: "create space for postings for temple for groups for pilgrimage groups, temple groups, devotees and
-- pujari group", then "Open groups, location yes, build all four". NOT applied: needs the owner's OK after a dry run.
-- Four kinds:
--   temple  : one per temple, made on first use. Members = the temple's circle (temple_space_circle) and its Pujari side
--             (temple_space_admin). The Pujari side posts at once; a devotee's post waits for the Pujari's approval.
--   devotee : started by any signed-in devotee (max 3 new groups a day). OPEN: anyone signed in may join. All members post.
--   yatra   : one trip (place, dates). Join with the organiser's 8-letter code; the organiser accepts each person.
--             Location: each member may share theirs, only from the day before the trip to the day after it, rounded to
--             about 10 m, shown to members as names on a map list. After ends_on + 7 days the group is closed: no new
--             posts or joins, location cleared, hidden from lists.
--   pujari  : one group. Members = approved Pujaris and temple adders (temple_space_admin of any temple) and central
--             editors (temple_space_editors, who moderate). Devotees never see it.
-- Every group: names only, never phone numbers (gr_text_problem refuses numbers and job-fee words); a photo is a small
-- data URL kept 3 days, then removed (text stays); 3 reports hide a post; the group admin, Pujari side or a central
-- editor may hide/show; 20 posts per 10 minutes per person. All access through temple_group_do (device key).
-- Rollback (nothing else depends on it):
--   drop function if exists public.temple_group_do(text, text, uuid, jsonb), public.temple_group_role(text, uuid);
--   drop table if exists public.temple_group_reports, public.temple_group_posts, public.temple_group_members, public.temple_groups;

create table if not exists public.temple_groups (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('temple', 'devotee', 'yatra', 'pujari')),
  temple_id uuid references public.temple_temples(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  about text check (about is null or char_length(about) <= 300),
  place text check (place is null or char_length(place) between 2 and 80),
  starts_on date,
  ends_on date,
  code text unique check (code is null or code ~ '^[A-F0-9]{8}$'),
  created_by text references public.temple_bot_users(phone_e164) on delete set null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check ((kind = 'temple') = (temple_id is not null)),
  check (kind <> 'yatra' or (place is not null and starts_on is not null and ends_on is not null and ends_on >= starts_on and code is not null))
);
create unique index if not exists temple_groups_one_per_temple on public.temple_groups (temple_id) where kind = 'temple';
create unique index if not exists temple_groups_one_pujari on public.temple_groups (kind) where kind = 'pujari';

create table if not exists public.temple_group_members (
  group_id uuid not null references public.temple_groups(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  role text not null check (role in ('admin', 'member', 'pending')),
  joined_at timestamptz not null default now(),
  lat numeric(8, 4) check (lat is null or lat between -90 and 90),
  lng numeric(8, 4) check (lng is null or lng between -180 and 180),
  located_at timestamptz,
  primary key (group_id, phone_e164)
);
create index if not exists temple_group_members_phone on public.temple_group_members (phone_e164);

create table if not exists public.temple_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.temple_groups(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  photo text check (photo is null or (char_length(photo) <= 300000 and photo ~ '^data:image/(jpeg|webp|png);base64,')),
  status text not null default 'shown' check (status in ('shown', 'pending', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists temple_group_posts_group on public.temple_group_posts (group_id, created_at desc);
create index if not exists temple_group_posts_author on public.temple_group_posts (phone_e164, created_at desc);

create table if not exists public.temple_group_reports (
  post_id uuid not null references public.temple_group_posts(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  at timestamptz not null default now(),
  primary key (post_id, phone_e164)
);

alter table public.temple_groups enable row level security;
alter table public.temple_group_members enable row level security;
alter table public.temple_group_posts enable row level security;
alter table public.temple_group_reports enable row level security;
revoke all on public.temple_groups, public.temple_group_members, public.temple_group_posts, public.temple_group_reports from anon, authenticated;
grant all on public.temple_groups, public.temple_group_members, public.temple_group_posts, public.temple_group_reports to service_role;

-- A person's role in a group: 'admin', 'member', 'pending' or null. Central editors are admins of the Pujari group only.
create or replace function public.temple_group_role(p_phone text, p_group uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare g public.temple_groups;
begin
  select * into g from public.temple_groups where id = p_group and not hidden;
  if not found or p_phone is null then return null; end if;
  if g.kind = 'temple' then
    if public.temple_space_admin(p_phone, g.temple_id) then return 'admin'; end if;
    if exists (select 1 from public.temple_space_circle c where c.temple_id = g.temple_id and c.phone_e164 = p_phone) then return 'member'; end if;
    return null;
  end if;
  if g.kind = 'pujari' then
    if exists (select 1 from public.temple_space_editors e where e.phone_e164 = p_phone) then return 'admin'; end if;
    if exists (select 1 from public.temple_temples t where not t.hidden and (t.added_by = p_phone
         or exists (select 1 from public.temple_pujaris p where p.temple_id = t.id and p.phone_e164 = p_phone and p.status = 'approved'))) then
      return 'member'; end if;
    return null;
  end if;
  return (select m.role from public.temple_group_members m where m.group_id = p_group and m.phone_e164 = p_phone);
end;
$$;

create or replace function public.temple_group_do(p_token text, p_op text, p_group uuid default null, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v text := public.temple_phone(p_token);
  g public.temple_groups;
  r text;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  is_editor boolean;
  closed boolean;
  t text;
  pid uuid;
  n int;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  is_editor := exists (select 1 from public.temple_space_editors e where e.phone_e164 = v);

  if p_op = 'list' then
    -- Make the groups this person can see: one per temple of their circle or Pujari side, and the Pujari group.
    insert into public.temple_groups(kind, temple_id, name)
      select 'temple', t.id, t.name from public.temple_temples t
      where not t.hidden and (exists (select 1 from public.temple_space_circle c where c.temple_id = t.id and c.phone_e164 = v)
        or public.temple_space_admin(v, t.id))
      on conflict do nothing;
    if is_editor or exists (select 1 from public.temple_temples t where not t.hidden and public.temple_space_admin(v, t.id)) then
      insert into public.temple_groups(kind, name) values ('pujari', 'పూజారుల సమూహం') on conflict do nothing;
    end if;
    return coalesce((select jsonb_agg(x order by (x->>'kind') <> 'pujari', (x->>'kind') <> 'temple', x->>'role' is null, x->>'name') from (
      select jsonb_build_object('id', g2.id, 'kind', g2.kind, 'name', g2.name, 'about', g2.about, 'place', g2.place,
        'starts_on', g2.starts_on, 'ends_on', g2.ends_on, 'role', public.temple_group_role(v, g2.id),
        'code', case when public.temple_group_role(v, g2.id) = 'admin' then g2.code end,
        'members', case g2.kind
          when 'temple' then (select count(*) from public.temple_space_circle c where c.temple_id = g2.temple_id)
          when 'pujari' then null
          else (select count(*) from public.temple_group_members m where m.group_id = g2.id and m.role <> 'pending') end,
        'last_at', (select max(p.created_at) from public.temple_group_posts p where p.group_id = g2.id and p.status = 'shown')) x
      from public.temple_groups g2
      where not g2.hidden and not (g2.kind = 'yatra' and g2.ends_on + 7 < today)
        and (public.temple_group_role(v, g2.id) is not null or g2.kind = 'devotee')
      order by g2.created_at desc limit 200) s), '[]'::jsonb);
  end if;

  if p_op = 'create' then
    t := coalesce(p_args->>'kind', '');
    if t not in ('devotee', 'yatra') then raise exception 'bad_kind'; end if;
    if (select count(*) from public.temple_groups where created_by = v and created_at > now() - interval '1 day') >= 3 then raise exception 'too_many'; end if;
    if public.gr_text_problem(coalesce(p_args->>'name', '') || ' ' || coalesce(p_args->>'about', '') || ' ' || coalesce(p_args->>'place', '')) is not null then
      raise exception '%', public.gr_text_problem(coalesce(p_args->>'name', '') || ' ' || coalesce(p_args->>'about', '') || ' ' || coalesce(p_args->>'place', ''));
    end if;
    if t = 'yatra' then
      if (p_args->>'starts_on')::date < today - 1 or (p_args->>'starts_on')::date > today + 365
         or (p_args->>'ends_on')::date < (p_args->>'starts_on')::date or (p_args->>'ends_on')::date > (p_args->>'starts_on')::date + 60 then
        raise exception 'bad_dates'; end if;
    end if;
    insert into public.temple_groups(kind, name, about, place, starts_on, ends_on, code, created_by)
      values (t, btrim(p_args->>'name'), nullif(btrim(coalesce(p_args->>'about', '')), ''),
        case when t = 'yatra' then btrim(p_args->>'place') end,
        case when t = 'yatra' then (p_args->>'starts_on')::date end, case when t = 'yatra' then (p_args->>'ends_on')::date end,
        case when t = 'yatra' then upper(encode(gen_random_bytes(4), 'hex')) end, v)
      returning * into g;
    insert into public.temple_group_members(group_id, phone_e164, role) values (g.id, v, 'admin');
    return jsonb_build_object('id', g.id, 'code', g.code);
  end if;

  if p_op = 'find_code' then
    select * into g from public.temple_groups where code = upper(btrim(coalesce(p_args->>'code', ''))) and kind = 'yatra' and not hidden and ends_on + 7 >= today;
    if not found then raise exception 'no_group'; end if;
    return jsonb_build_object('id', g.id, 'name', g.name, 'place', g.place, 'starts_on', g.starts_on, 'ends_on', g.ends_on,
      'role', public.temple_group_role(v, g.id));
  end if;

  select * into g from public.temple_groups where id = p_group and not hidden;
  if not found then raise exception 'no_group'; end if;
  r := public.temple_group_role(v, g.id);
  closed := g.kind = 'yatra' and g.ends_on + 7 < today;

  if p_op = 'join' then
    if closed then raise exception 'closed'; end if;
    if r is not null then return jsonb_build_object('role', r); end if;
    if g.kind = 'pujari' then raise exception 'not_pujari'; end if;
    if g.kind = 'temple' then
      if (select count(*) from public.temple_space_circle where phone_e164 = v) >= 20 then raise exception 'too_many'; end if;
      insert into public.temple_space_circle(temple_id, phone_e164) values (g.temple_id, v) on conflict do nothing;
      return jsonb_build_object('role', 'member');
    end if;
    if (select count(*) from public.temple_group_members where phone_e164 = v) >= 50 then raise exception 'too_many'; end if;
    if g.kind = 'yatra' then
      if upper(btrim(coalesce(p_args->>'code', ''))) <> g.code then raise exception 'bad_code'; end if;
      if (select count(*) from public.temple_group_members where group_id = g.id) >= 100 then raise exception 'full'; end if;
      insert into public.temple_group_members(group_id, phone_e164, role) values (g.id, v, 'pending');
      return jsonb_build_object('role', 'pending');
    end if;
    if (select count(*) from public.temple_group_members where group_id = g.id) >= 1000 then raise exception 'full'; end if;
    insert into public.temple_group_members(group_id, phone_e164, role) values (g.id, v, 'member');
    return jsonb_build_object('role', 'member');
  end if;

  if p_op = 'leave' then
    if g.kind = 'temple' then delete from public.temple_space_circle where temple_id = g.temple_id and phone_e164 = v;
    elsif g.kind in ('devotee', 'yatra') then delete from public.temple_group_members where group_id = g.id and phone_e164 = v;
    else raise exception 'bad_op'; end if;
    return jsonb_build_object('ok', true);
  end if;

  if r is null or r = 'pending' then raise exception 'not_member'; end if;

  if p_op = 'posts' then
    update public.temple_group_posts set photo = null where group_id = g.id and photo is not null and created_at < now() - interval '3 days';
    return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'body', p.body, 'photo', p.photo, 'status', p.status, 'at', p.created_at,
        'mine', p.phone_e164 = v, 'name', coalesce(nullif(btrim(u.display_name), ''), 'భక్తులు'),
        'pujari', g.kind = 'temple' and public.temple_space_admin(p.phone_e164, g.temple_id)) order by p.created_at desc)
      from (select * from public.temple_group_posts q where q.group_id = g.id
              and (q.status = 'shown' or q.phone_e164 = v or r = 'admin') order by q.created_at desc limit 100) p
      join public.temple_bot_users u on u.phone_e164 = p.phone_e164), '[]'::jsonb);
  end if;

  if p_op = 'post' then
    if closed then raise exception 'closed'; end if;
    t := btrim(coalesce(p_args->>'body', ''));
    if char_length(t) < 1 or char_length(t) > 1000 then raise exception 'bad_text'; end if;
    if public.gr_text_problem(t) is not null then raise exception '%', public.gr_text_problem(t); end if;
    if (select count(*) from public.temple_group_posts where phone_e164 = v and created_at > now() - interval '10 minutes') >= 20 then raise exception 'too_often'; end if;
    insert into public.temple_group_posts(group_id, phone_e164, body, photo, status)
      values (g.id, v, t, nullif(p_args->>'photo', ''), case when g.kind = 'temple' and r <> 'admin' then 'pending' else 'shown' end)
      returning id into pid;
    return jsonb_build_object('id', pid, 'status', case when g.kind = 'temple' and r <> 'admin' then 'pending' else 'shown' end);
  end if;

  if p_op = 'delete_post' then
    delete from public.temple_group_posts where id = (p_args->>'post')::uuid and group_id = g.id and phone_e164 = v;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'report' then
    pid := (p_args->>'post')::uuid;
    if not exists (select 1 from public.temple_group_posts where id = pid and group_id = g.id) then raise exception 'no_post'; end if;
    insert into public.temple_group_reports(post_id, phone_e164) values (pid, v) on conflict do nothing;
    if (select count(*) from public.temple_group_reports where post_id = pid) >= 3 then
      update public.temple_group_posts set status = 'hidden' where id = pid;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_op in ('approve', 'hide', 'show') then
    if r <> 'admin' and not is_editor then raise exception 'not_admin'; end if;
    update public.temple_group_posts set status = case when p_op = 'hide' then 'hidden' else 'shown' end
      where id = (p_args->>'post')::uuid and group_id = g.id;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'members' then
    if g.kind = 'temple' then
      return jsonb_build_object('count', (select count(*) from public.temple_space_circle c where c.temple_id = g.temple_id), 'list', '[]'::jsonb);
    end if;
    if g.kind = 'pujari' then return jsonb_build_object('count', null, 'list', '[]'::jsonb); end if;
    return jsonb_build_object('count', (select count(*) from public.temple_group_members m where m.group_id = g.id and m.role <> 'pending'),
      'list', coalesce((select jsonb_agg(jsonb_build_object('mid', substr(encode(digest(m.phone_e164 || g.id::text, 'sha256'), 'hex'), 1, 16),
          'name', coalesce(nullif(btrim(u.display_name), ''), 'భక్తులు'), 'role', m.role, 'me', m.phone_e164 = v) order by m.role = 'pending' desc, m.joined_at)
        from public.temple_group_members m join public.temple_bot_users u on u.phone_e164 = m.phone_e164
        where m.group_id = g.id and (r = 'admin' or m.role <> 'pending')), '[]'::jsonb));
  end if;

  if p_op in ('accept', 'remove') then
    if r <> 'admin' or g.kind not in ('devotee', 'yatra') then raise exception 'not_admin'; end if;
    if p_op = 'accept' then
      update public.temple_group_members m set role = 'member' where m.group_id = g.id and m.role = 'pending'
        and substr(encode(digest(m.phone_e164 || g.id::text, 'sha256'), 'hex'), 1, 16) = p_args->>'mid';
    else
      delete from public.temple_group_members m where m.group_id = g.id and m.role <> 'admin'
        and substr(encode(digest(m.phone_e164 || g.id::text, 'sha256'), 'hex'), 1, 16) = p_args->>'mid';
    end if;
    get diagnostics n = row_count;
    return jsonb_build_object('ok', n > 0);
  end if;

  if p_op in ('locate', 'stop_locate', 'locations') then
    if g.kind <> 'yatra' then raise exception 'bad_op'; end if;
    if today < g.starts_on - 1 or today > g.ends_on + 1 then
      update public.temple_group_members set lat = null, lng = null, located_at = null where group_id = g.id and lat is not null;
      if p_op = 'locate' then raise exception 'not_trip_day'; end if;
      return '[]'::jsonb;
    end if;
    if p_op = 'locate' then
      if (p_args->>'lat')::numeric not between -90 and 90 or (p_args->>'lng')::numeric not between -180 and 180 then raise exception 'bad_place'; end if;
      update public.temple_group_members set lat = round((p_args->>'lat')::numeric, 4), lng = round((p_args->>'lng')::numeric, 4), located_at = now()
        where group_id = g.id and phone_e164 = v;
      return jsonb_build_object('ok', true);
    end if;
    if p_op = 'stop_locate' then
      update public.temple_group_members set lat = null, lng = null, located_at = null where group_id = g.id and phone_e164 = v;
      return jsonb_build_object('ok', true);
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(nullif(btrim(u.display_name), ''), 'భక్తులు'), 'lat', m.lat, 'lng', m.lng,
        'at', m.located_at, 'me', m.phone_e164 = v) order by m.located_at desc)
      from public.temple_group_members m join public.temple_bot_users u on u.phone_e164 = m.phone_e164
      where m.group_id = g.id and m.role <> 'pending' and m.lat is not null and m.located_at > now() - interval '3 hours'), '[]'::jsonb);
  end if;

  raise exception 'bad_op';
end;
$$;

revoke all on function public.temple_group_role(text, uuid), public.temple_group_do(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.temple_group_role(text, uuid) to service_role;
grant execute on function public.temple_group_do(text, text, uuid, jsonb) to anon, authenticated, service_role;
