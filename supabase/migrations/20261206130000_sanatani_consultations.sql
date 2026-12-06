-- Sanatani AI · Consultations (సంప్రదింపులు), Phase 2 (owner, 6 Dec 2026). Additive; NOT APPLIED until the owner says so.
-- An independent section: any signed-in Temple Doorway person (same device key as /temple/space) may become a consultant
-- and manage, on their own, their profile, services with charges, appointments, videos and live sessions (YouTube links),
-- a circle of followers, promotion (share page /temple/c/<word>) and an AI assistant that answers ONLY from their own words.
-- Approved categories (13) are fixed below. Vedas, Sanskrit and Agama Shastra are NOT consultation topics: service names,
-- details and the consultant's title that name them are refused (sc_topic_ok). Elsewhere on the platform they are untouched.
-- Money: charges are only SHOWN; the devotee pays the consultant directly. No payment, card or wallet in the app.
-- Phones: never shown publicly. A booking swaps phone numbers only after the consultant confirms it.
-- Safety: no links or phone numbers in free text (temple_text_ok), videos only as YouTube watch links (temple_yt_id),
-- three reports pause a consultant page until a central editor (temple_space_editors) looks; editors hide/show.
-- Every table is closed to clients; everything goes through the sc_* functions below.
-- Rollback: drop function if exists public.sc_do(text, text, jsonb), public.sc_public(text), public.sc_browse(text, text, int),
--   public.sc_ai_context(text, text), public.sc_editor(text, text, jsonb), public.sc_topic_ok(text), public.sc_cats();
--   drop table if exists public.sc_ai_log, public.sc_reports, public.sc_follows, public.sc_bookings, public.sc_posts,
--   public.sc_services, public.sc_consultants;

create or replace function public.sc_cats() returns text[] language sql immutable set search_path = public as $$
  select array['vastu','jyotisha','khagola','muhurta','panchanga','kratuvu','puja','yoga','yatra','dharma','jeevana','sangeetha','other']
$$;

-- Vedas, Sanskrit, Agama Shastra are outside consultations. "వేదిక" (stage/platform) stays allowed.
create or replace function public.sc_topic_ok(p text) returns boolean language sql immutable set search_path = public as $$
  select p is null or not (p ~* 'వేద(?!ి)|సంస్కృత|ఆగమ|\mvedas?\M|\mvedic\M|sanskrit|samskrit|\magamas?\M|agama\s*shastra')
$$;

revoke all on function public.sc_cats() from public, anon, authenticated;
revoke all on function public.sc_topic_ok(text) from public, anon, authenticated;

