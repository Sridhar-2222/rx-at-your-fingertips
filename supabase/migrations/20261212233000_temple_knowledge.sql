-- Temple Knowledge DB v1 + మా గుడి – మా దైవం – మా అనుభవాలు (CLAUDE, 12 Dec 2026; owner session "TEMPLE AI — EXCLUSIVE
-- DEVELOPMENT": "make all the temple information collected so far one comprehensive database", "complete the Ma Gudi
-- section", "do not delete existing data, avoid duplicates").
-- ADDITIVE ONLY: seven new tables and five new functions; nothing existing is changed or dropped.
-- NOT APPLIED. Listed in supabase/tests/pending-migrations.txt; needs the owner's written OK before it goes live.
--
-- 1. Knowledge DB (temple_kb_*): one row per real place (temples, shrines, confluences, jataras), one row per list or
--    circuit (traditional lists such as Jyotirlingas, curated and geographic groups), membership rows (one place may be in
--    many lists: "one place, many views"), topics (festivals, vratas, deekshas, poojas, philosophy, rivers) and place-topic
--    links. Rows come from the staged PR #748 / #779 / #780 data plus expansion batch 1 (seed migration 20261212233100).
--    Everything arrives verification 'unverified', visibility 'hidden'. The public reader returns ONLY rows a central
--    editor (temple_space_editors) has checked against a source and published; nothing staged is shown to devotees.
-- 2. మా గుడి – మా దైవం – మా అనుభవాలు (temple_experiences): a signed-in devotee (Temple device key) writes about their
--    temple, their deity and their experience. Self-owned (the owner rule of 1 Dec 2026: devotee pages are self-managed, no
--    central review); names only, never phone numbers (gr_text_problem); 5 posts a day; 3 reports from different devotees
--    hide a post; a central editor may hide or show again; the author may delete their own post.
-- Rollback (nothing else depends on these):
--   drop function if exists public.temple_kb_read(text, jsonb), public.temple_kb_edit(text, text, jsonb),
--     public.temple_exp_feed(jsonb), public.temple_exp_do(text, text, jsonb), public.temple_kb_counts();
--   drop table if exists public.temple_experience_reports, public.temple_experiences, public.temple_kb_place_topics,
--     public.temple_kb_topics, public.temple_kb_members, public.temple_kb_groups, public.temple_kb_places;

create table if not exists public.temple_kb_places (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  name_te text not null check (char_length(name_te) between 2 and 120),
  name_en text not null check (char_length(name_en) between 2 and 120),
  aliases text[] not null default '{}' check (cardinality(aliases) <= 12),
  deity_te text check (deity_te is null or char_length(deity_te) between 2 and 120),
  deity_en text check (deity_en is null or char_length(deity_en) between 2 and 120),
  state_te text check (state_te is null or char_length(state_te) between 2 and 60),
  state_en text check (state_en is null or char_length(state_en) between 2 and 60),
  district_en text check (district_en is null or char_length(district_en) between 2 and 60),
  place_en text check (place_en is null or char_length(place_en) between 2 and 160),
  entity_type text not null default 'temple' check (entity_type in ('temple', 'shrine', 'confluence', 'jatara', 'city', 'tirtha', 'other')),
  parent_id text references public.temple_kb_places(id) on delete set null,
  summary_te text check (summary_te is null or char_length(summary_te) <= 1500),
  summary_en text check (summary_en is null or char_length(summary_en) <= 1500),
  -- No invented coordinates: filled only from a checked source, together with that source.
  lat numeric(8, 5) check (lat is null or lat between -90 and 90),
  lng numeric(8, 5) check (lng is null or lng between -180 and 180),
  official_url text check (official_url is null or official_url ~ '^https://[^\s]{4,300}$'),
  source_note text check (source_note is null or char_length(source_note) <= 600),
  doubt text check (doubt is null or char_length(doubt) <= 400),
  provenance jsonb not null default '{}'::jsonb check (pg_column_size(provenance) < 8000),
  verification text not null default 'unverified' check (verification in ('unverified', 'verified')),
  visibility text not null default 'hidden' check (visibility in ('hidden', 'public')),
  verified_by text,
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lng is null)),
  check (visibility = 'hidden' or verification = 'verified'),
  check (verification = 'unverified' or (verified_by is not null and verified_at is not null and source_note is not null))
);
create index if not exists temple_kb_places_state on public.temple_kb_places (state_en, district_en);
create index if not exists temple_kb_places_parent on public.temple_kb_places (parent_id);
-- One physical place is stored once: the same English name in the same state cannot be added twice.
create unique index if not exists temple_kb_places_one_place on public.temple_kb_places (lower(name_en), coalesce(lower(state_en), ''));

