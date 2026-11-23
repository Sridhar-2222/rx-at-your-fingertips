-- Fingertip Seva on WhatsApp (bot v11, owner 23 Nov 2026: "build it ready on the test number").
-- Additive only. A WhatsApp member is an ordinary seva_members row: the bot derives a secret 64-hex key from the
-- sender's number (HMAC with the SEVA_WA_SECRET Edge Function secret) and calls the same seva_* functions as the app,
-- so every app rule (medicine words blocked, 30 listings, 10 own items, phone needed to list) applies unchanged.
-- New: "free today" (free_until, switches itself off at midnight India time), where the member joined (via), a
-- people search that shows free-today people first, and one more wa_pending action ('seva') for the chat steps.
-- The three new functions are for the service role (the bot) only.

alter table public.seva_members add column if not exists free_until timestamptz;
alter table public.seva_members add column if not exists via text not null default 'web';
alter table public.seva_members drop constraint if exists seva_members_via_check;
alter table public.seva_members add constraint seva_members_via_check check (via in ('web', 'whatsapp'));

alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check
  check (action in ('order', 'pick_shop', 'save_media', 'item_category', 'seva'));

-- Join from WhatsApp: name, area and the WhatsApp number as the phone people call (the bot tells the person first).
create or replace function public.seva_wa_join(p_key text, p_name text, p_phone text, p_area text)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if p_phone is null or p_phone !~ '^\+[0-9]{10,15}$' then raise exception 'bad_phone'; end if;
  if p_area is null or length(btrim(p_area)) not between 2 and 60 then raise exception 'bad_area'; end if;
  c := public.seva_join(p_key, p_name);
  perform public.seva_profile(p_key, p_phone, p_area, null, null);
  -- Keys given to this function are made by the bot from a WhatsApp number, so the member is a WhatsApp member.
  update public.seva_members set via = 'whatsapp' where device_hash = public.ka_device(p_key);
  return c;
end $$;

-- Free today on/off. On = until the coming midnight in India; needs at least one listing. Returns the new end time.
create or replace function public.seva_free_today(p_key text, p_on boolean)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare m public.seva_members%rowtype; u timestamptz;
begin
  select * into m from public.seva_members where device_hash = public.ka_device(p_key);
  if not found then raise exception 'not_joined'; end if;
  if p_on and not exists (select 1 from public.seva_listings where member_id = m.id) then raise exception 'no_listing'; end if;
  u := case when p_on then (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata' end;
  update public.seva_members set free_until = u, updated_at = now() where id = m.id;
  return u;
end $$;

-- People on one side of one item for the bot: free today first, then most recently active. At most 10.
create or replace function public.seva_wa_people(p_kind text, p_item text, p_side text, p_limit int)
returns table (code text, name text, area text, phone text, free_today boolean)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area, m.phone, coalesce(m.free_until > now(), false)
    from public.seva_listings l join public.seva_members m on m.id = l.member_id
   where l.kind = p_kind and l.item = p_item and l.side = p_side and m.phone is not null
   order by coalesce(m.free_until > now(), false) desc, m.updated_at desc
   limit least(greatest(coalesce(p_limit, 5), 1), 10);
$$;

-- Is this key a member? Code, name, area, free today (the bot's own "me").
create or replace function public.seva_wa_me(p_key text)
returns table (code text, name text, area text, free_today boolean)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area, coalesce(m.free_until > now(), false)
    from public.seva_members m where m.device_hash = public.ka_device(p_key);
$$;

revoke all on function public.seva_wa_join(text, text, text, text), public.seva_free_today(text, boolean),
  public.seva_wa_people(text, text, text, int), public.seva_wa_me(text) from public, anon, authenticated;
grant execute on function public.seva_wa_join(text, text, text, text), public.seva_free_today(text, boolean),
  public.seva_wa_people(text, text, text, int), public.seva_wa_me(text) to service_role;
-- The bot also uses these existing app functions with its own keys.
grant execute on function public.seva_catalog(), public.seva_listing_set(text, text, text, text, boolean),
  public.seva_my_listings(text), public.seva_add_item(text, text, text, text) to service_role;