create table if not exists public.sc_consultants (
  phone_e164 text primary key references public.temple_bot_users(phone_e164) on delete cascade,
  word text not null unique check (word ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  name text not null check (char_length(name) between 2 and 60),
  title text check (char_length(title) <= 80),
  about text check (char_length(about) <= 1000),
  town text check (char_length(town) <= 60),
  languages text[] not null default '{}' check (cardinality(languages) <= 6),
  categories text[] not null check (cardinality(categories) between 1 and 6 and categories <@ public.sc_cats()),
  experience_years int check (experience_years between 0 and 80),
  photo text check (photo is null or (photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and char_length(photo) <= 250000)),
  hours text check (char_length(hours) <= 200),
  ai_on boolean not null default false,
  ai_notes text check (char_length(ai_notes) <= 2000),
  pinned_post uuid,
  status text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  hidden boolean not null default false,
  hidden_reason text check (char_length(hidden_reason) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sc_consultants_live on public.sc_consultants (status, hidden, updated_at desc);

create table if not exists public.sc_services (
  id uuid primary key default gen_random_uuid(),
  consultant text not null references public.sc_consultants(phone_e164) on delete cascade,
  category text not null check (category = any (public.sc_cats())),
  title text not null check (char_length(title) between 3 and 80),
  details text check (char_length(details) <= 500),
  modes text[] not null default '{}' check (modes <@ array['in_person','phone','video','home'] and cardinality(modes) between 1 and 4),
  minutes int check (minutes between 5 and 480),
  fee_paise int check (fee_paise between 0 and 10000000), -- null = "ask", 0 = free
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists sc_services_consultant on public.sc_services (consultant, active);

create table if not exists public.sc_posts (
  id uuid primary key default gen_random_uuid(),
  consultant text not null references public.sc_consultants(phone_e164) on delete cascade,
  kind text not null check (kind in ('video', 'live', 'notice')),
  audience text not null default 'all' check (audience in ('all', 'circle')),
  title text not null check (char_length(title) between 3 and 120),
  body text check (char_length(body) <= 500),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  starts_at timestamptz,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check ((kind = 'notice') or youtube_id is not null),
  check (kind <> 'live' or starts_at is not null)
);
create index if not exists sc_posts_consultant on public.sc_posts (consultant, created_at desc);

create table if not exists public.sc_bookings (
  id uuid primary key default gen_random_uuid(),
  consultant text not null references public.sc_consultants(phone_e164) on delete cascade,
  devotee text not null references public.temple_bot_users(phone_e164) on delete cascade,
  service uuid references public.sc_services(id) on delete set null,
  service_title text not null,
  fee_paise int,
  mode text not null check (mode in ('in_person','phone','video','home')),
  wanted_at timestamptz not null,
  confirmed_at timestamptz,
  note text check (char_length(note) <= 300),
  reply text check (char_length(reply) <= 300),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'declined', 'cancelled', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (consultant <> devotee)
);
create index if not exists sc_bookings_consultant on public.sc_bookings (consultant, status, wanted_at);
create index if not exists sc_bookings_devotee on public.sc_bookings (devotee, created_at desc);

create table if not exists public.sc_follows (
  consultant text not null references public.sc_consultants(phone_e164) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (consultant, phone_e164)
);

create table if not exists public.sc_reports (
  consultant text not null references public.sc_consultants(phone_e164) on delete cascade,
  by_phone text not null references public.temple_bot_users(phone_e164) on delete cascade,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (consultant, by_phone)
);

create table if not exists public.sc_ai_log (
  id bigint generated always as identity primary key,
  consultant text not null,
  phone_e164 text not null,
  at timestamptz not null default now()
);
create index if not exists sc_ai_log_phone on public.sc_ai_log (phone_e164, at desc);
create index if not exists sc_ai_log_consultant on public.sc_ai_log (consultant, at desc);

alter table public.sc_consultants enable row level security;
alter table public.sc_services enable row level security;
alter table public.sc_posts enable row level security;
alter table public.sc_bookings enable row level security;
alter table public.sc_follows enable row level security;
alter table public.sc_reports enable row level security;
alter table public.sc_ai_log enable row level security;
revoke all on public.sc_consultants, public.sc_services, public.sc_posts, public.sc_bookings, public.sc_follows, public.sc_reports, public.sc_ai_log from anon, authenticated;
grant all on public.sc_consultants, public.sc_services, public.sc_posts, public.sc_bookings, public.sc_follows, public.sc_reports, public.sc_ai_log to service_role;

-- A consultant is visible to the public only when published, not hidden by an editor, and under three reports.
create or replace function public.sc_visible(c public.sc_consultants) returns boolean language sql stable security definer set search_path = public as $$
  select c.status = 'published' and not c.hidden and (select count(*) from public.sc_reports r where r.consultant = c.phone_e164) < 3
$$;
revoke all on function public.sc_visible(public.sc_consultants) from public, anon, authenticated;

create or replace function public.sc_service_json(s public.sc_services) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', s.id, 'category', s.category, 'title', s.title, 'details', s.details, 'modes', to_jsonb(s.modes),
    'minutes', s.minutes, 'fee_paise', s.fee_paise, 'active', s.active)
$$;
create or replace function public.sc_post_json(p public.sc_posts) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', p.id, 'kind', p.kind, 'audience', p.audience, 'title', p.title, 'body', p.body,
    'youtube_id', p.youtube_id, 'starts_at', p.starts_at, 'created_at', p.created_at, 'hidden', p.hidden)
$$;
revoke all on function public.sc_service_json(public.sc_services) from public, anon, authenticated;
revoke all on function public.sc_post_json(public.sc_posts) from public, anon, authenticated;
create or replace function public.sc_card_json(c public.sc_consultants) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('word', c.word, 'name', c.name, 'title', c.title, 'town', c.town, 'languages', to_jsonb(c.languages),
    'categories', to_jsonb(c.categories), 'experience_years', c.experience_years, 'has_photo', c.photo is not null,
    'services', (select count(*) from public.sc_services s where s.consultant = c.phone_e164 and s.active),
    'followers', (select count(*) from public.sc_follows f where f.consultant = c.phone_e164),
    'live_now', exists (select 1 from public.sc_posts p where p.consultant = c.phone_e164 and p.kind = 'live' and not p.hidden
      and p.audience = 'all' and p.starts_at between now() - interval '3 hours' and now() + interval '15 minutes'))
$$;
revoke all on function public.sc_card_json(public.sc_consultants) from public, anon, authenticated;

-- Public: the shareable page. Never returns a phone number.
create or replace function public.sc_public(p_word text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c public.sc_consultants;
begin
  select * into c from public.sc_consultants where word = lower(btrim(coalesce(p_word, '')));
  if c.phone_e164 is null or not public.sc_visible(c) then return null; end if;
  return public.sc_card_json(c) || jsonb_build_object(
    'about', c.about, 'hours', c.hours, 'photo', c.photo, 'ai_on', c.ai_on,
    'service_list', coalesce((select jsonb_agg(public.sc_service_json(s) order by s.created_at) from public.sc_services s where s.consultant = c.phone_e164 and s.active), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(public.sc_post_json(p) order by (p.id = c.pinned_post) desc, coalesce(p.starts_at, p.created_at) desc)
      from (select * from public.sc_posts p where p.consultant = c.phone_e164 and not p.hidden and p.audience = 'all'
            order by coalesce(p.starts_at, p.created_at) desc limit 30) p), '[]'::jsonb),
    'pinned', c.pinned_post);
end $$;
revoke all on function public.sc_public(text) from public;
grant execute on function public.sc_public(text) to anon, authenticated, service_role;

-- Public: find consultants by category and/or words.
create or replace function public.sc_browse(p_category text default null, p_words text default null, p_limit int default 40)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare w text[];
begin
  w := array(select x from unnest(regexp_split_to_array(lower(btrim(coalesce(p_words, ''))), '\s+')) x where char_length(x) >= 2 limit 5);
  return coalesce((select jsonb_agg(public.sc_card_json(c) order by c.updated_at desc) from (
    select c.* from public.sc_consultants c
    where public.sc_visible(c)
      and (p_category is null or p_category = '' or p_category = any (c.categories))
      and (coalesce(array_length(w, 1), 0) = 0 or (select bool_and(lower(concat_ws(' ', c.name, c.title, c.town, c.about, array_to_string(c.languages, ' '),
            (select string_agg(s.title, ' ') from public.sc_services s where s.consultant = c.phone_e164 and s.active))) like '%' || x || '%') from unnest(w) x))
    order by c.updated_at desc
    limit least(greatest(coalesce(p_limit, 40), 1), 100)) c), '[]'::jsonb);
end $$;
revoke all on function public.sc_browse(text, text, int) from public;
grant execute on function public.sc_browse(text, text, int) to anon, authenticated, service_role;

-- Every signed-in action. p_token = the Temple Doorway device key.
create or replace function public.sc_do(p_token text, p_op text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb);
  me public.sc_consultants; c public.sc_consultants; s public.sc_services; b public.sc_bookings;
  n int; pid uuid; yt text; t text; wd text; cats text[]; langs text[]; v_modes text[]; v_at timestamptz;
begin
  if v is null or not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  select * into me from public.sc_consultants where phone_e164 = v;

  -- ---------- everyone ----------
  if p_op = 'me' then
    return jsonb_build_object(
      'consultant', case when me.phone_e164 is null then null else public.sc_card_json(me) || jsonb_build_object(
        'about', me.about, 'hours', me.hours, 'photo', me.photo, 'status', me.status, 'hidden', me.hidden, 'hidden_reason', me.hidden_reason,
        'ai_on', me.ai_on, 'ai_notes', me.ai_notes, 'pinned', me.pinned_post,
        'reports', (select count(*) from public.sc_reports r where r.consultant = me.phone_e164),
        'visible', public.sc_visible(me),
        'service_list', coalesce((select jsonb_agg(public.sc_service_json(x) order by x.created_at) from public.sc_services x where x.consultant = v), '[]'::jsonb),
        'posts', coalesce((select jsonb_agg(public.sc_post_json(p) order by p.created_at desc) from (select * from public.sc_posts p where p.consultant = v order by p.created_at desc limit 50) p), '[]'::jsonb)) end,
      'name', (select display_name from public.temple_bot_users where phone_e164 = v),
      'bookings', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'word', k.word, 'consultant_name', k.name, 'service_title', x.service_title,
          'fee_paise', x.fee_paise, 'mode', x.mode, 'wanted_at', x.wanted_at, 'confirmed_at', x.confirmed_at, 'note', x.note, 'reply', x.reply, 'status', x.status,
          'phone', case when x.status in ('confirmed', 'done') then k.phone_e164 end) order by x.created_at desc)
        from (select * from public.sc_bookings where devotee = v order by created_at desc limit 40) x join public.sc_consultants k on k.phone_e164 = x.consultant), '[]'::jsonb),
      'following', coalesce((select jsonb_agg(public.sc_card_json(k) order by f.created_at desc) from public.sc_follows f join public.sc_consultants k on k.phone_e164 = f.consultant
        where f.phone_e164 = v and public.sc_visible(k)), '[]'::jsonb));
  end if;

  if p_op in ('follow', 'unfollow', 'book', 'report') then
    select * into c from public.sc_consultants where word = lower(btrim(coalesce(a->>'word', '')));
    if c.phone_e164 is null or not public.sc_visible(c) then raise exception 'not_found'; end if;
  end if;

  if p_op = 'follow' then
    if c.phone_e164 = v then raise exception 'not_allowed'; end if;
    if (select count(*) from public.sc_follows where phone_e164 = v) >= 200 then raise exception 'too_many'; end if;
    insert into public.sc_follows(consultant, phone_e164) values (c.phone_e164, v) on conflict do nothing;
    return jsonb_build_object('following', true);
  end if;
  if p_op = 'unfollow' then
    delete from public.sc_follows where consultant = c.phone_e164 and phone_e164 = v;
    return jsonb_build_object('following', false);
  end if;

  if p_op = 'circle_feed' then
    -- posts (including circle-only ones) from consultants this person follows
    return coalesce((select jsonb_agg(public.sc_post_json(p) || jsonb_build_object('word', k.word, 'consultant_name', k.name) order by coalesce(p.starts_at, p.created_at) desc)
      from (select p.* from public.sc_posts p join public.sc_follows f on f.consultant = p.consultant and f.phone_e164 = v
            where not p.hidden order by coalesce(p.starts_at, p.created_at) desc limit 40) p
      join public.sc_consultants k on k.phone_e164 = p.consultant where public.sc_visible(k)), '[]'::jsonb);
  end if;

  if p_op = 'book' then
    if c.phone_e164 = v then raise exception 'not_allowed'; end if;
    select * into s from public.sc_services where id = (a->>'service')::uuid and consultant = c.phone_e164 and active;
    if s.id is null then raise exception 'not_found'; end if;
    t := coalesce(a->>'mode', '');
    if not (t = any (s.modes)) then raise exception 'bad_choice'; end if;
    begin v_at := (a->>'wanted_at')::timestamptz; exception when others then raise exception 'bad_time'; end;
    if v_at is null or v_at < now() - interval '10 minutes' or v_at > now() + interval '120 days' then raise exception 'bad_time'; end if;
    if char_length(coalesce(a->>'note', '')) > 300 or not public.temple_text_ok(a->>'note') then raise exception 'bad_text'; end if;
    if (select count(*) from public.sc_bookings where devotee = v and consultant = c.phone_e164 and status in ('requested', 'confirmed')) >= 3 then raise exception 'too_many'; end if;
    if (select count(*) from public.sc_bookings where devotee = v and created_at > now() - interval '1 day') >= 10 then raise exception 'too_often'; end if;
    insert into public.sc_bookings(consultant, devotee, service, service_title, fee_paise, mode, wanted_at, note)
      values (c.phone_e164, v, s.id, s.title, s.fee_paise, t, v_at, nullif(btrim(a->>'note'), '')) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;

  if p_op = 'booking_cancel' then
    update public.sc_bookings set status = 'cancelled', updated_at = now()
      where id = (a->>'id')::uuid and devotee = v and status in ('requested', 'confirmed');
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'report' then
    if c.phone_e164 = v then raise exception 'not_allowed'; end if;
    if char_length(coalesce(a->>'reason', '')) > 200 or not public.temple_text_ok(a->>'reason') then raise exception 'bad_text'; end if;
    insert into public.sc_reports(consultant, by_phone, reason) values (c.phone_e164, v, nullif(btrim(a->>'reason'), '')) on conflict do nothing;
    return jsonb_build_object('ok', true);
  end if;

  -- ---------- the consultant's own page ----------
  if p_op = 'profile_save' then
    wd := lower(btrim(coalesce(a->>'word', '')));
    if wd !~ '^[a-z0-9][a-z0-9-]{2,29}$' then raise exception 'bad_word'; end if;
    if exists (select 1 from public.sc_consultants where word = wd and phone_e164 <> v) then raise exception 'word_taken'; end if;
    cats := array(select distinct x from jsonb_array_elements_text(coalesce(a->'categories', '[]'::jsonb)) x);
    if cardinality(cats) not between 1 and 6 or not (cats <@ public.sc_cats()) then raise exception 'bad_choice'; end if;
    langs := array(select distinct left(btrim(x), 20) from jsonb_array_elements_text(coalesce(a->'languages', '[]'::jsonb)) x where btrim(x) <> '' limit 6);
    t := btrim(coalesce(a->>'name', ''));
    if char_length(t) not between 2 and 60 then raise exception 'bad_text'; end if;
    if not (public.temple_text_ok(t) and public.temple_text_ok(a->>'title') and public.temple_text_ok(a->>'about')
            and public.temple_text_ok(a->>'town') and public.temple_text_ok(a->>'hours') and public.temple_text_ok(array_to_string(langs, ' '))) then raise exception 'bad_text'; end if;
    if not public.sc_topic_ok(a->>'title') then raise exception 'excluded_topic'; end if;
    if char_length(coalesce(a->>'title','')) > 80 or char_length(coalesce(a->>'about','')) > 1000 or char_length(coalesce(a->>'town','')) > 60
       or char_length(coalesce(a->>'hours','')) > 200 then raise exception 'bad_text'; end if;
    if a ? 'photo' and a->>'photo' is not null and (a->>'photo' !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or char_length(a->>'photo') > 250000) then raise exception 'bad_image'; end if;
    insert into public.sc_consultants as k (phone_e164, word, name, title, about, town, languages, categories, experience_years, photo, hours)
      values (v, wd, t, nullif(btrim(a->>'title'), ''), nullif(btrim(a->>'about'), ''), nullif(btrim(a->>'town'), ''), langs, cats,
              nullif(a->>'experience_years', '')::int, case when a ? 'photo' then a->>'photo' end, nullif(btrim(a->>'hours'), ''))
      on conflict (phone_e164) do update set word = excluded.word, name = excluded.name, title = excluded.title, about = excluded.about,
        town = excluded.town, languages = excluded.languages, categories = excluded.categories, experience_years = excluded.experience_years,
        photo = case when a ? 'photo' then excluded.photo else k.photo end, hours = excluded.hours, updated_at = now();
    return jsonb_build_object('word', wd);
  end if;

  if me.phone_e164 is null then raise exception 'not_consultant'; end if;

  if p_op = 'set_status' then
    t := a->>'status';
    if t not in ('published', 'paused', 'draft') then raise exception 'bad_choice'; end if;
    if t = 'published' and not exists (select 1 from public.sc_services where consultant = v and active) then raise exception 'no_services'; end if;
    update public.sc_consultants set status = t, updated_at = now() where phone_e164 = v;
    return jsonb_build_object('status', t);
  end if;

  if p_op = 'service_save' then
    t := btrim(coalesce(a->>'title', ''));
    v_modes := array(select distinct x from jsonb_array_elements_text(coalesce(a->'modes', '[]'::jsonb)) x);
    if char_length(t) not between 3 and 80 or char_length(coalesce(a->>'details', '')) > 500
       or not public.temple_text_ok(t) or not public.temple_text_ok(a->>'details') then raise exception 'bad_text'; end if;
    if not public.sc_topic_ok(t) or not public.sc_topic_ok(a->>'details') then raise exception 'excluded_topic'; end if;
    if not (coalesce(a->>'category', '') = any (public.sc_cats())) then raise exception 'bad_choice'; end if;
    if cardinality(v_modes) not between 1 and 4 or not (v_modes <@ array['in_person','phone','video','home']) then raise exception 'bad_choice'; end if;
    if a->>'id' is null and (select count(*) from public.sc_services where consultant = v) >= 30 then raise exception 'too_many'; end if;
    if a->>'id' is null then
      insert into public.sc_services(consultant, category, title, details, modes, minutes, fee_paise)
        values (v, a->>'category', t, nullif(btrim(a->>'details'), ''), v_modes, nullif(a->>'minutes', '')::int, nullif(a->>'fee_paise', '')::int)
        returning id into pid;
    else
      update public.sc_services set category = a->>'category', title = t, details = nullif(btrim(a->>'details'), ''), modes = v_modes,
          minutes = nullif(a->>'minutes', '')::int, fee_paise = nullif(a->>'fee_paise', '')::int, active = coalesce((a->>'active')::boolean, true)
        where id = (a->>'id')::uuid and consultant = v returning id into pid;
      if pid is null then raise exception 'not_found'; end if;
    end if;
    update public.sc_consultants set updated_at = now() where phone_e164 = v;
    return jsonb_build_object('id', pid);
  end if;
  if p_op = 'service_delete' then
    delete from public.sc_services where id = (a->>'id')::uuid and consultant = v;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'post_save' then
    t := btrim(coalesce(a->>'title', ''));
    if char_length(t) not between 3 and 120 or char_length(coalesce(a->>'body', '')) > 500
       or not public.temple_text_ok(t) or not public.temple_text_ok(a->>'body') then raise exception 'bad_text'; end if;
    if coalesce(a->>'kind', '') not in ('video', 'live', 'notice') or coalesce(a->>'audience', 'all') not in ('all', 'circle') then raise exception 'bad_choice'; end if;
    yt := null;
    if a->>'kind' <> 'notice' then
      yt := public.temple_yt_id(coalesce(a->>'youtube', ''));
      if yt is null then raise exception 'bad_link'; end if;
    end if;
    v_at := null;
    if a->>'kind' = 'live' then
      begin v_at := (a->>'starts_at')::timestamptz; exception when others then raise exception 'bad_time'; end;
      if v_at is null or v_at < now() - interval '1 day' or v_at > now() + interval '120 days' then raise exception 'bad_time'; end if;
    end if;
    if (select count(*) from public.sc_posts where consultant = v and created_at > now() - interval '1 day') >= 20 then raise exception 'too_often'; end if;
    insert into public.sc_posts(consultant, kind, audience, title, body, youtube_id, starts_at)
      values (v, a->>'kind', coalesce(a->>'audience', 'all'), t, nullif(btrim(a->>'body'), ''), yt, v_at) returning id into pid;
    update public.sc_consultants set updated_at = now() where phone_e164 = v;
    return jsonb_build_object('id', pid);
  end if;
  if p_op = 'post_delete' then
    delete from public.sc_posts where id = (a->>'id')::uuid and consultant = v;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    update public.sc_consultants set pinned_post = null where phone_e164 = v and pinned_post = (a->>'id')::uuid;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'pin' then
    if a->>'id' is not null and not exists (select 1 from public.sc_posts where id = (a->>'id')::uuid and consultant = v) then raise exception 'not_found'; end if;
    update public.sc_consultants set pinned_post = (a->>'id')::uuid where phone_e164 = v;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'bookings' then
    -- the devotee's number only after the consultant has confirmed
    return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'service_title', x.service_title, 'fee_paise', x.fee_paise, 'mode', x.mode,
        'wanted_at', x.wanted_at, 'confirmed_at', x.confirmed_at, 'note', x.note, 'reply', x.reply, 'status', x.status, 'created_at', x.created_at,
        'name', coalesce(u.display_name, '—'), 'phone', case when x.status in ('confirmed', 'done') then x.devotee end)
        order by (x.status = 'requested') desc, coalesce(x.confirmed_at, x.wanted_at))
      from (select * from public.sc_bookings where consultant = v and (status in ('requested', 'confirmed') or updated_at > now() - interval '60 days')
            order by created_at desc limit 100) x
      left join public.temple_bot_users u on u.phone_e164 = x.devotee), '[]'::jsonb);
  end if;
  if p_op = 'booking_set' then
    t := a->>'status';
    if t not in ('confirmed', 'declined', 'done') then raise exception 'bad_choice'; end if;
    if char_length(coalesce(a->>'reply', '')) > 300 or not public.temple_text_ok(a->>'reply') then raise exception 'bad_text'; end if;
    v_at := null;
    if t = 'confirmed' then
      begin v_at := coalesce(nullif(a->>'at', '')::timestamptz, (select wanted_at from public.sc_bookings where id = (a->>'id')::uuid));
      exception when others then raise exception 'bad_time'; end;
      if v_at is null or v_at < now() - interval '1 day' or v_at > now() + interval '120 days' then raise exception 'bad_time'; end if;
    end if;
    update public.sc_bookings set status = t, confirmed_at = coalesce(v_at, confirmed_at), reply = coalesce(nullif(btrim(a->>'reply'), ''), reply), updated_at = now()
      where id = (a->>'id')::uuid and consultant = v
        and ((t = 'confirmed' and status in ('requested', 'confirmed')) or (t = 'declined' and status = 'requested') or (t = 'done' and status = 'confirmed'));
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'followers' then
    return jsonb_build_object('count', (select count(*) from public.sc_follows where consultant = v),
      'names', coalesce((select jsonb_agg(coalesce(u.display_name, '—') order by f.created_at desc) from (select * from public.sc_follows where consultant = v order by created_at desc limit 200) f
        left join public.temple_bot_users u on u.phone_e164 = f.phone_e164), '[]'::jsonb));
  end if;

  if p_op = 'ai_save' then
    if char_length(coalesce(a->>'notes', '')) > 2000 or not public.temple_text_ok(a->>'notes') then raise exception 'bad_text'; end if;
    update public.sc_consultants set ai_on = coalesce((a->>'on')::boolean, false), ai_notes = nullif(btrim(a->>'notes'), ''), updated_at = now() where phone_e164 = v;
    return jsonb_build_object('ok', true);
  end if;

  raise exception 'bad_op';
