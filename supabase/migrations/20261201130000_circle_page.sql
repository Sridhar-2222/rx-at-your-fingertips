-- Circle page (owner, 1 Dec 2026: "creating screens, applying screens to the WhatsApp bot, click and lead to apps").
-- The Bharose AI Store's playful part, Circles, as a full screen. Someone who already uses Circles in the bot taps
-- "స్క్రీన్" and gets a one-time link; /circle swaps the code for a device key on that phone and then does the same
-- things as the chat (pick a circle, nickname, wall, post words, react, top 5) by calling the SAME ic_*_svc functions,
-- through ONE checked function. Same pattern as the driver page (drv_web_*) and the Temple page (temple_web_*):
-- only hashes are stored, codes are single use, the page never sees anyone's table.
-- The page NEVER receives other people's phone numbers: ic_post_svc returns 'notify' and ic_react_svc returns 'ping'
-- (phone lists for the bot's pings); both are removed here. Text only from the page (no media, no links).
-- Additive: two server-only tables and five functions. Nothing existing changes.

create table if not exists public.ic_web_codes (
  code_hash text primary key,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  expires_at timestamptz not null default now() + interval '10 minutes',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ic_web_codes_phone on public.ic_web_codes (phone, created_at desc);
create table if not exists public.ic_web_devices (
  token_hash text primary key,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists ic_web_devices_phone on public.ic_web_devices (phone, created_at desc);

alter table public.ic_web_codes enable row level security;
alter table public.ic_web_devices enable row level security;
revoke all on public.ic_web_codes, public.ic_web_devices from anon, authenticated;
grant all on public.ic_web_codes, public.ic_web_devices to service_role;

-- The bot (service role only): a one-time code for a valid WhatsApp number, else null.
create or replace function public.ic_web_link_svc(p_number text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_code text;
begin
  if p_number is null or p_number !~ '^[0-9]{6,15}$' then return null; end if;
  delete from public.ic_web_codes where phone = p_number and (used_at is not null or expires_at < now());
  delete from public.ic_web_codes where code_hash in (
    select code_hash from public.ic_web_codes where phone = p_number order by created_at desc offset 4);
  v_code := encode(extensions.gen_random_bytes(12), 'hex');
  insert into public.ic_web_codes(code_hash, phone) values (public.temple_hash(v_code), p_number);
  return v_code;
end $$;

-- The page: swap a one-time code for a device key (single use, 30 days on that phone, 5 phones per number).
create or replace function public.ic_web_claim(p_code text) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text; v_token text;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{24}$' then raise exception 'bad_code'; end if;
  update public.ic_web_codes set used_at = now()
    where code_hash = public.temple_hash(p_code) and used_at is null and expires_at > now()
    returning phone into v_phone;
  if v_phone is null then raise exception 'bad_code'; end if;
  delete from public.ic_web_devices where phone = v_phone and (expires_at < now() or token_hash in (
    select token_hash from public.ic_web_devices where phone = v_phone order by created_at desc offset 4));
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.ic_web_devices(token_hash, phone) values (public.temple_hash(v_token), v_phone);
  return jsonb_build_object('token', v_token);
end $$;

create or replace function public.ic_web_signout(p_token text) returns boolean language plpgsql security definer
set search_path = public, extensions as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.ic_web_devices where token_hash = public.temple_hash(p_token);
  return true;
end $$;

-- Internal: the number for a live device key (refreshes last_used_at).
create or replace function public.ic_web_phone(p_token text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'not_signed_in'; end if;
  update public.ic_web_devices set last_used_at = now()
    where token_hash = public.temple_hash(p_token) and expires_at > now()
    returning phone into v_phone;
  if v_phone is null then raise exception 'not_signed_in'; end if;
  return v_phone;
end $$;

-- Everything the person does on the page: one door, an allow-list of actions, each calling the chat's own function.
--   me · list · pick(p_n) · name(p_text) · wall · top · home · post(p_text) · react(p_n, p_code h|f|l|c)
create or replace function public.ic_web_do(
  p_token text, p_action text, p_n integer default null, p_text text default null, p_code text default null)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text := public.ic_web_phone(p_token); r jsonb;
begin
  case p_action
    when 'me' then return public.ic_me_svc(v_phone);
    when 'list' then
      -- read only (the chat's ic_list_svc also switches the chat into "picking" mode, which the page must not do)
      return coalesce((select jsonb_agg(jsonb_build_object('n', x.rn, 'code', x.code, 'name_en', x.name_en, 'name_te', x.name_te,
          'members', x.members) order by x.rn)
        from (select c.code, c.name_en, c.name_te, row_number() over (order by c.sort, c.code) as rn,
                     (select count(*) from public.ic_members m where m.circle_id = c.id) as members
              from public.ic_circles c) x), '[]'::jsonb);
    when 'pick' then
      if p_n is null or p_n < 1 or p_n > 50 then raise exception 'bad_circle'; end if;
      return public.ic_pick_svc(v_phone, p_n);
    when 'name' then
      if p_text is null or char_length(p_text) > 40 then raise exception 'bad_name'; end if;
      return public.ic_name_svc(v_phone, p_text);
    when 'wall' then return public.ic_wall_svc(v_phone);
    when 'top' then return public.ic_top_svc(v_phone);
    when 'home' then return public.ic_home_svc(v_phone);
    when 'post' then
      if p_text is null or char_length(p_text) > 400 then raise exception 'bad_text'; end if;
      r := public.ic_post_svc(v_phone, 'text', p_text, null, null);
      return r - 'notify';
    when 'react' then
      if p_n is null or p_n < 1 or p_n > 1000 then raise exception 'bad_post'; end if;
      if p_code is null or p_code !~ '^[hflc]$' then raise exception 'bad_emoji'; end if;
      r := public.ic_react_svc(v_phone, p_n, case p_code when 'h' then 'heart' when 'f' then 'fire' when 'l' then 'lol' else 'clap' end);
      return r - 'ping';
    else raise exception 'bad_action';
  end case;
end $$;

revoke all on function public.ic_web_link_svc(text), public.ic_web_claim(text), public.ic_web_signout(text),
  public.ic_web_phone(text), public.ic_web_do(text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.ic_web_link_svc(text) to service_role;
grant execute on function public.ic_web_claim(text), public.ic_web_signout(text),
  public.ic_web_do(text, text, integer, text, text) to anon, authenticated, service_role;
-- ic_web_phone stays private (called only inside ic_web_do).