create table if not exists public.temple_kb_groups (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  kind text not null check (kind in ('traditional', 'curated', 'geography')),
  name_te text not null check (char_length(name_te) between 2 and 160),
  name_en text not null check (char_length(name_en) between 2 and 160),
  about_te text check (about_te is null or char_length(about_te) <= 800),
  about_en text check (about_en is null or char_length(about_en) <= 800),
  variant_note text check (variant_note is null or char_length(variant_note) <= 600),
  expected_count int check (expected_count is null or expected_count between 1 and 2000),
  river_topic text,
  source_note text check (source_note is null or char_length(source_note) <= 600),
  verification text not null default 'unverified' check (verification in ('unverified', 'verified')),
  visibility text not null default 'hidden' check (visibility in ('hidden', 'public')),
  verified_by text,
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  check (visibility = 'hidden' or verification = 'verified'),
  check (verification = 'unverified' or (verified_by is not null and verified_at is not null and source_note is not null))
);

create table if not exists public.temple_kb_members (
  group_id text not null references public.temple_kb_groups(id) on delete cascade,
  place_id text not null references public.temple_kb_places(id) on delete cascade,
  seq int not null check (seq between 1 and 2000),
  note text check (note is null or char_length(note) <= 300),
  primary key (group_id, place_id),
  unique (group_id, seq)
);
create index if not exists temple_kb_members_place on public.temple_kb_members (place_id);

create table if not exists public.temple_kb_topics (
  id text primary key check (id ~ '^[A-Za-z0-9][A-Za-z0-9-]{1,59}$'),  -- staged PR #748 ids keep their case (e.g. vastu-dir-N)
  kind text not null check (kind in ('festival', 'vrata', 'deeksha', 'pooja', 'philosophy', 'river', 'knowledge')),
  name_te text not null check (char_length(name_te) between 2 and 160),
  name_en text not null check (char_length(name_en) between 2 and 160),
  summary_te text check (summary_te is null or char_length(summary_te) <= 2000),
  summary_en text check (summary_en is null or char_length(summary_en) <= 2000),
  source_note text check (source_note is null or char_length(source_note) <= 600),
  provenance jsonb not null default '{}'::jsonb check (pg_column_size(provenance) < 8000),
  verification text not null default 'unverified' check (verification in ('unverified', 'verified')),
  visibility text not null default 'hidden' check (visibility in ('hidden', 'public')),
  verified_by text,
  verified_at timestamptz,
  updated_at timestamptz not null default now(),
  check (visibility = 'hidden' or verification = 'verified'),
  check (verification = 'unverified' or (verified_by is not null and verified_at is not null and source_note is not null))
);
alter table public.temple_kb_groups drop constraint if exists temple_kb_groups_river_fk;
alter table public.temple_kb_groups add constraint temple_kb_groups_river_fk foreign key (river_topic) references public.temple_kb_topics(id) on delete set null;

create table if not exists public.temple_kb_place_topics (
  place_id text not null references public.temple_kb_places(id) on delete cascade,
  topic_id text not null references public.temple_kb_topics(id) on delete cascade,
  note text check (note is null or char_length(note) <= 300),
  primary key (place_id, topic_id)
);
create index if not exists temple_kb_place_topics_topic on public.temple_kb_place_topics (topic_id);