end $$;
revoke all on function public.sc_do(text, text, jsonb) from public;
grant execute on function public.sc_do(text, text, jsonb) to anon, authenticated, service_role;

-- For the server route /api/sanatani-assist: checks the asking device key, the consultant's AI switch and the daily limits,
-- logs the question (who + when only, never the words), and returns ONLY the consultant's own public words.
create or replace function public.sc_ai_context(p_token text, p_word text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v text := public.temple_phone(p_token); c public.sc_consultants;
begin
  if v is null or not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  select * into c from public.sc_consultants where word = lower(btrim(coalesce(p_word, '')));
  if c.phone_e164 is null or not public.sc_visible(c) then raise exception 'not_found'; end if;
  if not c.ai_on then raise exception 'ai_off'; end if;
  if (select count(*) from public.sc_ai_log where phone_e164 = v and at > now() - interval '1 day') >= 20
     or (select count(*) from public.sc_ai_log where consultant = c.phone_e164 and at > now() - interval '1 day') >= 300 then raise exception 'too_often'; end if;
  insert into public.sc_ai_log(consultant, phone_e164) values (c.phone_e164, v);
  return jsonb_build_object('name', c.name, 'title', c.title, 'about', c.about, 'town', c.town, 'hours', c.hours,
    'languages', to_jsonb(c.languages), 'categories', to_jsonb(c.categories), 'notes', c.ai_notes,
    'services', coalesce((select jsonb_agg(public.sc_service_json(s) order by s.created_at) from public.sc_services s where s.consultant = c.phone_e164 and s.active), '[]'::jsonb));
end $$;
revoke all on function public.sc_ai_context(text, text) from public;
grant execute on function public.sc_ai_context(text, text) to anon, authenticated, service_role;

-- Central editors: list reported/hidden consultants, hide or show one.
create or replace function public.sc_editor(p_token text, p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); n int;
begin
  if v is null or not exists (select 1 from public.temple_space_editors e where e.phone_e164 = v) then raise exception 'not_editor'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('word', c.word, 'name', c.name, 'status', c.status, 'hidden', c.hidden, 'hidden_reason', c.hidden_reason,
        'reports', (select count(*) from public.sc_reports r where r.consultant = c.phone_e164),
        'reasons', coalesce((select jsonb_agg(r.reason) from public.sc_reports r where r.consultant = c.phone_e164 and r.reason is not null), '[]'::jsonb))
        order by c.updated_at desc)
      from public.sc_consultants c where c.hidden or exists (select 1 from public.sc_reports r where r.consultant = c.phone_e164)), '[]'::jsonb);
  end if;
  if p_op = 'hide' or p_op = 'show' then
    update public.sc_consultants set hidden = (p_op = 'hide'), hidden_reason = case when p_op = 'hide' then left(a->>'reason', 200) end, updated_at = now()
      where word = lower(a->>'word');
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    -- showing again after a review clears the reports so the page is not paused at once
    if p_op = 'show' then delete from public.sc_reports where consultant = (select phone_e164 from public.sc_consultants where word = lower(a->>'word')); end if;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;
revoke all on function public.sc_editor(text, text, jsonb) from public;
grant execute on function public.sc_editor(text, text, jsonb) to anon, authenticated, service_role;
