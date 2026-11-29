-- WhatsApp owner menu sessions (v30). Server-only: one row per phone number while its menu is open.
-- Kept apart from wa_pending, which holds one row per number and belongs to other bot steps.
create table if not exists public.wa_biz_sessions (
  wa_number text primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  business_name text not null,
  kind text not null check (kind in ('owner', 'worker')),
  worker_n int check (worker_n is null or worker_n between 1 and 50),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  check ((kind = 'owner' and worker_n is null) or (kind = 'worker' and worker_n is not null))
);
alter table public.wa_biz_sessions enable row level security;
revoke all on public.wa_biz_sessions from anon, authenticated;
