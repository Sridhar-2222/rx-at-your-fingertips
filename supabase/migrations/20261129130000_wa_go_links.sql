-- Signed-in hand-off links from the WhatsApp bot (owner, 29 Nov 2026: plan B — the bot is the menu, every task
-- opens the ONE main app already signed in as the WhatsApp number; no email code, no password).
--
-- Flow: bot → wa_go_create(number, path) → one-time code (shown once, only its SHA-256 is stored)
--       → https://<app>/go/<code> → app server /api/go → wa_go_claim(code) → magic-link token for that user
--       → the browser signs in and opens the path.
-- The account is the one the number is linked to (wa_links: an app account linked by code, or the WhatsApp
-- account the bot made). The link is single use and lasts 10 minutes. Paths come from a fixed list.
-- Server-only: RLS on, no client grants; both functions are service_role only.

create table if not exists public.wa_go_links (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  wa_number text not null check (wa_number ~ '^[0-9]{8,15}$'),
  path text not null check (path ~ '^/[a-z0-9/_-]{0,60}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  used_at timestamptz
);
create index if not exists wa_go_links_user_idx on public.wa_go_links (user_id, created_at desc);
alter table public.wa_go_links enable row level security;
revoke all on public.wa_go_links from public, anon, authenticated;

-- The screens a hand-off link may open. Keep in step with GO_PATHS in src/lib/wa-go.ts (a test checks).
create or replace function public.wa_go_path_ok(p_path text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(p_path, '') in (
    '/pharmacy', '/purchase-invoice', '/sales-bill', '/business-app', '/gst-books', '/gst-purchase',
    '/stock-book', '/today', '/orders', '/shortages', '/photo-pilot',
    '/my-health', '/my-records', '/my-day', '/medicine-times', '/appointments',
    '/vault', '/vault/saved', '/vault/documents', '/vault/shops', '/p'
  );
$$;

-- Bot: make a link for the account linked to this number. Returns the code, or null when the number has no
-- account yet (the bot makes the WhatsApp account first) or the path is not on the list.
create or replace function public.wa_go_create(p_number text, p_path text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_code text;
begin
  if p_number is null or p_number !~ '^[0-9]{8,15}$' or not public.wa_go_path_ok(p_path) then
    return null;
  end if;
  select l.user_id into v_user from public.wa_links l where l.wa_number = p_number;
  if v_user is null then
    return null;
  end if;
  -- Old links are cleared; at most 5 open links per person (a person taps a few menu items, not more).
  delete from public.wa_go_links where expires_at < now() - interval '1 day';
  if (select count(*) from public.wa_go_links g
      where g.user_id = v_user and g.used_at is null and g.expires_at > now()) >= 5 then
    update public.wa_go_links g set expires_at = now()
      where g.user_id = v_user and g.used_at is null and g.expires_at > now();
  end if;
  v_code := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  insert into public.wa_go_links (code_hash, user_id, wa_number, path)
    values (encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), v_user, p_number, p_path);
  return v_code;
end;
$$;

-- App server: use a link once. Returns the person and the screen, or nothing (unknown, used or expired).
create or replace function public.wa_go_claim(p_code text)
returns table (user_id uuid, path text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9_-]{24}$' then
    return;
  end if;
  return query
    update public.wa_go_links g set used_at = now()
    where g.code_hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
      and g.used_at is null and g.expires_at > now()
    returning g.user_id, g.path;
end;
$$;

revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
revoke all on function public.wa_go_create(text, text) from public, anon, authenticated;
revoke all on function public.wa_go_claim(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;
grant execute on function public.wa_go_create(text, text) to service_role;
grant execute on function public.wa_go_claim(text) to service_role;
