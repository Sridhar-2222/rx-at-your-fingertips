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
  draft_until timestamptz not null default now() + interval '10 minutes',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pn_requests_phone on public.pn_requests (phone, status);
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
  select coalesce((select jsonb_build_object('id', id, 'skill', skill, 'has_place', village is not null or lat is not null)
    from public.pn_requests where phone = p_phone and status = 'draft' and draft_until > now()
    order by created_at desc limit 1), jsonb_build_object('id', null));
$$;

-- Save the draft; when skill + place are both there, open it (24 hours, max 3 open per number) and return the matching
-- workers: same skill (or 'any'), active in the last 24 hours (WhatsApp's free window), same village or within 20 km.
create or replace function public.pn_need_save_svc(p_phone text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.pn_requests; v_open int; v_workers jsonb;
begin
  select * into r from public.pn_requests where phone = p_phone and status = 'draft' and draft_until > now()
    order by created_at desc limit 1;
  if r.id is null then insert into public.pn_requests(phone) values (p_phone) returning * into r; end if;
  update public.pn_requests set
    skill = case when p ? 'skill' then p->>'skill' else skill end,
    village = case when p ? 'village' then nullif(btrim(p->>'village'), '') else village end,
    lat = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    draft_until = now() + interval '10 minutes'
  where id = r.id returning * into r;
  if r.skill is null or (r.village is null and r.lat is null) then
    return jsonb_build_object('ok', true, 'opened', false, 'id', r.id, 'skill', r.skill);
  end if;
  select count(*) into v_open from public.pn_requests where phone = p_phone and status = 'open' and expires_at > now();
  if v_open >= 3 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  update public.pn_requests set status = 'open', expires_at = now() + interval '24 hours' where id = r.id;
  select coalesce(jsonb_agg(w.phone), '[]'::jsonb) into v_workers from (
    select phone from public.pn_workers w
    where w.phone <> p_phone and w.no_work_on is distinct from (now() at time zone 'Asia/Kolkata')::date
      and w.updated_at > now() - interval '24 hours'
      and (r.skill = any(w.skills) or w.work = r.skill or w.work = 'any' or r.skill = 'any')
      and ((r.village is not null and w.village is not null and lower(w.village) = lower(r.village))
        or (r.lat is not null and w.lat is not null
            and 6371 * 2 * asin(sqrt(power(sin(radians(w.lat - r.lat) / 2), 2)
              + cos(radians(r.lat)) * cos(radians(w.lat)) * power(sin(radians(w.lng - r.lng) / 2), 2))) <= 20))
    order by w.updated_at desc limit 20) w;
  return jsonb_build_object('ok', true, 'opened', true, 'id', r.id, 'skill', r.skill,
    'place', coalesce(r.village, ''), 'workers', v_workers);
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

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
    'name', (select name from public.pn_workers where phone = p_worker));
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
  public.pn_offer_svc(uuid, text), public.pn_share_svc(uuid, text) from public, anon, authenticated;
grant execute on function public.pn_skill_svc(text, text[]), public.pn_need_get_svc(text), public.pn_need_save_svc(text, jsonb),
  public.pn_offer_svc(uuid, text), public.pn_share_svc(uuid, text) to service_role;
