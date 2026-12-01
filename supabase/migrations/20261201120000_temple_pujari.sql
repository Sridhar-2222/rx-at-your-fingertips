-- Temple Doorway: Pujari role (v54). Additive. A Pujari keeps one temple's details, daily seva times and festival
-- announcements. The person who added the temple is its owner and approves Pujaris (one tap in WhatsApp). Everything is
-- server-only like the other temple_* tables (RLS on, no client grants); the Temple screen reaches it only through the
-- token functions at the bottom. Private service repo: Sridhar-2222/temple-doorway (same file in db/migrations/).

create table if not exists public.temple_pujaris (
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'removed')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  primary key (temple_id, phone_e164)
);
create index if not exists temple_pujaris_phone on public.temple_pujaris (phone_e164, status);

create table if not exists public.temple_sevas (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  at_time text not null check (at_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  name text not null check (char_length(name) between 2 and 40),
  created_at timestamptz not null default now()
);
create index if not exists temple_sevas_temple on public.temple_sevas (temple_id, at_time);

create table if not exists public.temple_announcements (
  id bigint generated always as identity primary key,
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  by_phone text not null,
  body text not null check (char_length(body) between 5 and 300),
  sent_to int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists temple_announcements_temple on public.temple_announcements (temple_id, created_at desc);

alter table public.temple_pujaris enable row level security;
alter table public.temple_sevas enable row level security;
alter table public.temple_announcements enable row level security;
revoke all on public.temple_pujaris, public.temple_sevas, public.temple_announcements from anon, authenticated;
grant all on public.temple_pujaris, public.temple_sevas, public.temple_announcements to service_role;

alter table public.temple_outbox drop constraint if exists temple_outbox_kind_check;
alter table public.temple_outbox add constraint temple_outbox_kind_check check (kind in ('note', 'live', 'announce'));

-- One private entry point for every Pujari action. p_phone is trusted here: the bot passes the WhatsApp sender, the
-- screen wrappers below pass the phone of a signed-in token. Only service_role may call this directly.
create or replace function public.temple_pj_do(p_phone text, p_op text, p_temple uuid default null, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare t public.temple_temples; ok boolean; r jsonb; n int; nm text; tm text; ids uuid;
  a jsonb := coalesce(p_args, '{}'::jsonb);
begin
  if p_phone is null or p_phone !~ '^[0-9]{6,15}$' then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.temple_bot_users where phone_e164 = p_phone) then raise exception 'not_signed_in'; end if;
  nm := (select display_name from public.temple_bot_users where phone_e164 = p_phone);

  if p_op = 'mine' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'town', x.town, 'owner', x.added_by = p_phone) order by x.name)
      from public.temple_temples x where not x.hidden and (x.added_by = p_phone
        or exists (select 1 from public.temple_pujaris p where p.temple_id = x.id and p.phone_e164 = p_phone and p.status = 'approved'))), '[]'::jsonb);
  end if;
  if p_op = 'pending' then
    return coalesce((select jsonb_agg(jsonb_build_object('temple', x.id, 'temple_name', x.name, 'pujari', p.phone_e164,
        'name', coalesce(u.display_name, '—')) order by p.requested_at)
      from public.temple_pujaris p join public.temple_temples x on x.id = p.temple_id
      left join public.temple_bot_users u on u.phone_e164 = p.phone_e164
      where x.added_by = p_phone and p.status = 'pending'), '[]'::jsonb);
  end if;

  select * into t from public.temple_temples where id = p_temple and not hidden;
  if t.id is null then raise exception 'no_temple'; end if;

  if p_op = 'request' then
    if t.added_by = p_phone then return jsonb_build_object('result', 'owner'); end if;
    select status into tm from public.temple_pujaris where temple_id = t.id and phone_e164 = p_phone;
    if tm = 'approved' then return jsonb_build_object('result', 'approved'); end if;
    if tm = 'removed' then raise exception 'not_allowed'; end if;
    if (select count(*) from public.temple_pujaris where phone_e164 = p_phone and status = 'pending') >= 3 then raise exception 'too_many'; end if;
    insert into public.temple_pujaris(temple_id, phone_e164) values (t.id, p_phone) on conflict do nothing;
    insert into public.temple_outbox(to_phone, body, kind) values (t.added_by,
      left(format('🛕 %s wants to be Pujari of %s. Open TEMPLE → PUJARI to approve.' || E'\n' || '%s ని పూజారిగా చేర్చాలా? TEMPLE → PUJARI లో ఆమోదించండి.', coalesce(nm, '+' || p_phone), t.name, t.name), 1000), 'note');
    return jsonb_build_object('result', 'pending');
  end if;

  if p_op = 'decide' then
    if t.added_by <> p_phone then raise exception 'not_owner'; end if;
    update public.temple_pujaris set status = case when (a->>'ok')::boolean then 'approved' else 'removed' end, decided_at = now()
      where temple_id = t.id and phone_e164 = a->>'pujari' and status in ('pending', 'approved');
    get diagnostics n = row_count;
    if n = 0 then raise exception 'no_request'; end if;
    insert into public.temple_outbox(to_phone, body, kind) select a->>'pujari',
      case when (a->>'ok')::boolean then format('🙏 You are now Pujari of %s. Send PUJARI to begin.' || E'\n' || 'మీరు ఇప్పుడు %s పూజారి. PUJARI పంపండి.', t.name, t.name)
        else format('Your Pujari request for %s was not approved.' || E'\n' || '%s పూజారి అభ్యర్థన ఆమోదించబడలేదు.', t.name, t.name) end, 'note'
      where exists (select 1 from public.temple_bot_users where phone_e164 = a->>'pujari');
    return jsonb_build_object('result', case when (a->>'ok')::boolean then 'approved' else 'removed' end);
  end if;

  -- everything below needs the owner or an approved Pujari
  ok := t.added_by = p_phone or exists (select 1 from public.temple_pujaris p where p.temple_id = t.id and p.phone_e164 = p_phone and p.status = 'approved');
  if not ok then raise exception 'not_pujari'; end if;

  if p_op = 'home' then
    return jsonb_build_object('temple', jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'about', t.about,
        'timings', t.timings, 'festivals', t.festivals, 'owner', t.added_by = p_phone),
      'sevas', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'at', s.at_time, 'name', s.name) order by s.at_time, s.created_at)
        from public.temple_sevas s where s.temple_id = t.id), '[]'::jsonb),
      'devotees', (select count(distinct i.phone_e164) from public.temple_invites i join public.temple_events e on e.id = i.event_id where e.temple_id = t.id),
      'pujaris', (select count(*) from public.temple_pujaris p where p.temple_id = t.id and p.status = 'approved'),
      'announced', (select max(created_at) from public.temple_announcements where temple_id = t.id),
      'live', coalesce((select jsonb_agg(public.temple_event_json(e, true)) from public.temple_events e
        where e.temple_id = t.id and e.status = 'live' and e.expires_at > now() and e.is_public), '[]'::jsonb));
  end if;

  if p_op = 'seva_add' then
    if not (a->>'at' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') or not public.temple_text_ok(a->>'name') or char_length(btrim(coalesce(a->>'name', ''))) not between 2 and 40
      then raise exception 'bad_seva'; end if;
    if (select count(*) from public.temple_sevas where temple_id = t.id) >= 20 then raise exception 'too_many'; end if;
    insert into public.temple_sevas(temple_id, at_time, name) values (t.id, a->>'at', btrim(a->>'name')) returning id into ids;
    return jsonb_build_object('id', ids);
  end if;
  if p_op = 'seva_del' then
    delete from public.temple_sevas where id = (a->>'id')::uuid and temple_id = t.id;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'info' then
    if not (public.temple_text_ok(a->>'deity') and public.temple_text_ok(a->>'about') and public.temple_text_ok(a->>'timings') and public.temple_text_ok(a->>'festivals'))
      then raise exception 'no_links_or_phones'; end if;
    update public.temple_temples set deity = nullif(btrim(coalesce(a->>'deity', '')), ''), about = nullif(btrim(coalesce(a->>'about', '')), ''),
      timings = nullif(btrim(coalesce(a->>'timings', '')), ''), festivals = nullif(btrim(coalesce(a->>'festivals', '')), ''), updated_at = now()
      where id = t.id;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'announce' then
    tm := btrim(coalesce(a->>'body', ''));
    if char_length(tm) not between 5 and 300 or not public.temple_text_ok(tm) then raise exception 'bad_text'; end if;
    if (select count(*) from public.temple_announcements where temple_id = t.id and created_at > now() - interval '1 day') >= 3 then raise exception 'too_often'; end if;
    insert into public.temple_outbox(to_phone, body, kind)
      select d.phone_e164, left(format('🛕 %s' || E'\n' || '%s' || E'\n' || '— %s', t.name, tm, coalesce(nm, 'Pujari')), 1000), 'announce'
      from (select distinct i.phone_e164 from public.temple_invites i join public.temple_events e on e.id = i.event_id
            where e.temple_id = t.id and i.phone_e164 <> p_phone limit 100) d;
    get diagnostics n = row_count;
    insert into public.temple_announcements(temple_id, by_phone, body, sent_to) values (t.id, p_phone, tm, n);
    return jsonb_build_object('sent', n);
  end if;

  raise exception 'bad_op';
end $$;

-- Temple screen: the same actions for a signed-in token.
create or replace function public.temple_web_pj(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token);
begin
  return jsonb_build_object('mine', public.temple_pj_do(v, 'mine'), 'pending', public.temple_pj_do(v, 'pending'));
end $$;

create or replace function public.temple_web_pj_do(p_token text, p_op text, p_temple uuid default null, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token);
begin
  if p_op not in ('request', 'decide', 'home', 'seva_add', 'seva_del', 'info', 'announce') then raise exception 'bad_op'; end if;
  return public.temple_pj_do(v, p_op, p_temple, p_args);
end $$;

revoke all on function public.temple_pj_do(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.temple_pj_do(text, text, uuid, jsonb) to service_role;
revoke all on function public.temple_web_pj(text), public.temple_web_pj_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_web_pj(text), public.temple_web_pj_do(text, text, uuid, jsonb) to anon, authenticated;
