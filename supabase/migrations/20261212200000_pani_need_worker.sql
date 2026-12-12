-- పనివారు కావాలి (owner, 12 Dec 2026: "Yes, build v120"; v122 "నాకు తోటమాలి కావాలి … the same jobs"): someone who needs a worker names the skill and place in
-- WhatsApp; nearby workers with that skill get the request with one "✋ నేను చేస్తా" button; numbers are swapped only
-- after the asker also taps. Additive. NOT applied until the owner says so. Bot (service role) only; no client access.

alter table public.pn_workers add column if not exists skills text[] not null default '{}'
  check (cardinality(skills) <= 3 and array_to_string(skills, ',') ~ '^([a-z_]{2,20}(,[a-z_]{2,20})*)?$');

create table if not exists public.pn_requests (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  skill text check (skill is null or skill ~ '^[a-z_]{2,20}$'),
  village text check (village is null or char_length(village) between 2 and 40),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  -- v122 short loop: ⚡ now (3 hours), 📅 today (till midnight IST), 🔎 enquiry (7 days, never pushed); name = WhatsApp name.
  urgency text check (urgency is null or urgency in ('now', 'today', 'enquiry')),
  asker_name text check (asker_name is null or char_length(asker_name) between 1 and 60),
  draft_until timestamptz not null default now() + interval '10 minutes',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pn_requests_phone on public.pn_requests (phone, status);
create index if not exists pn_requests_open on public.pn_requests (status, expires_at);
create table if not exists public.pn_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.pn_requests(id) on delete cascade,
  worker text not null check (worker ~ '^[0-9]{6,15}$'),
  shared boolean not null default false,
  created_at timestamptz not null default now(),
  unique (request_id, worker)
);
alter table public.pn_requests enable row level security;
alter table public.pn_offers enable row level security;
revoke all on public.pn_requests, public.pn_offers from public, anon, authenticated;

-- A worker's skills (max 3), from what they said.
create or replace function public.pn_skill_svc(p_phone text, p_skills text[])
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  insert into public.pn_workers(phone, skills) values (p_phone, p_skills)
  on conflict (phone) do update set skills = excluded.skills, updated_at = now();
  return jsonb_build_object('ok', true);
exception when check_violation then return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

-- The asker's draft (only while it is waiting, 10 minutes).
create or replace function public.pn_need_get_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('id', id, 'skill', skill, 'urgency', urgency, 'has_place', village is not null or lat is not null)
    from public.pn_requests where phone = p_phone and status = 'draft' and draft_until > now()
    order by created_at desc limit 1), jsonb_build_object('id', null));
$$;

-- Save the draft; when skill + place are both there, open it (24 hours, max 3 open per number) and return the matching
-- workers: same skill (or 'any'), active in the last 24 hours (WhatsApp's free window), same village or within 20 km.
create or replace function public.pn_need_save_svc(p_phone text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.pn_requests; last public.pn_requests; v_open int; v_workers jsonb;
begin
  select * into r from public.pn_requests where phone = p_phone and status = 'draft' and draft_until > now()
    order by created_at desc limit 1;
  if r.id is null then insert into public.pn_requests(phone) values (p_phone) returning * into r; end if;
  update public.pn_requests set
    skill = case when p ? 'skill' then p->>'skill' else skill end,
    urgency = case when p ? 'urgency' then p->>'urgency' else urgency end,
    asker_name = case when p ? 'name' then left(nullif(btrim(p->>'name'), ''), 60) else asker_name end,
    village = case when p ? 'village' then nullif(btrim(p->>'village'), '') else village end,
    lat = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    draft_until = now() + interval '10 minutes'
  where id = r.id returning * into r;
  -- the place is asked once in a lifetime: reuse the asker's last place
  if r.village is null and r.lat is null then
    select * into last from public.pn_requests where phone = p_phone and id <> r.id and (village is not null or lat is not null)
      order by created_at desc limit 1;
    if last.id is not null then
      update public.pn_requests set village = last.village, lat = last.lat, lng = last.lng,
        asker_name = coalesce(asker_name, last.asker_name) where id = r.id returning * into r;
    end if;
  end if;
  if r.skill is null or r.urgency is null or (r.village is null and r.lat is null) then
    return jsonb_build_object('ok', true, 'opened', false, 'id', r.id, 'skill', r.skill, 'urgency', r.urgency,
      'has_place', r.village is not null or r.lat is not null);
  end if;
  select count(*) into v_open from public.pn_requests where phone = p_phone and status = 'open' and expires_at > now();
  if v_open >= 3 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  update public.pn_requests set status = 'open', expires_at = case r.urgency
      when 'now' then now() + interval '3 hours'
      when 'today' then (((now() at time zone 'Asia/Kolkata')::date + 1)::timestamp at time zone 'Asia/Kolkata')
      else now() + interval '7 days' end
    where id = r.id;
  select coalesce(jsonb_agg(w.phone), '[]'::jsonb) into v_workers from (
    select phone from public.pn_workers w
    where r.urgency <> 'enquiry' and w.phone <> p_phone and w.no_work_on is distinct from (now() at time zone 'Asia/Kolkata')::date
      and w.updated_at > now() - interval '24 hours'
      and (r.skill = any(w.skills) or w.work = r.skill or w.work = 'any' or r.skill = 'any')
      and public.pn_near(r.village, r.lat, r.lng, w.village, w.lat, w.lng) is not null
    order by w.updated_at desc limit 20) w;
  return jsonb_build_object('ok', true, 'opened', true, 'id', r.id, 'skill', r.skill, 'urgency', r.urgency,
    'place', coalesce(r.village, ''), 'name', r.asker_name, 'workers', v_workers,
    'nearby', (select count(*) from public.pn_workers w where w.phone <> p_phone
      and (r.skill = any(w.skills) or w.work = r.skill or w.work = 'any' or r.skill = 'any')
      and public.pn_near(r.village, r.lat, r.lng, w.village, w.lat, w.lng) is not null));
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

-- Distance in km (0 for the same village name), or null when further than 20 km / unknown.
create or replace function public.pn_near(av text, alat double precision, alng double precision,
  bv text, blat double precision, blng double precision)
returns numeric language sql immutable set search_path = public as $$
  select case
    when av is not null and bv is not null and lower(btrim(av)) = lower(btrim(bv)) then 0::numeric
    when alat is not null and blat is not null then (select case when d <= 20 then round(d::numeric, 1) end from
      (select 6371 * 2 * asin(sqrt(power(sin(radians(blat - alat) / 2), 2)
        + cos(radians(alat)) * cos(radians(blat)) * power(sin(radians(blng - alng) / 2), 2))) d) x)
  end;
$$;

-- The worker's board: open alerts near them (not their own), their own work first, then ⚡ now, 📅 today, 🔎 enquiry.
create or replace function public.pn_board_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'skill', skill, 'urgency', urgency, 'village', village, 'km', km)
    order by mine desc, rank, created_at desc), '[]'::jsonb)
  from (select r.id, r.skill, r.urgency, r.village, r.created_at,
      public.pn_near(r.village, r.lat, r.lng, w.village, w.lat, w.lng) km,
      (r.skill = w.work or r.skill = any(w.skills) or r.skill = 'any') mine,
      case r.urgency when 'now' then 0 when 'today' then 1 else 2 end rank
    from public.pn_workers w join public.pn_requests r on r.status = 'open' and r.expires_at > now() and r.phone <> w.phone
    where w.phone = p_phone and public.pn_near(r.village, r.lat, r.lng, w.village, w.lat, w.lng) is not null
    order by mine desc, rank, r.created_at desc limit 9) x;
