-- Records the three Temple Doorway prototype tables that were created on live (around 30 Nov 2026) OUTSIDE the
-- migration ledger, so a fresh database matches live before 20261130130745_temple_doorway extends them.
-- On live every statement is a no-op (tables already exist). Definitions copied read-only from the live catalog.
-- Client grants are not reproduced: the live prototype had full anon/authenticated grants, which
-- 20261130130745_temple_doorway revokes.
create table if not exists public.temple_bot_users (
  phone_e164 text primary key,
  display_name text,
  role text not null default 'watcher' check (role = any (array['watcher'::text, 'uploader'::text])),
  language text not null default 'en' check (language = any (array['en'::text, 'te'::text])),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  state text,
  state_data jsonb not null default '{}'::jsonb
);
create table if not exists public.temple_events (
  id uuid primary key default gen_random_uuid(),
  owner_phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  title text not null,
  youtube_url text,
  event_type text not null default 'darshan' check (event_type = any (array['darshan'::text, 'friend_visit'::text, 'family_pooja'::text])),
  mode text not null default 'normal' check (mode = any (array['normal'::text, 'calm'::text, 'friend'::text, 'pooja'::text])),
  status text not null default 'draft' check (status = any (array['draft'::text, 'live'::text, 'ended'::text, 'cancelled'::text])),
  is_public boolean not null default false,
  share_token text unique,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.temple_participation (
  id bigint generated always as identity primary key,
  event_id uuid not null references public.temple_events(id) on delete cascade,
  watcher_phone_e164 text,
  action text not null check (action = any (array['watch'::text, 'namaskaram'::text, 'praying_now'::text, 'blessing'::text])),
  created_at timestamptz not null default now()
);
alter table public.temple_bot_users enable row level security;
alter table public.temple_events enable row level security;
alter table public.temple_participation enable row level security;