create table if not exists public.temple_experiences (
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  temple_id uuid references public.temple_temples(id) on delete set null,
  place_id text references public.temple_kb_places(id) on delete set null,
  temple_name text not null check (char_length(temple_name) between 2 and 80),
  deity text check (deity is null or char_length(deity) between 2 and 60),
  kind text not null default 'experience' check (kind in ('experience', 'prayer', 'visit', 'festival', 'seva')),
  body text not null check (char_length(body) between 10 and 1500),
  visited_on date,
  status text not null default 'shown' check (status in ('shown', 'hidden')),
  reports int not null default 0 check (reports >= 0),
  created_at timestamptz not null default now()
);
create index if not exists temple_experiences_recent on public.temple_experiences (created_at desc) where status = 'shown';
create index if not exists temple_experiences_by on public.temple_experiences (phone_e164, created_at desc);
create index if not exists temple_experiences_temple on public.temple_experiences (temple_id) where temple_id is not null;
create index if not exists temple_experiences_place on public.temple_experiences (place_id) where place_id is not null;

create table if not exists public.temple_experience_reports (
  experience_id uuid not null references public.temple_experiences(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  at timestamptz not null default now(),
  primary key (experience_id, phone_e164)
);

do $$
declare t text;
begin
  foreach t in array array['temple_kb_places', 'temple_kb_groups', 'temple_kb_members', 'temple_kb_topics', 'temple_kb_place_topics',
                           'temple_experiences', 'temple_experience_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Counts for reports and the screen's "under review" line. Numbers only, no names.
create or replace function public.temple_kb_counts() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'places', (select count(*) from public.temple_kb_places),
    'places_public', (select count(*) from public.temple_kb_places where visibility = 'public'),
    'places_verified', (select count(*) from public.temple_kb_places where verification = 'verified'),
    'groups', (select count(*) from public.temple_kb_groups),
    'groups_public', (select count(*) from public.temple_kb_groups where visibility = 'public'),
    'memberships', (select count(*) from public.temple_kb_members),
    'topics', (select count(*) from public.temple_kb_topics),
    'topics_public', (select count(*) from public.temple_kb_topics where visibility = 'public'),
    'place_topics', (select count(*) from public.temple_kb_place_topics),
    'experiences', (select count(*) from public.temple_experiences where status = 'shown'));
$$;

-- Shared row shapes (internal).
create or replace function public.temple_kb_place_json(p public.temple_kb_places) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object('id', p.id, 'name_te', p.name_te, 'name_en', p.name_en, 'deity_te', p.deity_te, 'deity_en', p.deity_en,
    'state_te', p.state_te, 'state_en', p.state_en, 'district_en', p.district_en, 'place_en', p.place_en,
    'entity_type', p.entity_type, 'parent_id', p.parent_id, 'summary_te', p.summary_te, 'summary_en', p.summary_en,
    'lat', p.lat, 'lng', p.lng, 'official_url', p.official_url, 'source_note', p.source_note, 'doubt', p.doubt,
    'verification', p.verification, 'visibility', p.visibility);
$$;
revoke all on function public.temple_kb_place_json(public.temple_kb_places) from public, anon, authenticated;

-- One reader for both sides. p_all = true only when called from temple_kb_edit (a checked central editor).
create or replace function public.temple_kb_query(p_op text, p_args jsonb, p_all boolean) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  w text[];
  g public.temple_kb_groups;
  p public.temple_kb_places;
begin
  if p_op = 'groups' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', g2.id, 'kind', g2.kind, 'name_te', g2.name_te, 'name_en', g2.name_en,
        'variant_note', g2.variant_note, 'expected_count', g2.expected_count, 'verification', g2.verification, 'visibility', g2.visibility,
        'members', (select count(*) from public.temple_kb_members m join public.temple_kb_places pl on pl.id = m.place_id
                     where m.group_id = g2.id and (p_all or pl.visibility = 'public')))
        order by case g2.kind when 'traditional' then 1 when 'geography' then 2 else 3 end, g2.name_en)
      from public.temple_kb_groups g2 where p_all or g2.visibility = 'public'), '[]'::jsonb);
  elsif p_op = 'group' then
    select * into g from public.temple_kb_groups where id = a->>'id' and (p_all or visibility = 'public');
    if g.id is null then raise exception 'not_found'; end if;
    return jsonb_build_object('id', g.id, 'kind', g.kind, 'name_te', g.name_te, 'name_en', g.name_en, 'about_te', g.about_te,
      'about_en', g.about_en, 'variant_note', g.variant_note, 'expected_count', g.expected_count, 'source_note', g.source_note,
      'verification', g.verification, 'visibility', g.visibility,
      'places', coalesce((select jsonb_agg(public.temple_kb_place_json(pl) || jsonb_build_object('seq', m.seq, 'member_note', m.note) order by m.seq)
        from public.temple_kb_members m join public.temple_kb_places pl on pl.id = m.place_id
        where m.group_id = g.id and (p_all or pl.visibility = 'public')), '[]'::jsonb));
  elsif p_op = 'place' then
    select * into p from public.temple_kb_places where id = a->>'id' and (p_all or visibility = 'public');
    if p.id is null then raise exception 'not_found'; end if;
    return public.temple_kb_place_json(p) || jsonb_build_object(
      'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g2.id, 'name_te', g2.name_te, 'name_en', g2.name_en) order by g2.name_en)
        from public.temple_kb_members m join public.temple_kb_groups g2 on g2.id = m.group_id
        where m.place_id = p.id and (p_all or g2.visibility = 'public')), '[]'::jsonb),
      'topics', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'name_te', t.name_te, 'name_en', t.name_en) order by t.kind, t.name_en)
        from public.temple_kb_place_topics pt join public.temple_kb_topics t on t.id = pt.topic_id
        where pt.place_id = p.id and (p_all or t.visibility = 'public')), '[]'::jsonb),
      'shrines', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name_te', c.name_te, 'name_en', c.name_en) order by c.name_en)
        from public.temple_kb_places c where c.parent_id = p.id and (p_all or c.visibility = 'public')), '[]'::jsonb));
  elsif p_op = 'search' then
    w := array(select x from unnest(regexp_split_to_array(lower(btrim(coalesce(a->>'q', ''))), '\s+')) x where char_length(x) >= 2 limit 6);
    if coalesce(array_length(w, 1), 0) = 0 then return '[]'::jsonb; end if;
    return coalesce((select jsonb_agg(r) from (
      select public.temple_kb_place_json(pl) r from public.temple_kb_places pl
      where (p_all or pl.visibility = 'public')
        and (select bool_and(lower(concat_ws(' ', pl.name_te, pl.name_en, array_to_string(pl.aliases, ' '), pl.deity_te, pl.deity_en,
              pl.state_te, pl.state_en, pl.district_en, pl.place_en)) like '%' || x || '%') from unnest(w) x)
      order by pl.state_en nulls last, pl.name_en limit 40) q), '[]'::jsonb);
  elsif p_op = 'topics' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'name_te', t.name_te, 'name_en', t.name_en,
        'summary_te', t.summary_te, 'summary_en', t.summary_en, 'verification', t.verification, 'visibility', t.visibility,
        'places', (select count(*) from public.temple_kb_place_topics pt join public.temple_kb_places pl on pl.id = pt.place_id
                    where pt.topic_id = t.id and (p_all or pl.visibility = 'public')))
        order by t.kind, t.name_en)
      from public.temple_kb_topics t where (p_all or t.visibility = 'public') and (a->>'kind' is null or t.kind = a->>'kind')), '[]'::jsonb);
  elsif p_op = 'counts' then
    return public.temple_kb_counts();
  end if;
  raise exception 'bad_op';
