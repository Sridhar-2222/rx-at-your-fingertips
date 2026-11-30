-- Stand Circle in WhatsApp (bot v37; owner, 30 Nov 2026: drivers "keep standing in auto stands for hours" — something the
-- GROUP gets into the habit of, "one looking one from the other … small clicks, small voice notes" → "Extraordinary" →
-- "Yes, please try deploy, and this is all going to be within … Bharose AI Store").
--
-- Additive. Three tables with RLS ON and no policies or grants (no client access at all), and service-role-only functions
-- the bot calls with the sender's WhatsApp number. Only ACTIVE drivers (public.drivers.phone = the number) take part.
--   stand_circles  – an auto stand (4 seeded; drivers may name a new one, max 60).
--   stand_members  – one row per driver number: which stand, "here" until (3 hours after HERE), voice-note window
--                    (5 minutes after STAND), and the stand-choice window (10 minutes).
--   stand_notes    – the stand wall: voice notes (Meta media id re-uploaded by the bot) and shout-outs, gone after 24 hours.
--   stand_intros   – "TALK <name>": one driver asks to chat with another of the same stand; only on the other's YES do both
--                    get each other's WhatsApp link (owner, 30 Nov 2026: "A wants to communicate only to B" → "Yes, go ahead").
-- A stand may keep its own ordinary WhatsApp group link (chat.whatsapp.com only), set by the first member who sends it;
-- only that member can change it. The bot never reads those groups.
-- Nothing about passengers, rides or medicines is stored here.

create table if not exists public.stand_circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 30 and name ~ '[[:alpha:]]'),
  created_by text check (created_by is null or created_by ~ '^[0-9]{6,15}$'),
  group_link text check (group_link is null or group_link ~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]{10,40}$'),
  group_by text check (group_by is null or group_by ~ '^[0-9]{6,15}$'),
  created_at timestamptz not null default now()
);
create unique index if not exists stand_circles_name_key on public.stand_circles (lower(name));

create table if not exists public.stand_members (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  stand_id uuid references public.stand_circles(id) on delete set null,
  here_until timestamptz,
  record_until timestamptz,
  pick_until timestamptz,
  joined_at timestamptz not null default now()
);
create index if not exists stand_members_stand_idx on public.stand_members (stand_id, here_until);

