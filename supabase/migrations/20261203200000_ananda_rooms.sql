-- Ananda Vedika private rooms (owner approval 3 Dec 2026, issue #560 batch 2).
-- ADDITIVE ONLY: three new tables and one new function. Nothing existing is changed.
-- Visitors cannot read the tables or call the function: only the server (service role) calls ananda_room_do from /api/ananda-room,
-- after checking the person's device key. So no anonymous-function allowlist change is needed.
-- Stored: room code, game number, a first name or nickname, short contribution text. Never phone numbers (the member row
-- keeps the phone only to know who is who and it is never returned). Rooms expire after 24 hours and are purged when the next room is created.
-- Rollback: drop function if exists public.ananda_room_do(text, text, jsonb);
--           drop table if exists public.ananda_room_move, public.ananda_room_member, public.ananda_room;
create table if not exists public.ananda_room (
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  game int not null check (game between 1 and 100),
  host text not null references public.temple_bot_users(phone_e164) on delete cascade,
  kids boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table if not exists public.ananda_room_member (
  code text not null references public.ananda_room(code) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  joined_at timestamptz not null default now(),
  primary key (code, phone_e164)
);
create table if not exists public.ananda_room_move (
  id uuid primary key,
  code text not null references public.ananda_room(code) on delete cascade,
  phone_e164 text not null,
  name text not null,
  body text not null check (char_length(body) between 1 and 160),
  at timestamptz not null default now()
);
create index if not exists ananda_room_move_code on public.ananda_room_move(code, at);
alter table public.ananda_room enable row level security;
alter table public.ananda_room_member enable row level security;
alter table public.ananda_room_move enable row level security;
revoke all on public.ananda_room, public.ananda_room_member, public.ananda_room_move from anon, authenticated;
grant all on public.ananda_room, public.ananda_room_member, public.ananda_room_move to service_role;

-- ops: create {game,name,kids}, join {code,name}, state {code}, say {code,id,text}, leave {code}
create or replace function public.ananda_room_do(p_token text, p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb);
  c text := upper(btrim(coalesce(a->>'code', ''))); n text := btrim(coalesce(a->>'name', ''));
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int; r public.ananda_room; mname text;
begin
  if p_op = 'create' then
    delete from public.ananda_room where expires_at < now();
    if n = '' or char_length(n) > 20 or not public.temple_text_ok(n) then raise exception 'bad_text'; end if;
    if coalesce((a->>'game')::int, 0) not between 1 and 100 then raise exception 'bad_game'; end if;
    if (select count(*) from public.ananda_room where host = v) >= 5 then raise exception 'too_many'; end if;
    loop
      c := ''; for i in 1..6 loop c := c || substr(alphabet, 1 + (get_byte(gen_random_bytes(1), 0) % 31), 1); end loop;
      exit when not exists (select 1 from public.ananda_room where code = c);
    end loop;
    insert into public.ananda_room(code, game, host, kids) values (c, (a->>'game')::int, v, coalesce((a->>'kids')::boolean, false));
    insert into public.ananda_room_member(code, phone_e164, name) values (c, v, n);
    return jsonb_build_object('code', c);
  end if;
  select * into r from public.ananda_room where code = c and expires_at > now();
  if r.code is null then raise exception 'room_gone'; end if;
  if p_op = 'join' then
    if n = '' or char_length(n) > 20 or not public.temple_text_ok(n) then raise exception 'bad_text'; end if;
    if not exists (select 1 from public.ananda_room_member where code = c and phone_e164 = v) then
      if (select count(*) from public.ananda_room_member where code = c) >= 12 then raise exception 'room_full'; end if;
      insert into public.ananda_room_member(code, phone_e164, name) values (c, v, n);
    end if;
    return jsonb_build_object('ok', true);
  end if;
  select name into mname from public.ananda_room_member where code = c and phone_e164 = v;
  if mname is null then raise exception 'not_member'; end if;
  if p_op = 'state' then
    return jsonb_build_object('game', r.game, 'kids', r.kids, 'host', r.host = v, 'me', mname, 'expires_at', r.expires_at,
      'members', (select coalesce(jsonb_agg(m.name order by m.joined_at), '[]'::jsonb) from public.ananda_room_member m where m.code = c),
      'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'text', x.body, 'at', x.at, 'mine', x.phone_e164 = v) order by x.at), '[]'::jsonb)
                from public.ananda_room_move x where x.code = c));
  end if;
  if p_op = 'say' then
    if not public.temple_text_ok(a->>'text') or char_length(btrim(coalesce(a->>'text', ''))) not between 1 and 160 then raise exception 'bad_text'; end if;
    if (select count(*) from public.ananda_room_move where code = c) >= 200 then raise exception 'too_many'; end if;
    insert into public.ananda_room_move(id, code, phone_e164, name, body) values ((a->>'id')::uuid, c, v, mname, btrim(a->>'text'))
      on conflict (id) do nothing;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'leave' then
    delete from public.ananda_room_member where code = c and phone_e164 = v;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;

revoke all on function public.ananda_room_do(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.ananda_room_do(text, text, jsonb) to service_role;
