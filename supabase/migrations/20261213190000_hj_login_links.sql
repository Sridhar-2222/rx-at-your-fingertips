-- One-tap sign-in from the bot (owner, 13 Dec 2026: "from bot landed to the front page. Again there it is been mentioned to
-- log in … with WhatsApp … leading back to the WhatsApp bot page" → "Yes, build it").
-- A person who taps the Bharose Health Jobs button in WhatsApp is already known by their WhatsApp number, so the bot puts a
-- single-use, 15-minute secret in that button's link. The app exchanges it once for the number and WhatsApp name, exactly
-- like the existing JOBS LOGIN check (hj_claim_login), so the person lands signed in.
-- Additive: one new table, two functions. Only a hash of each secret is stored. Nothing existing is changed.
-- Rollback: supabase/backups/20261213-hj-login-links-rollback.sql.
create table if not exists public.hj_login_links (
  code_hash text primary key,
  wa_number text not null check (wa_number ~ '^[0-9]{10,15}$'),
  contact_name text,
  role text not null check (role in ('seeker', 'employer')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  used_at timestamptz
);
create index if not exists hj_login_links_number_idx on public.hj_login_links (wa_number, created_at);
alter table public.hj_login_links enable row level security;
revoke all on public.hj_login_links from public, anon, authenticated;

-- Server only (the bot, service role): a new 24-character secret for this number; null when the input is wrong or the
-- number asked for more than 20 links in the last hour.
create or replace function public.hj_login_link(p_number text, p_name text, p_role text) returns text
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea; c text := ''; i integer;
begin
  if coalesce(p_number, '') !~ '^[0-9]{10,15}$' or coalesce(p_role, '') not in ('seeker', 'employer') then return null; end if;
  delete from public.hj_login_links where expires_at < now() - interval '1 day';
  if (select count(*) from public.hj_login_links where wa_number = p_number and created_at > now() - interval '1 hour') >= 20 then
    return null;
  end if;
  b := extensions.gen_random_bytes(24);
  for i in 0..23 loop c := c || substr(a, 1 + (get_byte(b, i) % 32), 1); end loop;
  insert into public.hj_login_links (code_hash, wa_number, contact_name, role)
    values (encode(extensions.digest(c, 'sha256'), 'hex'), p_number, left(btrim(coalesce(p_name, '')), 100), p_role);
  return c;
end $$;
revoke all on function public.hj_login_link(text, text, text) from public, anon, authenticated;
grant execute on function public.hj_login_link(text, text, text) to service_role;

-- The app: the secret is the key, and it works once. Same answer shape as hj_claim_login, plus the role.
create or replace function public.hj_claim_link(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text := upper(btrim(coalesce(p_code, ''))); h text; l public.hj_login_links; p record;
begin
  if c !~ '^[A-Z2-9]{24}$' then return jsonb_build_object('ok', false, 'reason', 'bad_code'); end if;
  h := encode(extensions.digest(c, 'sha256'), 'hex');
  update public.hj_login_links set used_at = now()
    where code_hash = h and used_at is null and expires_at > now()
    returning * into l;
  if l.code_hash is null then
    select * into l from public.hj_login_links where code_hash = h;
    return jsonb_build_object('ok', false, 'reason',
      case when l.code_hash is null then 'bad_code' when l.used_at is not null then 'used' else 'expired' end);
  end if;
  select code, profile, status, cardinality(proof_paths) > 0 as has_proof into p
    from public.hj_wa_profiles where wa_number = l.wa_number;
  return jsonb_build_object('ok', true, 'phone', '+' || l.wa_number, 'name', l.contact_name, 'role', l.role,
    'wa_profile', case when p.code is null then null else
      jsonb_build_object('code', p.code, 'profile', p.profile, 'status', p.status, 'has_proof', p.has_proof) end);
end $$;
revoke all on function public.hj_claim_link(text) from public;
grant execute on function public.hj_claim_link(text) to anon, authenticated, service_role;
