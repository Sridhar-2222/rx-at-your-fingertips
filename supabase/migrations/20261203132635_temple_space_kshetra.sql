-- Sanatana AI: nationwide pilgrimage centres (Kashi, Tirumala ...) editable by named central editors (owner request 3 Dec 2026).
-- ADDITIVE ONLY: two new tables and three new functions. Nothing existing is changed. The screen keeps its built-in list
-- until the first row is saved here, so an empty table changes nothing for devotees.
-- Rollback: drop function if exists public.temple_space_kshetras(), public.temple_space_kshetra_do(text, text, jsonb);
--           drop table if exists public.temple_space_kshetra, public.temple_space_editors;
create table if not exists public.temple_space_editors (
  phone_e164 text primary key references public.temple_bot_users(phone_e164) on delete cascade,
  added_at timestamptz not null default now()
);
create table if not exists public.temple_space_kshetra (
  id text primary key check (id ~ '^[a-z0-9-]{2,30}$'),
  name text not null check (char_length(name) between 2 and 80),
  place text not null check (char_length(place) between 2 and 60),
  state text not null check (char_length(state) between 2 and 40),
  deity text not null check (char_length(deity) between 2 and 80),
  known text not null check (char_length(known) between 2 and 200),
  sort int not null default 100,
  hidden boolean not null default false,
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.temple_space_editors enable row level security;
alter table public.temple_space_kshetra enable row level security;
revoke all on public.temple_space_editors, public.temple_space_kshetra from anon, authenticated;
grant all on public.temple_space_editors, public.temple_space_kshetra to service_role;

-- Public list (no sign-in): the visible centres, in order. An empty list means "use the built-in list".
create or replace function public.temple_space_kshetras() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'place', k.place, 'state', k.state,
    'deity', k.deity, 'known', k.known) order by k.sort, k.name), '[]'::jsonb)
  from public.temple_space_kshetra k where not k.hidden;
$$;

-- Editors only (checked from the device key, like every other Sanatana action). ops: me, list (with hidden), save, hide, show, del.
create or replace function public.temple_space_kshetra_do(p_token text, p_op text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); i text := lower(btrim(coalesce(a->>'id', '')));
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if p_op = 'me' then return jsonb_build_object('editor', exists (select 1 from public.temple_space_editors where phone_e164 = v)); end if;
  if not exists (select 1 from public.temple_space_editors where phone_e164 = v) then raise exception 'not_editor'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'place', k.place, 'state', k.state,
      'deity', k.deity, 'known', k.known, 'hidden', k.hidden) order by k.sort, k.name) from public.temple_space_kshetra k), '[]'::jsonb);
  end if;
  if p_op = 'save' then
    if i !~ '^[a-z0-9-]{2,30}$' or not (public.temple_text_ok(a->>'name') and public.temple_text_ok(a->>'place') and public.temple_text_ok(a->>'state')
       and public.temple_text_ok(a->>'deity') and public.temple_text_ok(a->>'known')) then raise exception 'bad_text'; end if;
    if (select count(*) from public.temple_space_kshetra) >= 200 and not exists (select 1 from public.temple_space_kshetra where id = i) then raise exception 'too_many'; end if;
    insert into public.temple_space_kshetra(id, name, place, state, deity, known, sort, updated_by)
      values (i, btrim(a->>'name'), btrim(a->>'place'), btrim(a->>'state'), btrim(a->>'deity'), btrim(a->>'known'), coalesce((a->>'sort')::int, 100), v)
      on conflict (id) do update set name = excluded.name, place = excluded.place, state = excluded.state, deity = excluded.deity,
        known = excluded.known, sort = excluded.sort, hidden = false, updated_by = v, updated_at = now();
    return jsonb_build_object('ok', true);
  end if;
  if p_op in ('hide', 'show') then
    update public.temple_space_kshetra set hidden = (p_op = 'hide'), updated_by = v, updated_at = now() where id = i;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'del' then delete from public.temple_space_kshetra where id = i; return jsonb_build_object('ok', true); end if;
  raise exception 'bad_op';
end $$;

revoke all on function public.temple_space_kshetras() from public;
revoke all on function public.temple_space_kshetra_do(text, text, jsonb) from public;
grant execute on function public.temple_space_kshetras() to anon, authenticated, service_role;
grant execute on function public.temple_space_kshetra_do(text, text, jsonb) to anon, authenticated, service_role;
