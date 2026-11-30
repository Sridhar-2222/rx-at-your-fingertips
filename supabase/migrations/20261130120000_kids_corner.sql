-- Kids' Corner in WhatsApp (bot v38; owner, 30 Nov 2026: a free WhatsApp play corner for children → safe version agreed:
-- the PARENT's number is the player (WhatsApp is 13+; parent consent first), fixed games written in advance (no AI:
-- the free Gemini tier may not be used for anything likely to be used by under-18s), children's photos and voice notes
-- are answered and never downloaded, kept or forwarded, artists/schools send ONE recorded clip that parents pull with PLAY,
-- no streaks or behaviour tracking — only today's game count for a gentle daily limit → "Yes, build it").
--
-- Additive. Three tables, RLS ON, no policies, no access for anon/authenticated; only the bot (service role) reads/writes.
--   kids_players – one row per parent number: consent time, child's nickname (optional, max 20), the current game step,
--                  today's date and number of games (reset each day). DELETE KIDS removes the row.
--   kids_hosts   – numbers allowed to post a show clip (added by the owner in SQL).
--   kids_clips   – a host's recorded clip (Meta media id re-uploaded by the bot), shown for 3 days.

create table if not exists public.kids_players (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  consent_at timestamptz,
  nickname text check (nickname is null or char_length(nickname) between 1 and 20),
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) < 2000),
  day date,
  plays int not null default 0 check (plays between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kids_hosts (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  name text not null check (char_length(name) between 1 and 40),
  added_at timestamptz not null default now()
);

create table if not exists public.kids_clips (
  id uuid primary key default gen_random_uuid(),
  host_phone text not null references public.kids_hosts(phone) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  kind text not null check (kind in ('audio', 'video')),
  media_id text not null check (media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 days'
);
create index if not exists kids_clips_live_idx on public.kids_clips (expires_at desc);

alter table public.kids_players enable row level security;
alter table public.kids_hosts enable row level security;
alter table public.kids_clips enable row level security;
revoke all on public.kids_players, public.kids_hosts, public.kids_clips from public, anon, authenticated;
grant select, insert, update, delete on public.kids_players, public.kids_hosts, public.kids_clips to service_role;
