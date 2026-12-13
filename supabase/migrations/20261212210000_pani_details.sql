-- Basic details (owner, 12 Dec 2026): the employer gives when + village + area; the worker gives name, age and
-- village/area of living in ONE voice or typed message (name defaults to the WhatsApp name). Additive; bot only.
alter table public.pn_workers add column if not exists age smallint check (age is null or age between 14 and 90);
alter table public.pn_workers add column if not exists area text check (area is null or char_length(area) between 2 and 40);
alter table public.pn_requests add column if not exists area text check (area is null or char_length(area) between 2 and 40);

-- Same place when any village/area name matches the other side's village/area, else within 20 km by location.
create or replace function public.pn_place(rv text, ra text, rlat double precision, rlng double precision,
  wv text, wa text, wlat double precision, wlng double precision)
returns numeric language sql immutable set search_path = public as $$
  select coalesce(public.pn_near(rv, rlat, rlng, wv, wlat, wlng), public.pn_near(ra, null, null, wv, null, null),
    public.pn_near(rv, null, null, wa, null, null), public.pn_near(ra, null, null, wa, null, null));
$$;

create or replace function public.pn_get_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('known', true, 'name', name, 'work', work, 'village', village,
       'has_loc', lat is not null, 'avail', avail, 'age', age, 'area', area, 'category', category, 'detail', detail,
       'step', case when step_until > now() then step end,
       'ready_today', ready_on = (now() at time zone 'Asia/Kolkata')::date,
       'no_work_today', no_work_on = (now() at time zone 'Asia/Kolkata')::date,
       'registered', work is not null and (village is not null or lat is not null) and avail is not null)
     from public.pn_workers where phone = p_phone),
    jsonb_build_object('known', false));
$$;

create or replace function public.pn_save_svc(p_phone text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_phone !~ '^[0-9]{6,15}$' then return jsonb_build_object('ok', false, 'reason', 'bad_phone'); end if;
  insert into public.pn_workers (phone) values (p_phone) on conflict (phone) do nothing;
  update public.pn_workers set
    name = case when p ? 'name' then nullif(left(btrim(p->>'name'), 60), '') else name end,
    work = case when p ? 'work' then p->>'work' else work end,
    village = case when p ? 'village' then p->>'village' else village end,
    area = case when p ? 'area' then nullif(left(btrim(p->>'area'), 40), '') else area end,
    age = case when p ? 'age' then (p->>'age')::smallint else age end,
    lat = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    avail = case when p ? 'avail' then p->>'avail' else avail end,
    category = case when p ? 'category' then p->>'category' else category end,
    detail = case when p ? 'detail' then nullif(left(btrim(p->>'detail'), 200), '') else detail end,
    step = case when p ? 'step' then p->>'step' else step end,
    step_until = case when p ? 'step' then case when p->>'step' is null then null else now() + interval '10 minutes' end else step_until end,
    ready_on = case when p ? 'ready' then (now() at time zone 'Asia/Kolkata')::date else ready_on end,
    no_work_on = case when p ? 'no_work' then (now() at time zone 'Asia/Kolkata')::date else no_work_on end,
    updated_at = now()
  where phone = p_phone;
  return jsonb_build_object('ok', true);
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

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
    area = case when p ? 'area' then nullif(left(btrim(p->>'area'), 40), '') else area end,
    lat = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    draft_until = now() + interval '10 minutes'
  where id = r.id returning * into r;
  -- the place is asked once in a lifetime: reuse the asker's last place
  if r.village is null and r.lat is null then
    select * into last from public.pn_requests where phone = p_phone and id <> r.id and (village is not null or lat is not null)
      order by created_at desc limit 1;
    if last.id is not null then
      update public.pn_requests set village = last.village, area = coalesce(area, last.area), lat = last.lat, lng = last.lng,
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
      and public.pn_place(r.village, r.area, r.lat, r.lng, w.village, w.area, w.lat, w.lng) is not null
    order by w.updated_at desc limit 20) w;
  return jsonb_build_object('ok', true, 'opened', true, 'id', r.id, 'skill', r.skill, 'urgency', r.urgency,
    'place', concat_ws(', ', r.village, r.area), 'name', r.asker_name, 'workers', v_workers,
    'nearby', (select count(*) from public.pn_workers w where w.phone <> p_phone
      and (r.skill = any(w.skills) or w.work = r.skill or w.work = 'any' or r.skill = 'any')
      and public.pn_place(r.village, r.area, r.lat, r.lng, w.village, w.area, w.lat, w.lng) is not null));
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

create or replace function public.pn_board_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'skill', skill, 'urgency', urgency, 'village', village, 'area', area, 'km', km)
    order by mine desc, rank, created_at desc), '[]'::jsonb)
  from (select r.id, r.skill, r.urgency, r.village, r.area, r.created_at,
      public.pn_place(r.village, r.area, r.lat, r.lng, w.village, w.area, w.lat, w.lng) km,
      (r.skill = w.work or r.skill = any(w.skills) or r.skill = 'any') mine,
      case r.urgency when 'now' then 0 when 'today' then 1 else 2 end rank
    from public.pn_workers w join public.pn_requests r on r.status = 'open' and r.expires_at > now() and r.phone <> w.phone
    where w.phone = p_phone and public.pn_place(r.village, r.area, r.lat, r.lng, w.village, w.area, w.lat, w.lng) is not null
    order by mine desc, rank, r.created_at desc limit 9) x;
$$;

create or replace function public.pn_view_svc(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'id', id, 'skill', skill, 'urgency', urgency, 'village', village, 'area', area, 'name', asker_name)
    from public.pn_requests where id = p_id and status = 'open' and expires_at > now()), jsonb_build_object('ok', false));
$$;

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
    'village', (select concat_ws(', ', village, area) from public.pn_workers where phone = p_worker),
    'age', (select age from public.pn_workers where phone = p_worker));
end $$;

revoke all on function public.pn_place(text, text, double precision, double precision, text, text, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.pn_place(text, text, double precision, double precision, text, text, double precision, double precision)
  to service_role;
