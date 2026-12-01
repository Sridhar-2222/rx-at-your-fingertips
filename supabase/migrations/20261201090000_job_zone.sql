-- v46 — Job Zone for job seekers in the WhatsApp bot (owner, 30 Nov 2026: "for job seekers … video plays, stickers to
-- choose from, and other punchy things to post" → approved the Job Zone screens → "Yes build it").
-- * bot_assets: the bot's own pictures (6 WhatsApp stickers, 5 interview-tip cards, 1 job-card background), loaded once
--   from the repo (whatsapp/smooth-responder-v36/assets/jobzone/pack.json); the bot uploads each to Meta and keeps the
--   media id for 25 days.
-- * jz_people: a job seeker's card photo and 30-second video intro (Meta media ids re-uploaded to our number) and the
--   5-minute windows to send them.
-- * jz_intros: an employer who scans a job card asks to talk; phone numbers go to both only on the seeker's YES.
-- Service role only: RLS on, no policies, no grants to clients.
create table if not exists public.bot_assets (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  mime text not null check (mime in ('image/webp', 'image/jpeg', 'image/png')),
  content text not null check (char_length(content) <= 400000),
  media_id text check (media_id is null or media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  media_at timestamptz
);
create table if not exists public.jz_people (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  photo_media_id text check (photo_media_id is null or photo_media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  photo_at timestamptz,
  video_media_id text check (video_media_id is null or video_media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  video_at timestamptz,
  wait_kind text check (wait_kind is null or wait_kind in ('photo', 'video')),
  wait_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.jz_intros (
  id uuid primary key default gen_random_uuid(),
  employer text not null check (employer ~ '^[0-9]{6,15}$'),
  seeker text not null check (seeker ~ '^[0-9]{6,15}$' and seeker <> employer),
  status text not null default 'pending' check (status in ('pending', 'yes', 'no')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours'
);
create index if not exists jz_intros_employer_idx on public.jz_intros (employer, created_at desc);
alter table public.bot_assets enable row level security;
alter table public.jz_people enable row level security;
alter table public.jz_intros enable row level security;
revoke all on public.bot_assets, public.jz_people, public.jz_intros from public, anon, authenticated;