end $$;
revoke all on function public.temple_kb_query(text, jsonb, boolean) from public, anon, authenticated;

-- Public (no sign-in): published rows only. ops: counts, groups, group {id}, place {id}, search {q}, topics {kind?}.
create or replace function public.temple_kb_read(p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  select public.temple_kb_query(p_op, p_args, false);
$$;

-- Central editors (device key + temple_space_editors): read everything (drafts included), verify with a source and
-- publish, or hide again. ops: me, counts, groups, group, place, search, topics, verify {what, id, source, publish}, hide {what, id}.
create or replace function public.temple_kb_edit(p_token text, p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v text := public.temple_phone(p_token);
  a jsonb := coalesce(p_args, '{}'::jsonb);
  what text := a->>'what';
  i text := a->>'id';
  src text := btrim(coalesce(a->>'source', ''));
  pub boolean := coalesce((a->>'publish')::boolean, false);
  n int;
begin
  if not exists (select 1 from public.temple_space_editors e where e.phone_e164 = v) then raise exception 'not_editor'; end if;
  if p_op = 'me' then return jsonb_build_object('editor', true); end if;
  if p_op in ('counts', 'groups', 'group', 'place', 'search', 'topics') then return public.temple_kb_query(p_op, a, true); end if;
  if what not in ('place', 'group', 'topic') then raise exception 'bad_what'; end if;
  if p_op = 'verify' then
    -- A source is required: an official https page, or a named printed book (at least 12 characters).
    if char_length(src) < 12 or char_length(src) > 600 then raise exception 'source_needed'; end if;
    if what = 'place' then
      update public.temple_kb_places set verification = 'verified', verified_by = v, verified_at = now(), source_note = src,
        visibility = case when pub then 'public' else visibility end, updated_at = now() where id = i;
    elsif what = 'group' then
      update public.temple_kb_groups set verification = 'verified', verified_by = v, verified_at = now(), source_note = src,
        visibility = case when pub then 'public' else visibility end, updated_at = now() where id = i;
    else
      update public.temple_kb_topics set verification = 'verified', verified_by = v, verified_at = now(), source_note = src,
        visibility = case when pub then 'public' else visibility end, updated_at = now() where id = i;
    end if;
  elsif p_op = 'hide' then
    if what = 'place' then update public.temple_kb_places set visibility = 'hidden', updated_at = now() where id = i;
    elsif what = 'group' then update public.temple_kb_groups set visibility = 'hidden', updated_at = now() where id = i;
    else update public.temple_kb_topics set visibility = 'hidden', updated_at = now() where id = i; end if;
  else
    raise exception 'bad_op';
  end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true);
end $$;

-- మా గుడి – మా దైవం – మా అనుభవాలు: public feed (no sign-in). Names only, never phone numbers.
-- args: temple_id?, place_id?, q? (words in temple name, deity or text), before? (timestamp for paging).
create or replace function public.temple_exp_feed(p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a jsonb := coalesce(p_args, '{}'::jsonb);
  w text[] := array(select x from unnest(regexp_split_to_array(lower(btrim(coalesce(a->>'q', ''))), '\s+')) x where char_length(x) >= 2 limit 5);
  tid uuid := nullif(a->>'temple_id', '')::uuid;
  pid text := nullif(a->>'place_id', '');
  bef timestamptz := coalesce(nullif(a->>'before', '')::timestamptz, now() + interval '1 minute');
begin
  return coalesce((select jsonb_agg(r) from (
    select jsonb_build_object('id', e.id, 'temple_name', e.temple_name, 'deity', e.deity, 'kind', e.kind, 'body', e.body,
      'visited_on', e.visited_on, 'temple_id', e.temple_id, 'place_id', e.place_id, 'created_at', e.created_at,
      'by', coalesce(nullif(btrim(u.display_name), ''), 'భక్తులు')) r
    from public.temple_experiences e join public.temple_bot_users u on u.phone_e164 = e.phone_e164
    where e.status = 'shown' and e.created_at < bef
      and (tid is null or e.temple_id = tid) and (pid is null or e.place_id = pid)
      and (coalesce(array_length(w, 1), 0) = 0
           or (select bool_and(lower(concat_ws(' ', e.temple_name, e.deity, e.body)) like '%' || x || '%') from unnest(w) x))
    order by e.created_at desc limit 30) q), '[]'::jsonb);
end $$;

-- Signed-in devotee (device key). ops: add {temple_name, deity?, kind?, body, visited_on?, temple_id?, place_id?},
-- mine, delete {id} (own), report {id} (not own; 3 different devotees hide it), editor: hide {id} / show {id}.
create or replace function public.temple_exp_do(p_token text, p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v text := public.temple_phone(p_token);
  a jsonb := coalesce(p_args, '{}'::jsonb);
  nm text := btrim(coalesce(a->>'temple_name', ''));
  dt text := nullif(btrim(coalesce(a->>'deity', '')), '');
  bd text := btrim(coalesce(a->>'body', ''));
  kd text := coalesce(nullif(a->>'kind', ''), 'experience');
  vo date := nullif(a->>'visited_on', '')::date;
  tid uuid := nullif(a->>'temple_id', '')::uuid;
  pid text := nullif(a->>'place_id', '');
  eid uuid := nullif(a->>'id', '')::uuid;
  e public.temple_experiences;
  n int;
begin
  if p_op = 'add' then
    if char_length(nm) < 2 or char_length(nm) > 80 then raise exception 'temple_name'; end if;
    if dt is not null and (char_length(dt) < 2 or char_length(dt) > 60) then raise exception 'deity'; end if;
    if char_length(bd) < 10 or char_length(bd) > 1500 then raise exception 'body_length'; end if;
    if kd not in ('experience', 'prayer', 'visit', 'festival', 'seva') then raise exception 'kind'; end if;
    if vo is not null and (vo > current_date or vo < current_date - 36500) then raise exception 'visited_on'; end if;
    if public.gr_text_problem(nm || ' ' || coalesce(dt, '') || ' ' || bd) is not null then raise exception 'text_problem'; end if;
    if tid is not null and not exists (select 1 from public.temple_temples t where t.id = tid and not t.hidden) then raise exception 'temple'; end if;
    -- A devotee may link only a published knowledge place.
    if pid is not null and not exists (select 1 from public.temple_kb_places p where p.id = pid and p.visibility = 'public') then raise exception 'place'; end if;
    select count(*) into n from public.temple_experiences where phone_e164 = v and created_at > now() - interval '1 day';
    if n >= 5 then raise exception 'too_many_today'; end if;
    insert into public.temple_experiences (phone_e164, temple_id, place_id, temple_name, deity, kind, body, visited_on)
      values (v, tid, pid, nm, dt, kd, bd, vo) returning * into e;
    return jsonb_build_object('id', e.id, 'status', e.status);
  elsif p_op = 'mine' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'temple_name', x.temple_name, 'deity', x.deity, 'kind', x.kind,
        'body', x.body, 'visited_on', x.visited_on, 'status', x.status, 'created_at', x.created_at) order by x.created_at desc)
      from public.temple_experiences x where x.phone_e164 = v), '[]'::jsonb);
  elsif p_op = 'delete' then
    delete from public.temple_experiences where id = eid and phone_e164 = v;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true);
  elsif p_op = 'report' then
    select * into e from public.temple_experiences where id = eid and status = 'shown';
    if e.id is null then raise exception 'not_found'; end if;
    if e.phone_e164 = v then raise exception 'own_post'; end if;
    insert into public.temple_experience_reports (experience_id, phone_e164) values (eid, v) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      update public.temple_experiences set reports = reports + 1,
        status = case when reports + 1 >= 3 then 'hidden' else status end where id = eid;
    end if;
    return jsonb_build_object('ok', true);
  elsif p_op in ('hide', 'show') then
    if not exists (select 1 from public.temple_space_editors ed where ed.phone_e164 = v) then raise exception 'not_editor'; end if;
    update public.temple_experiences set status = case when p_op = 'hide' then 'hidden' else 'shown' end,
      reports = case when p_op = 'show' then 0 else reports end where id = eid;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    if p_op = 'show' then delete from public.temple_experience_reports where experience_id = eid; end if;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;

revoke all on function public.temple_kb_counts() from public;
revoke all on function public.temple_kb_read(text, jsonb) from public;
revoke all on function public.temple_kb_edit(text, text, jsonb) from public;
revoke all on function public.temple_exp_feed(jsonb) from public;
revoke all on function public.temple_exp_do(text, text, jsonb) from public;
grant execute on function public.temple_kb_counts() to anon, authenticated, service_role;
grant execute on function public.temple_kb_read(text, jsonb) to anon, authenticated, service_role;
grant execute on function public.temple_kb_edit(text, text, jsonb) to anon, authenticated, service_role;
grant execute on function public.temple_exp_feed(jsonb) to anon, authenticated, service_role;
grant execute on function public.temple_exp_do(text, text, jsonb) to anon, authenticated, service_role;
