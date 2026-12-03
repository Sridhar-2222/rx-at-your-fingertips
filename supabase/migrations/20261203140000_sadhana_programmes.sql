-- Sanatana AI: group programmes (yoga, meditation, bhajan, pranayama), live or recorded (owner approval 3 Dec 2026).
-- Additive: one table and two new functions; nothing existing is changed. Only a temple's own Pujari/owner posts
-- (same temple_space_admin check as every other Pujari action); links must be plain YouTube watch links.
create table if not exists public.temple_space_programmes (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  by_phone text not null references public.temple_bot_users(phone_e164) on delete cascade,
  group_name text not null check (char_length(group_name) between 3 and 60),
  kind text not null check (kind in ('yoga', 'meditation', 'bhajan', 'pranayama', 'other')),
  title text not null check (char_length(title) between 3 and 80),
  youtube_id text not null,
  mode text not null default 'live' check (mode in ('live', 'recorded')),
  starts_at timestamptz,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists temple_space_programmes_temple on public.temple_space_programmes (temple_id, status, created_at desc);
alter table public.temple_space_programmes enable row level security;
revoke all on public.temple_space_programmes from anon, authenticated;
grant all on public.temple_space_programmes to service_role;

-- Public list for everyone (no sign-in, no phone numbers). A "live" programme turns "recorded" a day after its start.
create or replace function public.temple_space_programmes(p_temple uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'sort') desc), '[]'::jsonb) from (
    select jsonb_build_object('id', p.id, 'group_name', p.group_name, 'kind', p.kind, 'title', p.title, 'youtube_id', p.youtube_id,
        'mode', case when p.mode = 'live' and coalesce(p.starts_at, p.created_at) > now() - interval '1 day' then 'live' else 'recorded' end,
        'starts_at', p.starts_at, 'temple', p.temple_id, 'temple_name', t.name,
        'sort', coalesce(p.starts_at, p.created_at)) x
    from public.temple_space_programmes p join public.temple_temples t on t.id = p.temple_id
    where p.status = 'published' and not t.hidden and (p_temple is null or p.temple_id = p_temple)
    order by coalesce(p.starts_at, p.created_at) desc limit 40) s;
$$;

-- Pujari actions: add, end (turns a live programme into a recorded one), del.
create or replace function public.temple_space_programme_do(p_token text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb);
  g text; k text; t text; yt text; m text; st timestamptz; pid uuid;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;

  if p_op = 'add' then
    g := btrim(coalesce(a->>'group_name', '')); k := coalesce(a->>'kind', 'other'); t := btrim(coalesce(a->>'title', ''));
    m := coalesce(a->>'mode', 'live'); st := nullif(a->>'starts_at', '')::timestamptz;
    yt := public.temple_yt_id(coalesce(a->>'youtube', ''));
    if k not in ('yoga', 'meditation', 'bhajan', 'pranayama', 'other') or m not in ('live', 'recorded') then raise exception 'bad_choice'; end if;
    if char_length(g) not between 3 and 60 or char_length(t) not between 3 and 80 or not (public.temple_text_ok(g) and public.temple_text_ok(t)) then raise exception 'bad_text'; end if;
    if yt is null then raise exception 'bad_link'; end if;
    if st is not null and (st < now() - interval '400 days' or st > now() + interval '400 days') then raise exception 'bad_time'; end if;
    if (select count(*) from public.temple_space_programmes where by_phone = v and created_at > now() - interval '1 day') >= 10 then raise exception 'too_often'; end if;
    insert into public.temple_space_programmes(temple_id, by_phone, group_name, kind, title, youtube_id, mode, starts_at)
      values (p_temple, v, g, k, t, yt, m, st) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;
  if p_op = 'end' then
    update public.temple_space_programmes set mode = 'recorded' where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'del' then
    delete from public.temple_space_programmes where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;

revoke all on function public.temple_space_programmes(uuid), public.temple_space_programme_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_space_programmes(uuid) to anon, authenticated, service_role;
grant execute on function public.temple_space_programme_do(text, text, uuid, jsonb) to anon, authenticated, service_role;
