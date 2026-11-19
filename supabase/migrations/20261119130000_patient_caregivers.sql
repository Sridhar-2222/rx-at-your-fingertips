-- Caregiver link (owner, 19 Nov 2026: "Both caregiver and notifications"; Patient Fingertip step 7b).
-- A patient invites a family member, choosing exactly what they may SEE (medicine ticks, appointments, sugar/BP).
-- The family member accepts with a single-use code; either side can stop at any time. Caregivers can never change
-- anything. No caregiver read touches the patient tables directly: caregiver_view() checks the active link and each
-- permission, and returns only those parts. Clients get SELECT on the link table only; all writes go through RPCs.

create table if not exists public.patient_caregivers (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null default auth.uid(),
  caregiver_id uuid,
  label text not null check (length(btrim(label)) between 1 and 60),
  code text unique,
  see_doses boolean not null default true,
  see_appointments boolean not null default true,
  see_readings boolean not null default false,
  status text not null default 'invited' check (status in ('invited','active','ended')),
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  ended_at timestamptz,
  last_viewed_at timestamptz,
  check (caregiver_id is null or caregiver_id <> patient_id),
  check ((status = 'invited') = (code is not null))
);
create index if not exists patient_caregivers_patient_idx on public.patient_caregivers (patient_id, status);
create index if not exists patient_caregivers_caregiver_idx on public.patient_caregivers (caregiver_id, status);
create unique index if not exists patient_caregivers_one_active on public.patient_caregivers (patient_id, caregiver_id) where status = 'active';

alter table public.patient_caregivers enable row level security;
revoke all on public.patient_caregivers from anon, authenticated;
grant select on public.patient_caregivers to authenticated;
grant all on public.patient_caregivers to service_role;
drop policy if exists pcg_read on public.patient_caregivers;
create policy pcg_read on public.patient_caregivers for select to authenticated
  using (patient_id = auth.uid() or caregiver_id = auth.uid());

-- Display name for the other side: profile preferred name, else first word of the account name. Never email/phone.
create or replace function public.caregiver_display_name(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nullif(btrim(preferred_name), '') from public.patient_profile where user_id = p_user),
    (select nullif(split_part(btrim(full_name), ' ', 1), '') from public.profiles where user_id = p_user),
    'Patient');
$$;
revoke all on function public.caregiver_display_name(uuid) from public, anon, authenticated;

create or replace function public.create_caregiver_invite(p_label text, p_doses boolean, p_appointments boolean, p_readings boolean)
returns text language plpgsql security definer set search_path = public as $$
declare c text; n int := 0;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.patient_caregivers where patient_id = auth.uid() and status <> 'ended') >= 5 then raise exception 'too_many'; end if;
  if not (coalesce(p_doses, false) or coalesce(p_appointments, false) or coalesce(p_readings, false)) then raise exception 'nothing_shared'; end if;
  loop
    c := public.new_join_code(); n := n + 1;
    exit when not exists (select 1 from public.patient_caregivers where code = c);
    if n > 10 then raise exception 'try_again'; end if;
  end loop;
  insert into public.patient_caregivers(patient_id, label, code, see_doses, see_appointments, see_readings)
  values (auth.uid(), btrim(p_label), c, coalesce(p_doses, false), coalesce(p_appointments, false), coalesce(p_readings, false));
  return c;
end $$;

create or replace function public.preview_caregiver_invite(p_code text)
returns table(patient_name text, label text, see_doses boolean, see_appointments boolean, see_readings boolean)
language plpgsql stable security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  return query select public.caregiver_display_name(g.patient_id), g.label, g.see_doses, g.see_appointments, g.see_readings
    from public.patient_caregivers g where g.code = c and g.status = 'invited' and g.expires_at > now() and g.patient_id <> auth.uid();
end $$;

create or replace function public.accept_caregiver_invite(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); g record;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into g from public.patient_caregivers where code = c for update;
  if g.id is null or g.status <> 'invited' or g.expires_at <= now() then raise exception 'bad_invite'; end if;
  if g.patient_id = auth.uid() then raise exception 'own_invite'; end if;
  if exists (select 1 from public.patient_caregivers where patient_id = g.patient_id and caregiver_id = auth.uid() and status = 'active') then
    raise exception 'already_linked'; end if;
  update public.patient_caregivers set caregiver_id = auth.uid(), status = 'active', code = null, accepted_at = now() where id = g.id;
  return g.id;
end $$;