create table if not exists public.stand_notes (
  id uuid primary key default gen_random_uuid(),
  stand_id uuid not null references public.stand_circles(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  kind text not null check (kind in ('voice', 'shout')),
  media_id text check (media_id is null or media_id ~ '^[0-9A-Za-z_-]{1,100}$'),
  to_phone text check (to_phone is null or to_phone ~ '^[0-9]{6,15}$'),
  body text check (body is null or char_length(body) <= 200),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  check ((kind = 'voice' and media_id is not null) or (kind = 'shout' and to_phone is not null and body is not null))
);
create index if not exists stand_notes_stand_idx on public.stand_notes (stand_id, created_at desc);

create table if not exists public.stand_intros (
  id uuid primary key default gen_random_uuid(),
  stand_id uuid not null references public.stand_circles(id) on delete cascade,
  from_phone text not null check (from_phone ~ '^[0-9]{6,15}$'),
  to_phone text not null check (to_phone ~ '^[0-9]{6,15}$' and to_phone <> from_phone),
  status text not null default 'pending' check (status in ('pending', 'yes', 'no')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists stand_intros_to_idx on public.stand_intros (to_phone, status, expires_at);

alter table public.stand_intros enable row level security;
alter table public.stand_circles enable row level security;
alter table public.stand_members enable row level security;
alter table public.stand_notes enable row level security;
revoke all on public.stand_circles, public.stand_members, public.stand_notes, public.stand_intros from public, anon, authenticated;

-- Choice order = created_at (Kothirampur first, as the owner asked to start there).
insert into public.stand_circles (name, created_at) values
  ('Kothirampur', now() - interval '4 seconds'), ('Mankammathota', now() - interval '3 seconds'),
  ('Karimnagar Bus Stand', now() - interval '2 seconds'), ('Tower Circle', now() - interval '1 second')
on conflict do nothing;

-- The driver's first name as the stand sees it.
create or replace function public.stand_driver_name(p_phone text)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(split_part(btrim(coalesce(d.name_te, d.name)), ' ', 1), ''), 'Driver')
  from public.drivers d where d.phone = p_phone and d.active limit 1
$$;

-- Who am I in the circle: driver or not, my stand, the 4 seeded/oldest stands to choose from, and the open windows.
create or replace function public.stand_me_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.stand_members; s public.stand_circles;
begin
  if not exists (select 1 from public.drivers d where d.phone = p_phone and d.active) then
    return jsonb_build_object('driver', false);
  end if;
  delete from public.stand_notes where expires_at < now();
  select * into m from public.stand_members where phone = p_phone;
  if m.stand_id is not null then select * into s from public.stand_circles where id = m.stand_id; end if;
  return jsonb_build_object(
    'driver', true,
    'name', public.stand_driver_name(p_phone),
    'stand', case when s.id is null then null else jsonb_build_object('id', s.id, 'name', s.name, 'group_link', s.group_link) end,
    'picking', coalesce(m.pick_until > now(), false),
    'recording', coalesce(m.record_until > now(), false),
    'choices', (select coalesce(jsonb_agg(c.name order by c.created_at, c.name), '[]'::jsonb)
                  from (select name, created_at from public.stand_circles order by created_at, name limit 4) c));
end $$;

-- Open the 10-minute stand choice (numbers 1–4 then belong to the circle).
create or replace function public.stand_ask_svc(p_phone text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.drivers d where d.phone = p_phone and d.active) then raise exception 'not_driver'; end if;
  insert into public.stand_members (phone, pick_until) values (p_phone, now() + interval '10 minutes')
  on conflict (phone) do update set pick_until = excluded.pick_until;
end $$;

-- Join a stand by its number in the choice list (p_pick 1–4) or by name (an existing one, else a new one).
create or replace function public.stand_join_svc(p_phone text, p_pick int, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.stand_circles; nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if not exists (select 1 from public.drivers d where d.phone = p_phone and d.active) then raise exception 'not_driver'; end if;
  if p_pick is not null then
    select c.* into s from public.stand_circles c order by c.created_at, c.name offset greatest(p_pick - 1, 0) limit 1;
    if s.id is null or p_pick < 1 or p_pick > 4 then return jsonb_build_object('ok', false, 'reason', 'bad_pick'); end if;
  else
    if char_length(nm) < 3 or char_length(nm) > 30 or nm !~ '[[:alpha:]]' then return jsonb_build_object('ok', false, 'reason', 'bad_name'); end if;
    select * into s from public.stand_circles where lower(name) = lower(nm);
    if s.id is null then
      if (select count(*) from public.stand_circles) >= 60 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
      insert into public.stand_circles (name, created_by) values (nm, p_phone) returning * into s;
    end if;
  end if;
  insert into public.stand_members (phone, stand_id, pick_until) values (p_phone, s.id, null)
  on conflict (phone) do update set stand_id = excluded.stand_id, pick_until = null, here_until = null, record_until = null;
  return jsonb_build_object('ok', true, 'stand', s.name);
end $$;

-- Who is at my stand now (HERE in the last 3 hours), newest first, max 20; plus today's wall count.
create or replace function public.stand_who_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  select stand_id into sid from public.stand_members where phone = p_phone;
  if sid is null then return jsonb_build_object('ok', false, 'reason', 'no_stand'); end if;
  return jsonb_build_object('ok', true,
    'stand', (select name from public.stand_circles where id = sid),
    'here', (select coalesce(jsonb_agg(jsonb_build_object('name', public.stand_driver_name(x.phone), 'me', x.phone = p_phone,
                     'mins', greatest(0, floor(extract(epoch from (now() - (x.here_until - interval '3 hours'))) / 60))::int)
                     order by x.here_until desc), '[]'::jsonb)
               from (select phone, here_until from public.stand_members
                      where stand_id = sid and here_until > now() order by here_until desc limit 20) x),
    'notes', (select count(*) from public.stand_notes where stand_id = sid and expires_at > now()));
end $$;

-- HERE: I'm at the stand for the next 3 hours (LEAVE clears it). Returns the same as stand_who_svc.
create or replace function public.stand_here_svc(p_phone text, p_here boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update public.stand_members set here_until = case when p_here then now() + interval '3 hours' else null end
   where phone = p_phone and stand_id is not null;
  return public.stand_who_svc(p_phone);
end $$;

-- STAND: open the 5-minute window for my next voice note.
create or replace function public.stand_record_svc(p_phone text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.stand_members set record_until = now() + interval '5 minutes' where phone = p_phone and stand_id is not null;
end $$;

-- Is my voice-note window open (the bot keeps the audio instead of hearing it as words)?
create or replace function public.stand_recording_svc(p_phone text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.stand_members m join public.drivers d on d.phone = m.phone and d.active
                  where m.phone = p_phone and m.stand_id is not null and m.record_until > now())
$$;

-- Put my kept voice note on the wall (window must be open; closes it). Max 20 notes per driver per day.
create or replace function public.stand_note_svc(p_phone text, p_media_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.stand_members; nid uuid;
begin
  select * into m from public.stand_members where phone = p_phone for update;
  if m.stand_id is null or m.record_until is null or m.record_until < now() - interval '2 minutes' then
    return jsonb_build_object('ok', false, 'reason', 'not_recording');
  end if;
  if (select count(*) from public.stand_notes where phone = p_phone and created_at > now() - interval '24 hours') >= 20 then
    update public.stand_members set record_until = null where phone = p_phone;
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  insert into public.stand_notes (stand_id, phone, kind, media_id) values (m.stand_id, p_phone, 'voice', p_media_id) returning id into nid;
  update public.stand_members set record_until = null where phone = p_phone;
  return jsonb_build_object('ok', true, 'id', nid, 'stand', (select name from public.stand_circles where id = m.stand_id));
end $$;

-- Was this note just saved by me (the bot's own CIRCLE_SAVED:<id> word cannot be faked into a false reply)?
create or replace function public.stand_saved_svc(p_phone text, p_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select c.name from public.stand_notes n join public.stand_circles c on c.id = n.stand_id
   where n.id = p_id and n.phone = p_phone and n.kind = 'voice' and n.created_at > now() - interval '5 minutes'
$$;

-- The wall: the latest 5 notes and shout-outs of my stand from the last 24 hours, oldest of them first.
create or replace function public.stand_wall_svc(p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  select stand_id into sid from public.stand_members where phone = p_phone;
  if sid is null then return jsonb_build_object('ok', false, 'reason', 'no_stand'); end if;
  delete from public.stand_notes where expires_at < now();
  return jsonb_build_object('ok', true,
    'stand', (select name from public.stand_circles where id = sid),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('kind', x.kind, 'name', public.stand_driver_name(x.phone),
                       'to', case when x.to_phone is null then null else public.stand_driver_name(x.to_phone) end,
                       'body', x.body, 'media_id', x.media_id, 'me', x.phone = p_phone,
                       'at', to_char(x.created_at at time zone 'Asia/Kolkata', 'HH12:MI am')) order by x.created_at), '[]'::jsonb)
                from (select * from public.stand_notes where stand_id = sid and expires_at > now()
                       order by created_at desc limit 5) x));
end $$;

-- Members of a stand (other than me) whose first name or name starts with q: how many, and one phone.
create or replace function public.stand_match(p_stand uuid, p_phone text, q text)
returns table(k int, tp text) language sql stable security definer set search_path = public as $$
  select count(*)::int, min(m.phone) from public.stand_members m join public.drivers d on d.phone = m.phone and d.active
   where m.stand_id = p_stand and m.phone <> p_phone and char_length(q) >= 2
     and (lower(public.stand_driver_name(m.phone)) like lower(q) || '%' or lower(d.name) like lower(q) || '%')
$$;

-- SHOUT <name> <words>: thank a driver of my stand. The name must match exactly one other member (first name, any case,
-- or its start). Max 10 shout-outs per driver per day.
create or replace function public.stand_shout_svc(p_phone text, p_to text, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sid uuid; k int; tp text; tn text; b text := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g'));
  q text := lower(btrim(coalesce(p_to, '')));
begin
  select stand_id into sid from public.stand_members where phone = p_phone;
  if sid is null then return jsonb_build_object('ok', false, 'reason', 'no_stand'); end if;
  if char_length(q) < 2 then return jsonb_build_object('ok', false, 'reason', 'no_name'); end if;
  if (select count(*) from public.stand_notes where phone = p_phone and kind = 'shout' and created_at > now() - interval '24 hours') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  select x.k, x.tp into k, tp from public.stand_match(sid, p_phone, q) x;
  if k = 0 then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if k > 1 then return jsonb_build_object('ok', false, 'reason', 'many'); end if;
  tn := public.stand_driver_name(tp);
  insert into public.stand_notes (stand_id, phone, kind, to_phone, body)
  values (sid, p_phone, 'shout', tp, left(coalesce(nullif(b, ''), '🙏'), 200));
  return jsonb_build_object('ok', true, 'to_phone', tp, 'to_name', tn, 'from_name', public.stand_driver_name(p_phone),
    'stand', (select name from public.stand_circles where id = sid), 'body', left(coalesce(nullif(b, ''), '🙏'), 200));
end $$;

-- TALK <name>: ask a driver of my stand to chat. One open ask per pair; max 10 asks per day.
create or replace function public.stand_talk_svc(p_phone text, p_to text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sid uuid; k int; tp text; iid uuid;
begin
  select stand_id into sid from public.stand_members where phone = p_phone;
  if sid is null then return jsonb_build_object('ok', false, 'reason', 'no_stand'); end if;
  select x.k, x.tp into k, tp from public.stand_match(sid, p_phone, btrim(coalesce(p_to, ''))) x;
  if k = 0 then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if k > 1 then return jsonb_build_object('ok', false, 'reason', 'many'); end if;
  if exists (select 1 from public.stand_intros where from_phone = p_phone and to_phone = tp and status = 'pending' and expires_at > now()) then
    return jsonb_build_object('ok', false, 'reason', 'waiting', 'to_name', public.stand_driver_name(tp));
  end if;
  if (select count(*) from public.stand_intros where from_phone = p_phone and created_at > now() - interval '24 hours') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  insert into public.stand_intros (stand_id, from_phone, to_phone) values (sid, p_phone, tp) returning id into iid;
  return jsonb_build_object('ok', true, 'id', iid, 'to_phone', tp, 'to_name', public.stand_driver_name(tp),
    'from_name', public.stand_driver_name(p_phone), 'stand', (select name from public.stand_circles where id = sid));
end $$;

-- YES / NO to a chat ask made TO me. Phones are returned only on YES.
create or replace function public.stand_talk_answer_svc(p_phone text, p_id uuid, p_yes boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.stand_intros;
begin
  select * into i from public.stand_intros where id = p_id and to_phone = p_phone for update;
  if i.id is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if i.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'answered'); end if;
  if i.expires_at < now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  update public.stand_intros set status = case when p_yes then 'yes' else 'no' end where id = i.id;
  return jsonb_build_object('ok', true, 'yes', p_yes, 'from_name', public.stand_driver_name(i.from_phone),
    'to_name', public.stand_driver_name(i.to_phone), 'from_phone', i.from_phone,
    'to_phone', case when p_yes then i.to_phone else null end);
end $$;

-- Open chat asks made to me (max 3, newest first), shown when I open the circle.
create or replace function public.stand_talk_pending_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'from_name', public.stand_driver_name(x.from_phone)) order by x.created_at desc), '[]'::jsonb)
  from (select id, from_phone, created_at from public.stand_intros
         where to_phone = p_phone and status = 'pending' and expires_at > now() order by created_at desc limit 3) x
$$;

-- GROUP <chat.whatsapp.com link>: set my stand's WhatsApp group link (first member to set it; then only they can change it).
create or replace function public.stand_group_svc(p_phone text, p_link text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare sid uuid; c public.stand_circles; l text := btrim(coalesce(p_link, ''));
begin
  select stand_id into sid from public.stand_members where phone = p_phone;
  if sid is null then return jsonb_build_object('ok', false, 'reason', 'no_stand'); end if;
  if l !~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]{10,40}$' then return jsonb_build_object('ok', false, 'reason', 'bad_link'); end if;
  select * into c from public.stand_circles where id = sid for update;
  if c.group_by is not null and c.group_by <> p_phone then return jsonb_build_object('ok', false, 'reason', 'not_yours', 'by', public.stand_driver_name(c.group_by)); end if;
  update public.stand_circles set group_link = l, group_by = p_phone where id = sid;
  return jsonb_build_object('ok', true, 'stand', c.name);
end $$;

revoke all on function public.stand_driver_name(text), public.stand_me_svc(text), public.stand_ask_svc(text),
  public.stand_join_svc(text, int, text), public.stand_who_svc(text), public.stand_here_svc(text, boolean),
  public.stand_record_svc(text), public.stand_recording_svc(text), public.stand_note_svc(text, text),
  public.stand_saved_svc(text, uuid), public.stand_wall_svc(text), public.stand_shout_svc(text, text, text),
  public.stand_match(uuid, text, text), public.stand_talk_svc(text, text), public.stand_talk_answer_svc(text, uuid, boolean),
  public.stand_talk_pending_svc(text), public.stand_group_svc(text, text)
  from public, anon, authenticated;
grant execute on function public.stand_driver_name(text), public.stand_me_svc(text), public.stand_ask_svc(text),
  public.stand_join_svc(text, int, text), public.stand_who_svc(text), public.stand_here_svc(text, boolean),
  public.stand_record_svc(text), public.stand_recording_svc(text), public.stand_note_svc(text, text),
  public.stand_saved_svc(text, uuid), public.stand_wall_svc(text), public.stand_shout_svc(text, text, text),
  public.stand_match(uuid, text, text), public.stand_talk_svc(text, text), public.stand_talk_answer_svc(text, uuid, boolean),
  public.stand_talk_pending_svc(text), public.stand_group_svc(text, text)
  to service_role;
