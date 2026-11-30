-- v42 — Circles made playful (owner, 30 Nov 2026: "make it youth attractive … the whole app playful").
-- Additive on top of 20261130101013_interest_circles.sql:
--   * wall posts can be a PHOTO or a VIDEO clip (Meta media id, re-uploaded to our number by the bot);
--   * reactions ❤️ 🔥 😂 👏 on wall posts (one per person per post; stored as heart/fire/lol/clap);
--   * ✨ sparks (2 per post + 1 per reaction received), 🔥 streak (days in a row with a post), 🌟 star of yesterday,
--     🏆 top 5 of the week;
--   * 🔔 a short "new on your wall" ping to members who wrote to the bot in the last 23 hours (WhatsApp's free window),
--     at most once an hour per person; MUTE / UNMUTE.
-- Tables keep RLS on with no client grants; functions are service_role only.

alter table public.ic_posts drop constraint if exists ic_posts_kind_check;
alter table public.ic_posts drop constraint if exists ic_posts_check;
alter table public.ic_posts add constraint ic_posts_kind_check check (kind in ('text', 'voice', 'link', 'photo', 'video'));
alter table public.ic_posts add constraint ic_posts_check check (
  (kind = 'text' and body is not null) or (kind in ('voice', 'photo', 'video') and media_id is not null) or (kind = 'link' and link_url is not null));

alter table public.ic_people add column if not exists muted boolean not null default false;

create table if not exists public.ic_reactions (
  post_id uuid not null references public.ic_posts(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  emoji text not null check (emoji in ('heart', 'fire', 'lol', 'clap')),
  created_at timestamptz not null default now(),
  primary key (post_id, phone)
);
create index if not exists ic_reactions_post_idx on public.ic_reactions (post_id);

create table if not exists public.ic_notified (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  at timestamptz not null default now()
);

alter table public.ic_reactions enable row level security;
alter table public.ic_notified enable row level security;
revoke all on public.ic_reactions, public.ic_notified from public, anon, authenticated;

-- Members (other than p_except) inside the free window, not muted, not pinged in the last hour. Marks them pinged.
create or replace function public.ic_ping_targets(p_circle uuid, p_except text, p_limit integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare js jsonb;
begin
  with t as (
    select m.phone, coalesce(ct.lang, 'te') as lang
    from public.ic_members m
    join public.ic_people p on p.phone = m.phone and not p.muted
    join public.wa_contacts ct on ct.wa_number = m.phone
    where m.circle_id = p_circle and m.phone <> p_except
      and ct.opted_out_at is null and ct.last_inbound_at > now() - interval '23 hours'
      and not exists (select 1 from public.ic_notified x where x.phone = m.phone and x.at > now() - interval '1 hour')
    order by m.last_seen desc limit greatest(p_limit, 0)
  ), mark as (
    insert into public.ic_notified (phone, at) select phone, now() from t
    on conflict (phone) do update set at = excluded.at
  )
  select coalesce(jsonb_agg(jsonb_build_object('phone', phone, 'lang', lang)), '[]'::jsonb) into js from t;
  return js;
end $$;

-- Sparks of one person (all time, in any circle): 2 per visible post + 1 per reaction received.
create or replace function public.ic_sparks(p_phone text)
returns integer language sql stable security definer set search_path = public as $$
  select (2 * (select count(*) from public.ic_posts where phone = p_phone and not hidden)
    + (select count(*) from public.ic_reactions r join public.ic_posts q on q.id = r.post_id where q.phone = p_phone and not q.hidden))::integer
$$;

-- Days in a row (India time) with a post, ending today or yesterday.
create or replace function public.ic_streak(p_phone text)
returns integer language plpgsql stable security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date; k integer := 0;
begin
  if not exists (select 1 from public.ic_posts where phone = p_phone and (created_at at time zone 'Asia/Kolkata')::date = d) then d := d - 1; end if;
  while k < 365 and exists (select 1 from public.ic_posts where phone = p_phone and (created_at at time zone 'Asia/Kolkata')::date = d) loop
    k := k + 1; d := d - 1;
  end loop;
  return k;
end $$;

-- Star of yesterday in a circle: the post with most reactions (at least 1).
create or replace function public.ic_star(p_circle uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', coalesce(p.nickname, 'Member'), 'kind', q.kind, 'reacts', count(r.*))
  from public.ic_posts q
  join public.ic_reactions r on r.post_id = q.id
  left join public.ic_people p on p.phone = q.phone
  where q.circle_id = p_circle and not q.hidden
    and (q.created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date - 1
  group by q.id, p.nickname, q.kind
  order by count(r.*) desc, min(r.created_at) limit 1
$$;

-- Home card: sparks, streak, star of yesterday, new posts since you last looked.
create or replace function public.ic_home_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; seen timestamptz;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  select last_seen into seen from public.ic_members where circle_id = c and phone = p_phone;
  if c is null or seen is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true, 'sparks', public.ic_sparks(p_phone), 'streak', public.ic_streak(p_phone),
    'star', public.ic_star(c),
    'fresh', (select count(*) from public.ic_posts where circle_id = c and not hidden and expires_at > now()
              and phone <> p_phone and created_at > seen));
end $$;

-- 🏆 Top 5 of the last 7 days in my circle.
create or replace function public.ic_top_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true, 'sparks', public.ic_sparks(p_phone), 'top', coalesce((
    select jsonb_agg(jsonb_build_object('name', x.name, 'sparks', x.s, 'me', x.phone = p_phone) order by x.s desc, x.name)
    from (
      select q.phone, coalesce(p.nickname, 'Member') as name,
        (2 * count(distinct q.id) + count(r.*))::integer as s
      from public.ic_posts q
      join public.ic_members m on m.circle_id = c and m.phone = q.phone
      left join public.ic_people p on p.phone = q.phone
      left join public.ic_reactions r on r.post_id = q.id
      where q.circle_id = c and not q.hidden and q.created_at > now() - interval '7 days'
      group by q.phone, p.nickname
      order by 3 desc, 2 limit 5) x), '[]'::jsonb));
end $$;

-- A reaction on wall post n. Own posts can't be reacted to. Returns the counts and, when the author is inside the free
-- window, not muted and not pinged in the last hour, who to ping.
create or replace function public.ic_react_svc(p_phone text, p_n integer, p_emoji text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; pid uuid; owner text; me_name text; ping jsonb := null; total integer;
begin
  if p_emoji not in ('heart', 'fire', 'lol', 'clap') then return jsonb_build_object('ok', false, 'reason', 'bad_emoji'); end if;
  select circle_id, nickname into c, me_name from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  select w.id, w.phone into pid, owner from public.ic_wall_rows(c) w where w.n = p_n;
  if pid is null then return jsonb_build_object('ok', false, 'reason', 'no_post'); end if;
  if owner = p_phone then return jsonb_build_object('ok', false, 'reason', 'own_post'); end if;
  if (select count(*) from public.ic_reactions where phone = p_phone and created_at > now() - interval '1 hour') >= 60 then
    return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  insert into public.ic_reactions (post_id, phone, emoji) values (pid, p_phone, p_emoji)
  on conflict (post_id, phone) do update set emoji = excluded.emoji, created_at = now();
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  select count(*) into total from public.ic_reactions where post_id = pid;
  if exists (select 1 from public.ic_people p join public.wa_contacts ct on ct.wa_number = p.phone
             where p.phone = owner and not p.muted and ct.opted_out_at is null and ct.last_inbound_at > now() - interval '23 hours')
     and not exists (select 1 from public.ic_notified x where x.phone = owner and x.at > now() - interval '1 hour') then
    insert into public.ic_notified (phone, at) values (owner, now()) on conflict (phone) do update set at = excluded.at;
    select jsonb_build_object('phone', owner, 'lang', coalesce((select lang from public.wa_contacts where wa_number = owner), 'te'),
      'sparks', public.ic_sparks(owner)) into ping;
  end if;
  return jsonb_build_object('ok', true, 'total', total, 'from_name', coalesce(me_name, 'Member'), 'ping', ping);
end $$;

create or replace function public.ic_mute_svc(p_phone text, p_mute boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update public.ic_people set muted = p_mute where phone = p_phone;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Posts: photo and video too. A post returns sparks / streak and the members to ping (≤ 20).
create or replace function public.ic_post_svc(p_phone text, p_kind text, p_body text, p_media_id text, p_link text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; b text := nullif(btrim(coalesce(p_body, '')), ''); l text := nullif(btrim(coalesce(p_link, '')), ''); bad text;
  nick text; first_today boolean;
begin
  select circle_id, nickname into c, nick from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  if (select count(*) from public.ic_posts where phone = p_phone and created_at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  if b is not null and char_length(b) > 300 then b := left(b, 300); end if;
  bad := public.gr_text_problem(b);
  if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;
  if p_kind = 'link' then
    if l is null or not public.gr_link_ok(l) or char_length(l) > 300 then return jsonb_build_object('ok', false, 'reason', 'link_not_allowed'); end if;
  elsif p_kind in ('voice', 'photo', 'video') then
    if p_media_id is null or p_media_id !~ '^[0-9A-Za-z_-]{1,100}$' then return jsonb_build_object('ok', false, 'reason', 'bad_media'); end if;
  elsif p_kind = 'text' then
    if b is null then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  else return jsonb_build_object('ok', false, 'reason', 'bad_kind');
  end if;
  first_today := not exists (select 1 from public.ic_posts where phone = p_phone
    and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date);
  insert into public.ic_posts (circle_id, phone, kind, body, media_id, link_url)
  values (c, p_phone, p_kind, b, case when p_kind in ('voice', 'photo', 'video') then p_media_id end, case when p_kind = 'link' then l end);
  update public.ic_people set post_until = null where phone = p_phone;
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'name', coalesce(nick, 'Member'),
    'sparks', public.ic_sparks(p_phone), 'streak', public.ic_streak(p_phone), 'first_today', first_today,
    'notify', public.ic_ping_targets(c, p_phone, 20));
end $$;

-- Wall: reactions per post (counts by emoji) and my own reaction.
create or replace function public.ic_wall_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null or not exists (select 1 from public.ic_members where circle_id = c and phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  update public.ic_members set last_seen = now() where circle_id = c and phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'star', public.ic_star(c), 'posts', coalesce((select jsonb_agg(jsonb_build_object(
      'n', w.n, 'kind', w.kind, 'name', coalesce(p.nickname, 'Member'), 'me', w.phone = p_phone, 'body', w.body,
      'media_id', w.media_id, 'link', w.link_url, 'at', w.created_at,
      'reacts', coalesce((select jsonb_object_agg(e.emoji, e.k) from (select emoji, count(*) as k from public.ic_reactions
                 where post_id = w.id group by emoji) e), '{}'::jsonb),
      'mine', (select emoji from public.ic_reactions where post_id = w.id and phone = p_phone)) order by w.n)
    from public.ic_wall_rows(c) w left join public.ic_people p on p.phone = w.phone), '[]'::jsonb));
end $$;

revoke all on function public.ic_ping_targets(uuid, text, integer), public.ic_sparks(text), public.ic_streak(text), public.ic_star(uuid),
  public.ic_home_svc(text), public.ic_top_svc(text), public.ic_react_svc(text, integer, text), public.ic_mute_svc(text, boolean),
  public.ic_post_svc(text, text, text, text, text), public.ic_wall_svc(text) from public, anon, authenticated;
grant execute on function public.ic_home_svc(text), public.ic_top_svc(text), public.ic_react_svc(text, integer, text),
  public.ic_mute_svc(text, boolean), public.ic_post_svc(text, text, text, text, text), public.ic_wall_svc(text) to service_role;
