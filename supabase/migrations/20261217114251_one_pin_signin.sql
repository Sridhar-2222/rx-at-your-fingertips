-- One PIN for signing in (owner, 17 Dec 2026: "Yes, build 1 to 3", then "Put it live"). LIVE 17 Dec 2026, ledger 20261217114251.
-- 1. check_own_pin: opening the app on a signed-in phone asks the person's OWN PIN (wa_pins, made by them),
--    not the company-made PIN. The company PIN (user_pins) stays only as the delivery handover code.
-- 2. wa_go_peek + wa_pin_check_user: a later bot link asks the person's own PIN before it signs them in.
--    The link is used only after the right PIN, so a wrong PIN never wastes it.
-- 3. Each WhatsApp number is saved as the phone of its account (auth.users.phone), so a later SMS OTP sign-in opens the
--    SAME account. Only where the account has no phone yet and no other account has that number.
-- Additive: no table, column or existing function is changed.
-- Rollback:
--   drop trigger if exists wa_links_set_phone on public.wa_links;
--   drop function if exists public.wa_links_set_phone(), public.check_own_pin(text), public.wa_go_peek(text),
--     public.wa_pin_check_user(uuid, text);
--   (phones copied in step 3 can stay; they are the person's own WhatsApp number.)

-- 1. Signed-in person: check my own PIN. Same answers as check_my_pin, plus 'no_pin'. 5 wrong = 15 minutes locked.
create or replace function public.check_own_pin(p_pin text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.wa_pins; c text := regexp_replace(coalesce(p_pin, ''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into r from public.wa_pins where user_id = auth.uid() for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_pin'); end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  if c ~ '^[0-9]{4}$' and r.pin_hash = extensions.crypt(c, r.pin_hash) then
    update public.wa_pins set fails = 0, locked_until = null where user_id = r.user_id;
    return jsonb_build_object('ok', true);
  end if;
  update public.wa_pins set fails = r.fails + 1,
    locked_until = case when r.fails + 1 >= 5 then now() + interval '15 minutes' else null end
    where user_id = r.user_id;
  if r.fails + 1 >= 5 then return jsonb_build_object('ok', false, 'reason', 'locked'); end if;
  return jsonb_build_object('ok', false, 'reason', 'wrong', 'left', 5 - (r.fails + 1));
end $$;

-- 2a. App server: look at a bot link WITHOUT using it. Returns the person, the screen, whether they have their own
--     PIN and the last 4 digits of their WhatsApp number (shown masked on the PIN screen).
create or replace function public.wa_go_peek(p_code text)
returns table (user_id uuid, path text, has_pin boolean, number_end text)
language plpgsql security definer set search_path = public as $$
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9_-]{24}$' then return; end if;
  return query
    select g.user_id, g.path,
           exists (select 1 from public.wa_pins p where p.user_id = g.user_id),
           (select right(l.wa_number, 4) from public.wa_links l where l.user_id = g.user_id limit 1)
    from public.wa_go_links g
    where g.code_hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
      and g.used_at is null and g.expires_at > now();
end $$;

-- 2b. App server: this person's own PIN. null = right; otherwise 'wrong' | 'locked' | 'no_pin'. Same lock as wa_pin_check.
create or replace function public.wa_pin_check_user(p_user uuid, p_pin text)
returns text
language plpgsql security definer set search_path = public as $$
declare r public.wa_pins;
begin
  if p_user is null or coalesce(p_pin, '') !~ '^[0-9]{4}$' then return 'wrong'; end if;
  select * into r from public.wa_pins p where p.user_id = p_user for update;
  if not found then return 'no_pin'; end if;
  if r.locked_until is not null and r.locked_until > now() then return 'locked'; end if;
  if r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update public.wa_pins set fails = 0, locked_until = null where wa_pins.user_id = p_user;
    return null;
  end if;
  update public.wa_pins set fails = r.fails + 1,
    locked_until = case when r.fails + 1 >= 5 then now() + interval '15 minutes' else null end
    where wa_pins.user_id = p_user;
  return case when r.fails + 1 >= 5 then 'locked' else 'wrong' end;
end $$;

revoke all on function public.check_own_pin(text), public.wa_go_peek(text), public.wa_pin_check_user(uuid, text)
  from public, anon, authenticated;
grant execute on function public.check_own_pin(text) to authenticated;
grant execute on function public.wa_go_peek(text), public.wa_pin_check_user(uuid, text) to service_role;

-- 3. WhatsApp number -> account phone (Supabase keeps phones as digits without "+", e.g. 919876543210).
update auth.users u set phone = l.wa_number, phone_confirmed_at = coalesce(u.phone_confirmed_at, now())
from public.wa_links l
where l.user_id = u.id and (u.phone is null or u.phone = '')
  and not exists (select 1 from auth.users o where o.phone = l.wa_number and o.id <> u.id);

-- New or moved WhatsApp links keep doing the same.
create or replace function public.wa_links_set_phone()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update auth.users u set phone = new.wa_number, phone_confirmed_at = coalesce(u.phone_confirmed_at, now())
  where u.id = new.user_id and (u.phone is null or u.phone = '')
    and not exists (select 1 from auth.users o where o.phone = new.wa_number and o.id <> new.user_id);
  return new;
end $$;
revoke all on function public.wa_links_set_phone() from public, anon, authenticated;

drop trigger if exists wa_links_set_phone on public.wa_links;
create trigger wa_links_set_phone after insert or update of wa_number, user_id on public.wa_links
  for each row execute function public.wa_links_set_phone();
