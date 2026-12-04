-- Sanatana AI ↔ Google Drive (owner, 4 Dec 2026). ADDITIVE ONLY: one new table, no change to any existing object.
-- Holds the single Google Drive grant for the knowledge library. The refresh token is stored ONLY encrypted
-- (AES-256-GCM by the sanatana-drive Edge Function; the key lives in the function's secrets, not in the database).
-- No client access at all: RLS on with no policy, anon/authenticated revoked, service_role only.
-- NOT APPLIED by this commit. Rollback: drop table if exists public.sanatana_drive_account;
create table if not exists public.sanatana_drive_account (
  id smallint primary key default 1 check (id = 1),                 -- one row: one library Drive
  token_cipher text not null check (token_cipher ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$'),
  scope text not null check (scope = 'https://www.googleapis.com/auth/drive.file'),
  folder_id text check (folder_id ~ '^[A-Za-z0-9_-]{10,120}$'),
  connected_by uuid not null,
  connected_at timestamptz not null default now(),
  needs_reconnect boolean not null default false
);
alter table public.sanatana_drive_account enable row level security;
revoke all on public.sanatana_drive_account from anon, authenticated;
grant select, insert, update, delete on public.sanatana_drive_account to service_role;
