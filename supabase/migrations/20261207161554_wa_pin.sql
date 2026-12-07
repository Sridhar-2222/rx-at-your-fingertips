-- PIN sign-in (owner, 7 Dec 2026: "Create PIN after entry and use it always"). A person who came in from the WhatsApp
-- bot sets a 4-digit PIN once; afterwards their WhatsApp number + PIN signs them in on any phone, with no email/code.
-- Only a bcrypt hash is kept. 5 wrong PINs lock that number for 15 minutes. Clients cannot read the table.
create table if not exists public.wa_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text not null,
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.wa_pins enable row level security;
revoke all on public.wa_pins from anon, authenticated;

create or replace function public.wa_pin_ok(p text) returns boolean language sql immutable as $$
  select p ~ '^[0-9]{4}$' and p not in ('0000','1111','2222','3333','4444','5555','6666','7777','8888','9999','1234','4321')
$$;

-- Signed-in person sets or changes their own PIN.
create or replace function public.set_my_pin(p_pin text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.wa_pin_ok(p_pin) then return false; end if;
  insert into public.wa_pins (user_id, pin_hash) values (auth.uid(), extensions.crypt(p_pin, extensions.gen_salt('bf')))
  on conflict (user_id) do update set pin_hash = excluded.pin_hash, fails = 0, locked_until = null, updated_at = now();
  return true;
end $$;

create or replace function public.has_my_pin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.wa_pins where user_id = auth.uid())
$$;

-- App server only: number + PIN -> the person, or a reason. Counts failures and locks.
create or replace function public.wa_pin_check(p_number text, p_pin text)
returns table (user_id uuid, problem text)
language plpgsql security definer set search_path = public as $$
declare v_user uuid; r public.wa_pins;
begin
  if p_number !~ '^[0-9]{8,15}$' or p_pin !~ '^[0-9]{4}$' then return query select null::uuid, 'wrong'; return; end if;
  select l.user_id into v_user from public.wa_links l where l.wa_number = p_number;
  if v_user is null then return query select null::uuid, 'no_pin'; return; end if;
  select * into r from public.wa_pins p where p.user_id = v_user for update;
  if not found then return query select null::uuid, 'no_pin'; return; end if;
  if r.locked_until is not null and r.locked_until > now() then return query select null::uuid, 'locked'; return; end if;
  if r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update public.wa_pins set fails = 0, locked_until = null where wa_pins.user_id = v_user;
    return query select v_user, null::text; return;
  end if;
  update public.wa_pins set fails = r.fails + 1,
    locked_until = case when r.fails + 1 >= 5 then now() + interval '15 minutes' else null end
    where wa_pins.user_id = v_user;
  return query select null::uuid, case when r.fails + 1 >= 5 then 'locked' else 'wrong' end;
end $$;

revoke all on function public.set_my_pin(text), public.has_my_pin(), public.wa_pin_check(text, text) from public, anon, authenticated;
grant execute on function public.set_my_pin(text), public.has_my_pin() to authenticated;
grant execute on function public.wa_pin_check(text, text) to service_role;