$$;

-- One alert for a worker: work, when, place, asker's name. Never a number.
create or replace function public.pn_view_svc(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'id', id, 'skill', skill, 'urgency', urgency, 'village', village, 'name', asker_name)
    from public.pn_requests where id = p_id and status = 'open' and expires_at > now()), jsonb_build_object('ok', false));
$$;

-- A worker says "✋ నేను చేస్తా": only for an open, unexpired request that is not their own. Returns the asker's number
-- (for the bot to message) — never shown to the worker.
create or replace function public.pn_offer_svc(p_request uuid, p_worker text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.pn_requests; v_offer uuid;
begin
  select * into r from public.pn_requests where id = p_request;
  if r.id is null or r.status <> 'open' or r.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if r.phone = p_worker then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  insert into public.pn_offers(request_id, worker) values (p_request, p_worker)
    on conflict (request_id, worker) do update set worker = excluded.worker returning id into v_offer;
  return jsonb_build_object('ok', true, 'offer', v_offer, 'asker', r.phone, 'skill', r.skill,
    'name', (select name from public.pn_workers where phone = p_worker),
    'village', (select village from public.pn_workers where phone = p_worker));
end $$;

-- The asker taps "📞 నంబర్ ఇవ్వండి": only the asker of that request; returns both numbers for the bot to send.
create or replace function public.pn_share_svc(p_offer uuid, p_asker text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.pn_offers; r public.pn_requests;
begin
  select * into o from public.pn_offers where id = p_offer;
  if o.id is null then return jsonb_build_object('ok', false, 'reason', 'unknown'); end if;
  select * into r from public.pn_requests where id = o.request_id;
  if r.phone <> p_asker then return jsonb_build_object('ok', false, 'reason', 'not_yours'); end if;
  update public.pn_offers set shared = true where id = o.id;
  return jsonb_build_object('ok', true, 'worker', o.worker, 'asker', r.phone, 'skill', r.skill,
    'name', (select name from public.pn_workers where phone = o.worker));
end $$;

revoke all on function public.pn_skill_svc(text, text[]), public.pn_need_get_svc(text), public.pn_need_save_svc(text, jsonb),
  public.pn_offer_svc(uuid, text), public.pn_share_svc(uuid, text), public.pn_board_svc(text), public.pn_view_svc(uuid),
  public.pn_near(text, double precision, double precision, text, double precision, double precision) from public, anon, authenticated;
grant execute on function public.pn_skill_svc(text, text[]), public.pn_need_get_svc(text), public.pn_need_save_svc(text, jsonb),
  public.pn_offer_svc(uuid, text), public.pn_share_svc(uuid, text), public.pn_board_svc(text), public.pn_view_svc(uuid),
  public.pn_near(text, double precision, double precision, text, double precision, double precision) to service_role;
