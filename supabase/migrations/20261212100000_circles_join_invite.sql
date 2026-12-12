-- Fun circles: join by code, invite a friend's number, "Hi" offer, no-invites (owner, 12 Dec 2026).
-- Additive. NOT applied until the owner says "Apply migration". Service-role-only functions, RLS ON and no client access,
-- same as the other ic_* objects (20261130101013_interest_circles). No phone number is ever shown to another member.
-- Medicines, patients and rides are not stored here.

alter table public.ic_circles
  add column if not exists join_code text unique check (join_code is null or join_code ~ '^[A-HJ-NP-Z2-9]{8}$');

create or replace function public.ic_new_join_code()
returns text language plpgsql volatile set search_path = public as $$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; r text; i integer;
begin
  loop
    r := '';
    for i in 1..8 loop r := r || substr(a, 1 + floor(random() * 32)::integer, 1); end loop;
    exit when not exists (select 1 from public.ic_circles where join_code = r);
  end loop;
  return r;
end $$;

do $$
declare c record;
begin
  for c in select id from public.ic_circles where join_code is null loop
    update public.ic_circles set join_code = public.ic_new_join_code() where id = c.id;
  end loop;
end $$;

-- Friend numbers saved by a member. Nothing is ever sent to these numbers; they only match a later "Hi".
create table if not exists public.ic_invites (
  circle_id uuid not null references public.ic_circles(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  from_phone text not null check (from_phone ~ '^[0-9]{6,15}$' and from_phone <> phone),
  created_at timestamptz not null default now(),
  offered_at timestamptz,
  primary key (circle_id, phone)
);
create index if not exists ic_invites_phone_idx on public.ic_invites (phone, created_at desc);
create index if not exists ic_invites_from_idx on public.ic_invites (from_phone, created_at desc);

-- People who said "no invites": nobody can save their number again.
create table if not exists public.ic_optout (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  at timestamptz not null default now()
);

alter table public.ic_invites enable row level security;
alter table public.ic_optout enable row level security;
revoke all on public.ic_invites, public.ic_optout from public, anon, authenticated;

-- Join circle c (same steps as ic_pick_svc: ask for a nickname first if there is none).
create or replace function public.ic_join_by_id(p_phone text, c uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare nick text;
begin
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  insert into public.ic_people (phone) values (p_phone) on conflict (phone) do nothing;
  select nickname into nick from public.ic_people where phone = p_phone;
  if nick is null then
    update public.ic_people set pending_circle = c, name_until = now() + interval '10 minutes', pick_until = null where phone = p_phone;
    return jsonb_build_object('ok', false, 'reason', 'no_name', 'circle', public.ic_circle_json(c));
  end if;
  insert into public.ic_members (circle_id, phone) values (c, p_phone) on conflict (circle_id, phone) do update set last_seen = now();
  update public.ic_people set circle_id = c, pick_until = null, pending_circle = null where phone = p_phone;
  delete from public.ic_invites where phone = p_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(c), 'nickname', nick);
end $$;

-- JOIN <code>
create or replace function public.ic_join_code_svc(p_phone text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if p_phone !~ '^[0-9]{6,15}$' then raise exception 'bad_phone'; end if;
  select id into c from public.ic_circles where join_code = upper(btrim(coalesce(p_code, '')));
  if c is null then return jsonb_build_object('ok', false, 'reason', 'bad_code'); end if;
  return public.ic_join_by_id(p_phone, c);
end $$;

-- INVITE <number>: saves a friend's number for my circle. Neutral answer whether or not the number is already saved.
create or replace function public.ic_invite_svc(p_phone text, p_to text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid; d text := regexp_replace(coalesce(p_to, ''), '\D', '', 'g'); jc text;
begin
  select circle_id into c from public.ic_people where phone = p_phone;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  if d ~ '^[6-9][0-9]{9}$' then d := '91' || d; end if;
  if d !~ '^91[6-9][0-9]{9}$' then return jsonb_build_object('ok', false, 'reason', 'bad_number'); end if;
  if d = p_phone then return jsonb_build_object('ok', false, 'reason', 'own_number'); end if;
  if (select count(*) from public.ic_invites where from_phone = p_phone and created_at > now() - interval '24 hours') >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;
  select join_code into jc from public.ic_circles where id = c;
  if not exists (select 1 from public.ic_optout where phone = d)
     and not exists (select 1 from public.ic_members where circle_id = c and phone = d) then
    insert into public.ic_invites (circle_id, phone, from_phone) values (c, d, p_phone) on conflict (circle_id, phone) do nothing;
  end if;
  return jsonb_build_object('ok', true, 'code', jc);
end $$;

-- "Hi" from a saved number: offers the circle once. Invites older than 30 days are ignored.
create or replace function public.ic_hello_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i record; nick text;
begin
  select * into i from public.ic_invites
   where phone = p_phone and offered_at is null and created_at > now() - interval '30 days'
     and not exists (select 1 from public.ic_members m where m.circle_id = ic_invites.circle_id and m.phone = p_phone)
   order by created_at desc limit 1;
  if not found then return jsonb_build_object('ok', false); end if;
  update public.ic_invites set offered_at = now() where circle_id = i.circle_id and phone = p_phone;
  select nickname into nick from public.ic_people where phone = i.from_phone;
  return jsonb_build_object('ok', true, 'circle', public.ic_circle_json(i.circle_id), 'from_name', nick);
end $$;

-- The "Join" button on that offer (valid for 2 days after the offer).
create or replace function public.ic_join_invite_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  select circle_id into c from public.ic_invites
   where phone = p_phone and offered_at > now() - interval '2 days' order by offered_at desc limit 1;
  if c is null then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  return public.ic_join_by_id(p_phone, c);
end $$;

-- NO INVITES: my number is removed and nobody can save it again.
create or replace function public.ic_optout_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_phone !~ '^[0-9]{6,15}$' then raise exception 'bad_phone'; end if;
  insert into public.ic_optout (phone) values (p_phone) on conflict (phone) do nothing;
  delete from public.ic_invites where phone = p_phone;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.ic_new_join_code(), public.ic_join_by_id(text, uuid), public.ic_join_code_svc(text, text),
  public.ic_invite_svc(text, text), public.ic_hello_svc(text), public.ic_join_invite_svc(text), public.ic_optout_svc(text)
  from public, anon, authenticated;
grant execute on function public.ic_join_code_svc(text, text), public.ic_invite_svc(text, text), public.ic_hello_svc(text),
  public.ic_join_invite_svc(text), public.ic_optout_svc(text) to service_role;
