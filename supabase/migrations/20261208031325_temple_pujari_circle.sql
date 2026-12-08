-- Sanatani AI · Pujari's devotee circle (🟤 SX, 8 Dec 2026). ADDITIVE ONLY; nothing existing is redefined.
-- Owner, 8 Dec 2026: "make it Pujari centric now, the whole plan, with circles" → "Both" (devotee circles + bug circles)
-- → "Plan, then build on a branch". LIVE 8 Dec 2026 (ledger 20261208031325) on owner "Apply the migration, merge and publish", after a rolled-back live dry run.
-- Decisions:
--   * A devotee joins the circle of a temple (its Pujari). Joining is the devotee's own choice; leaving is one tap.
--   * The Pujari (temple_space_admin) sees how many are in the circle, how many joined in the last 7 days and their
--     display names. Never phone numbers: contact still goes only through the existing help/booking paths.
--   * A devotee may be in at most 20 circles. Hidden temples drop out of every list.
--   * Visitors see only the count (temple_space_circle_public). Everything else needs the Temple Doorway device key.
--   * This circle is the temple's. It does not replace the consultant circle (sc_*) or groups (gr_*); see
--     docs/workspace/overlaps.md item 18 (one circle model is still for the owner to decide).
-- Rollback (nothing else depends on it):
--   drop function if exists public.temple_space_circle_public(uuid), public.temple_space_circle_do(text, text, uuid);
--   drop table if exists public.temple_space_circle;

create table if not exists public.temple_space_circle (
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (temple_id, phone_e164)
);
create index if not exists temple_space_circle_phone on public.temple_space_circle (phone_e164, joined_at desc);

alter table public.temple_space_circle enable row level security;
revoke all on public.temple_space_circle from anon, authenticated;
grant all on public.temple_space_circle to service_role;

-- Public: only the number of devotees in a temple's circle (0 for a hidden or unknown temple).
create or replace function public.temple_space_circle_public(p_temple uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.temple_space_circle c join public.temple_temples t on t.id = c.temple_id
  where c.temple_id = p_temple and not t.hidden;
$$;

-- Signed-in (device key): mine / status / join / leave for devotees, members for the temple's Pujari.
create or replace function public.temple_space_circle_do(p_token text, p_op text, p_temple uuid default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token);
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;

  if p_op = 'mine' then
    -- My circles, newest first: temple, members, live darshan now, and the next special programme or latest notice.
    return coalesce((select jsonb_agg(x order by x->>'joined_at' desc) from (
      select jsonb_build_object(
        'id', t.id, 'name', t.name, 'town', t.town, 'joined_at', c.joined_at,
        'members', (select count(*) from public.temple_space_circle m where m.temple_id = t.id),
        'live', (select count(*) from public.temple_events e where e.temple_id = t.id and e.is_public and e.status = 'live' and e.expires_at > now()),
        'next', (select jsonb_build_object('title', p.title, 'kind', p.kind, 'starts_at', p.starts_at)
                 from public.temple_space_posts p where p.temple_id = t.id and p.status = 'published'
                   and (p.starts_at is null or p.starts_at > now() - interval '6 hours')
                 order by (p.starts_at is null), p.starts_at, p.created_at desc limit 1),
        'pujari', public.temple_space_admin(v, t.id)) x
      from public.temple_space_circle c join public.temple_temples t on t.id = c.temple_id
      where c.phone_e164 = v and not t.hidden) s), '[]'::jsonb);
  end if;

  if not exists (select 1 from public.temple_temples where id = p_temple and not hidden) then raise exception 'no_temple'; end if;

  if p_op = 'status' then
    return jsonb_build_object('in', exists (select 1 from public.temple_space_circle where temple_id = p_temple and phone_e164 = v),
      'members', public.temple_space_circle_public(p_temple), 'pujari', public.temple_space_admin(v, p_temple));
  end if;

  if p_op = 'join' then
    if not exists (select 1 from public.temple_space_circle where temple_id = p_temple and phone_e164 = v)
       and (select count(*) from public.temple_space_circle where phone_e164 = v) >= 20 then
      raise exception 'too_many';
    end if;
    insert into public.temple_space_circle(temple_id, phone_e164) values (p_temple, v) on conflict do nothing;
    return jsonb_build_object('ok', true, 'members', public.temple_space_circle_public(p_temple));
  end if;

  if p_op = 'leave' then
    delete from public.temple_space_circle where temple_id = p_temple and phone_e164 = v;
    return jsonb_build_object('ok', true, 'members', public.temple_space_circle_public(p_temple));
  end if;

  if p_op = 'members' then
    if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;
    return jsonb_build_object(
      'count', public.temple_space_circle_public(p_temple),
      'week', (select count(*) from public.temple_space_circle where temple_id = p_temple and joined_at > now() - interval '7 days'),
      'names', coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(nullif(btrim(u.display_name), ''), 'భక్తులు'), 'joined_at', s.joined_at)
                 order by s.joined_at desc)
               from (select * from public.temple_space_circle where temple_id = p_temple order by joined_at desc limit 200) s
               join public.temple_bot_users u on u.phone_e164 = s.phone_e164), '[]'::jsonb));
  end if;

  raise exception 'bad_op';
end;
$$;

revoke all on function public.temple_space_circle_public(uuid), public.temple_space_circle_do(text, text, uuid) from public;
grant execute on function public.temple_space_circle_public(uuid), public.temple_space_circle_do(text, text, uuid) to anon, authenticated, service_role;
