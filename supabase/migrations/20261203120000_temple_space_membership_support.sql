-- Sanatana AI — membership, support and temple stories (3 Dec 2026, owner OK in chat). ADDITIVE ONLY.
-- Rollback (nothing else depends on it):
--   drop function if exists public.temple_space_do(text, text, uuid, jsonb);
--   alter function public.temple_space_do_v1(text, text, uuid, jsonb) rename to temple_space_do;
--   grant execute on function public.temple_space_do(text, text, uuid, jsonb) to anon, authenticated;
--   (re-run the temple_space_public definition from 20261202170000 to drop the 'stories'/'photos' keys)
--   drop table public.temple_space_members, public.temple_space_complaints, public.temple_space_story;
--   alter table public.temple_space_media drop column rights, drop column area;
-- Membership: 100 free days counted from the first time a signed-in person opens Sanatana AI; a one-time INR 100 lifetime
-- membership afterwards, for basic services only. NO payment is collected or recorded by this migration: lifetime_at can only
-- be set by the service role after the owner approves payments. Complaints: one central queue with a reference number;
-- no phone numbers or links in any text (temple_text_ok); error reports carry only the page name and a short message.
-- Temple stories: verified history (needs a source note) and local legends (sthala purana) are stored and shown separately.

create table if not exists public.temple_space_members (
  phone_e164 text primary key references public.temple_bot_users(phone_e164) on delete cascade,
  started_at timestamptz not null default now(),
  lifetime_at timestamptz
);
create table if not exists public.temple_space_complaints (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('SC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  kind text not null check (kind in ('complaint', 'support', 'error')),
  page text check (page is null or char_length(page) <= 60),
  body text not null check (char_length(body) between 5 and 400),
  status text not null default 'open' check (status in ('open', 'working', 'done')),
  github_issue text check (github_issue is null or github_issue ~ '^[0-9]{1,6}$'),
  created_at timestamptz not null default now()
);
create index if not exists temple_space_complaints_queue on public.temple_space_complaints (status, created_at desc);
create table if not exists public.temple_space_story (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  kind text not null check (kind in ('history', 'legend')),
  body text not null check (char_length(body) between 10 and 600),
  source text check (source is null or char_length(source) between 3 and 120),
  by_phone text not null,
  created_at timestamptz not null default now(),
  check (kind = 'legend' or source is not null)
);
create index if not exists temple_space_story_temple on public.temple_space_story (temple_id, kind, created_at);
alter table public.temple_space_media add column if not exists rights text check (rights is null or rights in ('own', 'permission'));
alter table public.temple_space_media add column if not exists area text not null default 'devotee' check (area in ('devotee', 'temple'));

alter table public.temple_space_members enable row level security;
alter table public.temple_space_complaints enable row level security;
alter table public.temple_space_story enable row level security;
revoke all on public.temple_space_members, public.temple_space_complaints, public.temple_space_story from anon, authenticated;
grant all on public.temple_space_members, public.temple_space_complaints, public.temple_space_story to service_role;


-- Public view again, now with the temple's stories and temple photos (same grants as before).
create or replace function public.temple_space_public(p_temple uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'temple', (select jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'about', t.about,
        'timings', t.timings, 'festivals', t.festivals) from public.temple_temples t where t.id = p_temple and not t.hidden),
    'sevas', case when p_temple is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'at', s.at_time, 'name', s.name) order by s.at_time, s.created_at)
        from public.temple_sevas s where s.temple_id = p_temple), '[]'::jsonb) end,
    'posts', coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
        select jsonb_build_object('id', p.id, 'kind', p.kind, 'sub', p.sub, 'title', p.title, 'body', p.body, 'place', p.place,
            'starts_at', p.starts_at, 'temple', p.temple_id, 'temple_name', t.name, 'going', (select count(*) from public.temple_space_rsvp r where r.post_id = p.id),
            'created_at', p.created_at) x
          from public.temple_space_posts p join public.temple_temples t on t.id = p.temple_id
          where p.status = 'published' and not t.hidden and (p_temple is null or p.temple_id = p_temple)
            and ((p.kind = 'special' and (p.starts_at is null or p.starts_at > now() - interval '1 day')) or (p.kind = 'notice' and p.created_at > now() - interval '30 days'))
          order by p.created_at desc limit 60) s), '[]'::jsonb),
    'live', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.updated_at desc) from public.temple_events e
        where e.is_public and e.status = 'live' and e.expires_at > now() and (p_temple is null or e.temple_id = p_temple)
          and e.id in (select y.id from public.temple_events y where y.is_public and y.status = 'live' and y.expires_at > now() and (p_temple is null or y.temple_id = p_temple) order by y.updated_at desc limit 10)), '[]'::jsonb),
    'media', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'caption', m.caption, 'youtube_id', m.youtube_id, 'temple', m.temple_id, 'temple_name', t.name) order by m.created_at desc)
        from (select * from public.temple_space_media where status = 'approved' and (p_temple is null or temple_id = p_temple) order by created_at desc limit 24) m
        join public.temple_temples t on t.id = m.temple_id where not t.hidden), '[]'::jsonb),
    'stories', case when p_temple is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', st.id, 'kind', st.kind, 'body', st.body, 'source', st.source) order by st.kind, st.created_at)
        from public.temple_space_story st where st.temple_id = p_temple), '[]'::jsonb) end,
    'photos', case when p_temple is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'caption', m.caption, 'rights', m.rights) order by m.created_at desc)
        from (select * from public.temple_space_media where temple_id = p_temple and status = 'approved' and area = 'temple' and kind = 'photo' order by created_at desc limit 12) m), '[]'::jsonb) end);
