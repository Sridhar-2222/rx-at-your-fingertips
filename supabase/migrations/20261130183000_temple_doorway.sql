-- Temple Doorway for the WhatsApp bot (smooth-responder v43). Additive; the three temple_* tables made for the
-- prototype (all empty) are extended, two tables are added. Everything is server-only: RLS on, no policies, and no
-- grants for anon / authenticated (the prototype tables had full client grants — revoked here).
-- Private service repo: Sridhar-2222/temple-doorway (same file in db/migrations/).

-- People (one row per WhatsApp number that opened Temple Doorway)
alter table public.temple_bot_users
  add column if not exists registered_at timestamptz,
  add column if not exists last_at timestamptz;
alter table public.temple_bot_users drop constraint if exists temple_bot_users_name_len;
alter table public.temple_bot_users add constraint temple_bot_users_name_len
  check (display_name is null or char_length(display_name) between 1 and 30);
alter table public.temple_bot_users drop constraint if exists temple_bot_users_phone_shape;
alter table public.temple_bot_users add constraint temple_bot_users_phone_shape check (phone_e164 ~ '^[0-9]{6,15}$');
alter table public.temple_bot_users drop constraint if exists temple_bot_users_state_small;
alter table public.temple_bot_users add constraint temple_bot_users_state_small check (pg_column_size(state_data) < 4000);

-- Temples (name, town, optional map point). Max 5 per person is checked by the bot.
create table if not exists public.temple_temples (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  town text check (town is null or char_length(town) between 2 and 40),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  added_by text not null references public.temple_bot_users(phone_e164) on delete cascade,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create index if not exists temple_temples_added_by on public.temple_temples (added_by);
create index if not exists temple_temples_recent on public.temple_temples (created_at desc) where not hidden;

-- Events: live darshan, temple video, friend's visit, family pooja
alter table public.temple_events
  add column if not exists code text,
  add column if not exists video_media_id text,
  add column if not exists temple_id uuid references public.temple_temples(id) on delete set null,
  add column if not exists starts_at timestamptz;
create unique index if not exists temple_events_code_key on public.temple_events (code);
alter table public.temple_events drop constraint if exists temple_events_event_type_check;
alter table public.temple_events add constraint temple_events_event_type_check
  check (event_type in ('darshan', 'video', 'friend_visit', 'family_pooja'));
alter table public.temple_events drop constraint if exists temple_events_status_check;
alter table public.temple_events add constraint temple_events_status_check
  check (status in ('draft', 'scheduled', 'live', 'ended', 'cancelled'));
alter table public.temple_events drop constraint if exists temple_events_shape;
alter table public.temple_events add constraint temple_events_shape check (
  char_length(title) between 1 and 80
  and (code is null or code ~ '^TD-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$')
  and (youtube_url is null or youtube_url ~ '^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$')
  and (video_media_id is null or video_media_id ~ '^[0-9A-Za-z_-]{1,100}$')
  and (share_token is null or share_token ~ '^[0-9a-f]{32,64}$')
);
create index if not exists temple_events_owner on public.temple_events (owner_phone_e164, created_at desc);
create index if not exists temple_events_live on public.temple_events (status, expires_at) where is_public;

-- Who joined an event with its code (they get the "live now" message)
create table if not exists public.temple_invites (
  event_id uuid not null references public.temple_events(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (event_id, phone_e164)
);
create index if not exists temple_invites_phone on public.temple_invites (phone_e164, joined_at desc);

-- Watching, praying now, blessings (with their words), reports
alter table public.temple_participation add column if not exists note text;
alter table public.temple_participation drop constraint if exists temple_participation_note_len;
alter table public.temple_participation add constraint temple_participation_note_len
  check (note is null or char_length(note) between 1 and 300);
alter table public.temple_participation drop constraint if exists temple_participation_action_check;
alter table public.temple_participation add constraint temple_participation_action_check
  check (action in ('watch', 'namaskaram', 'praying_now', 'blessing', 'report'));
alter table public.temple_participation drop constraint if exists temple_participation_watcher_fkey;
alter table public.temple_participation add constraint temple_participation_watcher_fkey
  foreign key (watcher_phone_e164) references public.temple_bot_users(phone_e164) on delete cascade;
create index if not exists temple_participation_event on public.temple_participation (event_id, action);
create index if not exists temple_participation_who on public.temple_participation (watcher_phone_e164, action, created_at desc);

-- Server only
alter table public.temple_bot_users enable row level security;
alter table public.temple_events enable row level security;
alter table public.temple_participation enable row level security;
alter table public.temple_temples enable row level security;
alter table public.temple_invites enable row level security;
revoke all on public.temple_bot_users, public.temple_events, public.temple_participation, public.temple_temples, public.temple_invites from anon, authenticated;
grant all on public.temple_bot_users, public.temple_events, public.temple_participation, public.temple_temples, public.temple_invites to service_role;
