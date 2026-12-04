-- Driver page (owner, 1 Dec 2026: "the whole screen should turn into driver screen for the driver" → "build drivers page").
-- A registered auto driver taps "స్క్రీన్" in the bot and gets a one-time link; /driver swaps the code for a device key on
-- that phone and then does the same driver jobs as the chat (online, offers, arrived, PIN, done) by calling the SAME
-- auto_wa_driver_*_svc functions, through ONE checked function. Same pattern as the Temple screen (temple_web_*):
-- only hashes are stored, codes are single use, the page never sees anyone's table. Rides only, no fares, no medicine.
-- Additive: two server-only tables and five functions. Nothing existing changes.

create table if not exists public.drv_web_codes (
  code_hash text primary key,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists drv_web_codes_phone on public.drv_web_codes (phone, created_at desc);
create table if not exists public.drv_web_devices (
  token_hash text primary key,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists drv_web_devices_phone on public.drv_web_devices (phone, created_at desc);

alter table public.drv_web_codes enable row level security;
alter table public.drv_web_devices enable row level security;
revoke all on public.drv_web_codes, public.drv_web_devices from anon, authenticated;
grant all on public.drv_web_codes, public.drv_web_devices to service_role;

-- The bot (service role only): a one-time code for an ACTIVE registered driver number, else null.
create or replace function public.drv_web_link_svc(p_number text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare d drivers := public.auto_wa_driver_of(p_number); v_code text;
begin
  if p_number is null or p_number !~ '^[0-9]{6,15}$' or d.id is null then return null; end if;
  delete from public.drv_web_codes where phone = p_number and (used_at is not null or expires_at < now());
  delete from public.drv_web_codes where code_hash in (
    select code_hash from public.drv_web_codes where phone = p_number order by created_at desc offset 4);
  v_code := encode(extensions.gen_random_bytes(12), 'hex');
  insert into public.drv_web_codes(code_hash, phone) values (public.temple_hash(v_code), p_number);
  return v_code;
end $$;

-- The page: swap a one-time code for a device key (single use, 30 days on that phone, 5 phones per driver).
create or replace function public.drv_web_claim(p_code text) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text; v_token text; d drivers;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{24}$' then raise exception 'bad_code'; end if;
  update public.drv_web_codes set used_at = now()
    where code_hash = public.temple_hash(p_code) and used_at is null and expires_at > now()
    returning phone into v_phone;
  if v_phone is null then raise exception 'bad_code'; end if;
  d := public.auto_wa_driver_of(v_phone);
  if d.id is null then raise exception 'bad_code'; end if;
  delete from public.drv_web_devices where phone = v_phone and (expires_at < now() or token_hash in (
    select token_hash from public.drv_web_devices where phone = v_phone order by created_at desc offset 4));
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.drv_web_devices(token_hash, phone) values (public.temple_hash(v_token), v_phone);
  return jsonb_build_object('token', v_token, 'name', coalesce(d.name_te, d.name));
end $$;

create or replace function public.drv_web_signout(p_token text) returns boolean language plpgsql security definer
set search_path = public, extensions as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.drv_web_devices where token_hash = public.temple_hash(p_token);
  return true;
end $$;

-- Internal: the driver's number for a live device key (refreshes last_used_at).
create or replace function public.drv_web_phone(p_token text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'not_signed_in'; end if;
  update public.drv_web_devices set last_used_at = now()
    where token_hash = public.temple_hash(p_token) and expires_at > now()
    returning phone into v_phone;
  if v_phone is null then raise exception 'not_signed_in'; end if;
  return v_phone;
end $$;

-- Everything the driver does on the page: one door, an allow-list of actions, each calling the chat's own function.
create or replace function public.drv_web_do(
  p_token text, p_action text, p_ride uuid default null, p_lat double precision default null,
  p_lng double precision default null, p_code text default null) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text := public.drv_web_phone(p_token);
begin
  case p_action
    when 'me' then return public.auto_wa_driver_me_svc(v_phone);
    when 'loc' then
      if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'bad_location'; end if;
      return public.auto_wa_driver_loc_svc(v_phone, p_lat, p_lng);
    when 'off' then return public.auto_wa_driver_off_svc(v_phone);
    when 'accept' then return public.auto_wa_driver_accept_svc(v_phone, p_ride);
    when 'skip' then return public.auto_wa_driver_skip_svc(v_phone, p_ride);
    when 'arrived' then return public.auto_wa_driver_arrived_svc(v_phone);
    when 'start' then
      if p_code is null or p_code !~ '^[0-9]{4}$' then raise exception 'bad_pin'; end if;
      return public.auto_wa_driver_start_svc(v_phone, p_code);
    when 'done' then return public.auto_wa_driver_done_svc(v_phone);
    when 'say' then
      -- only the chat's three fixed quick messages (the page sends 1, 2 or 3; no free text from the page)
      if p_code is null or p_code !~ '^[1-3]$' then raise exception 'bad_message'; end if;
      return public.auto_wa_driver_say_svc(v_phone, (array[
        'నేను వస్తున్నాను · I''m on my way',
        'నేను పికప్ దగ్గర ఉన్నాను · I''m at the pickup point',
        'దయచేసి కాల్ చేయండి · Please call me'])[p_code::int]);
    else raise exception 'bad_action';
  end case;
end $$;

revoke all on function public.drv_web_link_svc(text), public.drv_web_claim(text), public.drv_web_signout(text),
  public.drv_web_phone(text), public.drv_web_do(text, text, uuid, double precision, double precision, text) from public, anon, authenticated;
grant execute on function public.drv_web_link_svc(text) to service_role;
grant execute on function public.drv_web_claim(text), public.drv_web_signout(text),
  public.drv_web_do(text, text, uuid, double precision, double precision, text) to anon, authenticated, service_role;
-- drv_web_phone stays private (called only inside drv_web_do).
