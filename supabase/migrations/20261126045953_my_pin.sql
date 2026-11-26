-- Permanent personal PIN (owner, 26 Nov 2026): "once the customer logs into the account through mail, a permanent pin
-- is generated on his screen. The customer uses the pin for all his transactions … For a chemist, if he wants to open
-- his app and use, he uses that pin."
--  * Every signed-in person gets one company-made 4-digit PIN, shown on their screen.
--  * The PIN opens the app on a phone that is already signed in (email code once per phone).
--  * The PIN is the handover code for every delivery (replaces the per-order code of 20261126044329).
--  * 5 wrong PINs lock it for 15 minutes; the app then signs out, so the email code is needed again.
-- Additive, plus: handover_codes.code becomes optional (no longer used) and two handover functions re-made.

create table if not exists public.user_pins (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  pin                  text not null check (pin ~ '^[0-9]{4}$'),
  unlock_fails         integer not null default 0 check (unlock_fails >= 0),
  unlock_locked_until  timestamptz,
  created_at           timestamptz not null default now()
);
alter table public.user_pins enable row level security;
revoke all on public.user_pins from public, anon, authenticated;

-- Internal: the PIN of this user, made on first use.
create or replace function public.pin_of(p_user uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if p_user is null then return null; end if;
  select pin into v from public.user_pins where user_id = p_user;
  if v is null then
    insert into public.user_pins (user_id, pin) values (p_user, lpad((floor(random() * 10000))::int::text, 4, '0'))
    on conflict (user_id) do nothing;
    select pin into v from public.user_pins where user_id = p_user;
  end if;
  return v;
end $$;

-- Signed-in person: my PIN (to show on my screen).
create or replace function public.my_pin()
returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('pin', public.pin_of(auth.uid()));
end $$;

-- Open the app: check my PIN. {ok} | {ok:false, reason:'wrong', left} | {ok:false, reason:'locked'}.
create or replace function public.check_my_pin(p_pin text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare u public.user_pins; c text := regexp_replace(coalesce(p_pin, ''), '\D', '', 'g');
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  perform public.pin_of(auth.uid());
  select * into u from public.user_pins where user_id = auth.uid() for update;
  if u.unlock_locked_until is not null and u.unlock_locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  if c <> u.pin then
    update public.user_pins
       set unlock_fails = unlock_fails + 1,
           unlock_locked_until = case when unlock_fails + 1 >= 5 then now() + interval '15 minutes' else unlock_locked_until end
     where user_id = u.user_id returning * into u;
    if u.unlock_fails >= 5 then
      update public.user_pins set unlock_fails = 0 where user_id = u.user_id;
      return jsonb_build_object('ok', false, 'reason', 'locked');
    end if;
    return jsonb_build_object('ok', false, 'reason', 'wrong', 'left', 5 - u.unlock_fails);
  end if;
  update public.user_pins set unlock_fails = 0, unlock_locked_until = null where user_id = u.user_id;
  return jsonb_build_object('ok', true);
end $$;

-- Handovers now use the customer's PIN.
alter table public.handover_codes alter column code drop not null;
update public.handover_codes set code = null where code is not null;

-- Internal: the people whose PIN is accepted for this handover (the customer side).
create or replace function public.handover_customer_users(p_kind text, p_ref uuid)
returns setof uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if p_kind = 'trade_order' then
    return query select m.user_id from public.orders o join public.business_members m on m.business_id = o.chemist_id
                  where o.id = p_ref;
    return;
  end if;
  raise exception 'kind_not_ready';
end $$;

create or replace function public.my_handover_code(p_kind text, p_ref uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare pr record; h public.handover_codes;
begin
  select * into pr from public.handover_party(p_kind, p_ref);
  if pr.role is distinct from 'customer' then raise exception 'not_allowed'; end if;
  select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref;
  if h.id is null then
    if not pr.ready then return jsonb_build_object('ready', false); end if;
    insert into public.handover_codes (kind, ref_id) values (p_kind, p_ref) on conflict (kind, ref_id) do nothing;
    select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref;
  end if;
  if h.confirmed_at is not null then
    return jsonb_build_object('ready', true, 'confirmed_at', h.confirmed_at);
  end if;
  return jsonb_build_object('ready', true, 'code', public.pin_of(auth.uid()));
end $$;

create or replace function public.confirm_handover(p_kind text, p_ref uuid, p_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare pr record; h public.handover_codes; c text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
begin
  select * into pr from public.handover_party(p_kind, p_ref);
  if pr.role is distinct from 'provider' then raise exception 'not_allowed'; end if;
  if not pr.ready then return jsonb_build_object('ok', false, 'reason', 'not_ready'); end if;
  insert into public.handover_codes (kind, ref_id) values (p_kind, p_ref) on conflict (kind, ref_id) do nothing;
  select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref for update;
  if h.confirmed_at is not null then return jsonb_build_object('ok', true, 'already', true, 'confirmed_at', h.confirmed_at); end if;
  if h.locked_until is not null and h.locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked', 'until', h.locked_until);
  end if;
  if length(c) <> 4 or not exists (select 1 from public.handover_customer_users(p_kind, p_ref) u(id)
                                     join public.user_pins p on p.user_id = u.id where p.pin = c) then
    update public.handover_codes
       set attempts = attempts + 1,
           locked_until = case when attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end
     where id = h.id
    returning * into h;
    return jsonb_build_object('ok', false, 'reason', case when h.attempts >= 5 then 'locked' else 'wrong' end,
                              'left', greatest(0, 5 - h.attempts));
  end if;
  update public.handover_codes set confirmed_at = now(), confirmed_by = auth.uid(), attempts = 0, locked_until = null
   where id = h.id returning * into h;
  return jsonb_build_object('ok', true, 'confirmed_at', h.confirmed_at);
end $$;

revoke execute on function public.pin_of(uuid) from public, anon, authenticated;
revoke execute on function public.handover_customer_users(text, uuid) from public, anon, authenticated;
revoke execute on function public.my_pin() from public, anon;
revoke execute on function public.check_my_pin(text) from public, anon;
grant execute on function public.my_pin() to authenticated;
grant execute on function public.check_my_pin(text) to authenticated;