-- Either side stops sharing. Ended links stay as history (no delete).
create or replace function public.end_caregiver(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.patient_caregivers set status = 'ended', code = null, ended_at = now()
  where id = p_id and status <> 'ended' and (patient_id = auth.uid() or caregiver_id = auth.uid());
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.set_caregiver_permissions(p_id uuid, p_doses boolean, p_appointments boolean, p_readings boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (coalesce(p_doses, false) or coalesce(p_appointments, false) or coalesce(p_readings, false)) then raise exception 'nothing_shared'; end if;
  update public.patient_caregivers set see_doses = coalesce(p_doses, false), see_appointments = coalesce(p_appointments, false), see_readings = coalesce(p_readings, false)
  where id = p_id and patient_id = auth.uid() and status <> 'ended';
  if not found then raise exception 'not_found'; end if;
end $$;

-- People this caregiver may look after (active links only), with the patient's display name.
create or replace function public.caregiver_patients()
returns table(link_id uuid, patient_name text, see_doses boolean, see_appointments boolean, see_readings boolean, accepted_at timestamptz)
language sql stable security definer set search_path = public as $$
  select g.id, public.caregiver_display_name(g.patient_id), g.see_doses, g.see_appointments, g.see_readings, g.accepted_at
  from public.patient_caregivers g where g.caregiver_id = auth.uid() and g.status = 'active' order by g.accepted_at;
$$;

-- What the caregiver may see for one active link. Read-only; each part only if that permission is on.
create or replace function public.caregiver_view(p_link uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g record; v_today date := (now() at time zone 'Asia/Kolkata')::date; out jsonb;
begin
  select * into g from public.patient_caregivers where id = p_link and caregiver_id = auth.uid() and status = 'active';
  if g.id is null then raise exception 'not_allowed'; end if;
  out := jsonb_build_object('patient_name', public.caregiver_display_name(g.patient_id), 'today', v_today,
    'see_doses', g.see_doses, 'see_appointments', g.see_appointments, 'see_readings', g.see_readings);
  if g.see_doses then
    out := out || jsonb_build_object(
      'medicines', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'times', m.times, 'start_on', m.start_on, 'end_on', m.end_on) order by m.name)
        from public.patient_medicines m where m.user_id = g.patient_id), '[]'::jsonb),
      'doses', coalesce((select jsonb_agg(jsonb_build_object('medicine_id', d.medicine_id, 'day', d.day, 'slot', d.slot, 'status', d.status))
        from public.patient_dose_log d where d.user_id = g.patient_id and d.day >= v_today - 6), '[]'::jsonb));
  end if;
  if g.see_appointments then
    out := out || jsonb_build_object('appointments', coalesce((select jsonb_agg(jsonb_build_object('title', a.title, 'kind', a.kind, 'starts_at', a.starts_at, 'place', a.place, 'prepare', a.prepare, 'status', a.status) order by a.starts_at)
      from public.patient_appointments a where a.user_id = g.patient_id and a.status = 'upcoming' and a.starts_at >= now() - interval '1 day' and a.starts_at <= now() + interval '30 days'), '[]'::jsonb));
  end if;
  if g.see_readings then
    out := out || jsonb_build_object('readings', coalesce((select jsonb_agg(jsonb_build_object('metric', r.metric, 'value', r.value, 'value_secondary', r.value_secondary, 'unit', r.unit, 'meal_context', r.meal_context, 'observed_at', r.observed_at) order by r.observed_at desc)
      from public.vital_readings r where r.user_id = g.patient_id and r.metric in ('glucose','bp') and r.observed_at >= now() - interval '14 days'), '[]'::jsonb));
  end if;
  update public.patient_caregivers set last_viewed_at = now() where id = g.id;
  return out;
end $$;

revoke all on function public.create_caregiver_invite(text, boolean, boolean, boolean), public.preview_caregiver_invite(text),
  public.accept_caregiver_invite(text), public.end_caregiver(uuid), public.set_caregiver_permissions(uuid, boolean, boolean, boolean),
  public.caregiver_patients(), public.caregiver_view(uuid) from public, anon;
grant execute on function public.create_caregiver_invite(text, boolean, boolean, boolean), public.preview_caregiver_invite(text),
  public.accept_caregiver_invite(text), public.end_caregiver(uuid), public.set_caregiver_permissions(uuid, boolean, boolean, boolean),
  public.caregiver_patients(), public.caregiver_view(uuid) to authenticated;
