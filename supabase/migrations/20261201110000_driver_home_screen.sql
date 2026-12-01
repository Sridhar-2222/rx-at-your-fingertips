-- v51 — the auto driver's full-screen home picture in the WhatsApp bot (owner, 1 Dec 2026: "full page screen for auto driver
-- … home screen for his bot page" → "సరే లైవ్ చేయి"). It is sent at most once a day per driver; this table remembers the day.
-- The picture itself is bot_assets row 'drv_home' (loaded from whatsapp/smooth-responder-v36/assets/driver/pack.json).
-- Service role only: RLS on, no policies, no grants to clients.
create table if not exists public.drv_home_seen (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  seen_on date not null
);
alter table public.drv_home_seen enable row level security;
revoke all on public.drv_home_seen from public, anon, authenticated;