$$;

-- The old token function keeps working underneath; the new one with the same name adds the new operations and passes
-- every other operation straight down. The old one is no longer callable by clients.
alter function public.temple_space_do(text, text, uuid, jsonb) rename to temple_space_do_v1;
revoke all on function public.temple_space_do_v1(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.temple_space_do_v1(text, text, uuid, jsonb) to service_role;

create or replace function public.temple_space_do(p_token text, p_op text, p_temple uuid default null, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); m public.temple_space_members; b text; k text; pg text; src text; r jsonb; mid uuid;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;

  if p_op = 'member' then
    insert into public.temple_space_members(phone_e164) values (v) on conflict do nothing;
    select * into m from public.temple_space_members where phone_e164 = v;
    return jsonb_build_object('started_at', m.started_at, 'demo_ends_at', m.started_at + interval '100 days',
      'days_left', greatest(0, ceil(extract(epoch from (m.started_at + interval '100 days' - now())) / 86400)::int),
      'lifetime', m.lifetime_at is not null,
      'status', case when m.lifetime_at is not null then 'lifetime' when now() < m.started_at + interval '100 days' then 'demo' else 'demo_ended' end,
      'payments_open', false);
  end if;

  if p_op = 'complaint_add' then
    k := a->>'kind'; b := nullif(btrim(coalesce(a->>'body', '')), ''); pg := nullif(btrim(coalesce(a->>'page', '')), '');
    if k not in ('complaint', 'support', 'error') or b is null or char_length(b) not between 5 and 400
       or not public.temple_text_ok(b) or not public.temple_text_ok(pg) or char_length(coalesce(pg, '')) > 60 then raise exception 'bad_text'; end if;
    if (select count(*) from public.temple_space_complaints where phone_e164 = v and created_at > now() - interval '1 day') >= 10 then raise exception 'too_often'; end if;
    insert into public.temple_space_complaints(phone_e164, kind, page, body) values (v, k, pg, b) returning jsonb_build_object('ref', ref, 'status', status) into r;
    return r;
  end if;
  if p_op = 'complaint_mine' then
    return coalesce((select jsonb_agg(jsonb_build_object('ref', c.ref, 'kind', c.kind, 'body', c.body, 'status', c.status, 'created_at', c.created_at) order by c.created_at desc)
      from (select * from public.temple_space_complaints where phone_e164 = v order by created_at desc limit 20) c), '[]'::jsonb);
  end if;

  if p_op = 'story_add' or p_op = 'story_del' then
    if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;
    if p_op = 'story_del' then
      delete from public.temple_space_story where id = (a->>'id')::uuid and temple_id = p_temple;
      return jsonb_build_object('ok', true);
    end if;
    k := a->>'kind'; b := nullif(btrim(coalesce(a->>'body', '')), ''); src := nullif(btrim(coalesce(a->>'source', '')), '');
    if k not in ('history', 'legend') or b is null or char_length(b) not between 10 and 600 or not public.temple_text_ok(b) or not public.temple_text_ok(src)
       or char_length(coalesce(src, '')) > 120 or (k = 'history' and (src is null or char_length(src) < 3)) then raise exception 'bad_text'; end if;
    if (select count(*) from public.temple_space_story where temple_id = p_temple) >= 20 then raise exception 'too_many'; end if;
    insert into public.temple_space_story(temple_id, kind, body, source, by_phone) values (p_temple, k, b, case when k = 'history' then src end, v) returning id into mid;
    return jsonb_build_object('id', mid);
  end if;

  -- A Pujari uploading a temple photo must say it is theirs or that they have permission to use it.
  if p_op = 'media_add' and (a->>'kind') = 'photo' and public.temple_space_admin(v, p_temple) and coalesce(a->>'area', '') = 'temple' then
    if coalesce(a->>'rights', '') not in ('own', 'permission') then raise exception 'rights_needed'; end if;
    r := public.temple_space_do_v1(p_token, p_op, p_temple, a);
    update public.temple_space_media set area = 'temple', rights = a->>'rights' where id = (r->>'id')::uuid and temple_id = p_temple;
    return r;
  end if;

  return public.temple_space_do_v1(p_token, p_op, p_temple, a);
end $$;

revoke all on function public.temple_space_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_space_do(text, text, uuid, jsonb) to anon, authenticated;
