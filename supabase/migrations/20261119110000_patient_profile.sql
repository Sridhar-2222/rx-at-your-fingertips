-- Patient profile (owner, 19 Nov 2026: Patient Fingertip step 6 "profile sections, asked only when needed").
-- One owner-only row per person. Every field is optional and is what the PATIENT entered; nothing here is a
-- clinician-confirmed instruction (doctor rules are stored as "as told by my doctor" text in the patient's words).
-- Never asks for Aadhaar or precise location. Caregiver details are only a contact the patient chose; no access
-- is given to the caregiver by this table (sharing stays with patient_record_shares, consent-based).

create table if not exists public.patient_profile (
  user_id uuid primary key default auth.uid(),
  -- About me
  preferred_name text check (preferred_name is null or length(btrim(preferred_name)) between 1 and 60),
  birth_year int check (birth_year is null or birth_year between 1900 and 2026),
  town text check (town is null or length(btrim(town)) between 1 and 80),
  contact_by text check (contact_by is null or contact_by in ('call','whatsapp','sms')),
  -- Help I need
  speak_everything boolean not null default false,
  big_text boolean not null default false,
  slow_speech boolean not null default false,
  has_helper boolean not null default false,
  helper_name text check (helper_name is null or length(btrim(helper_name)) between 1 and 60),
  helper_phone text check (helper_phone is null or helper_phone ~ '^[0-9+ -]{6,20}$'),
  -- My care team
  doctor_name text check (doctor_name is null or length(btrim(doctor_name)) between 1 and 80),
  hospital_name text check (hospital_name is null or length(btrim(hospital_name)) between 1 and 120),
  chemist_name text check (chemist_name is null or length(btrim(chemist_name)) between 1 and 120),
  emergency_name text check (emergency_name is null or length(btrim(emergency_name)) between 1 and 60),
  emergency_phone text check (emergency_phone is null or emergency_phone ~ '^[0-9+ -]{6,20}$'),
  -- My health (patient-reported)
  conditions text[] not null default '{}' check (cardinality(conditions) <= 20 and array_to_string(conditions, ',') !~ '[^a-z0-9,-]'),
  allergies text check (allergies is null or length(btrim(allergies)) between 1 and 300),
  pregnant boolean,
  mobility text check (mobility is null or length(btrim(mobility)) between 1 and 200),
  -- My food
  food text check (food is null or food in ('veg','egg','nonveg')),
  usual_meals text check (usual_meals is null or length(btrim(usual_meals)) between 1 and 300),
  budget text check (budget is null or budget in ('low','medium','any')),
  doctor_food_rules text check (doctor_food_rules is null or length(btrim(doctor_food_rules)) between 1 and 300),
  -- My day (HH:MM, India time)
  wake_at time, breakfast_at time, lunch_at time, dinner_at time, sleep_at time,
  -- My privacy choices
  quiet_from time, quiet_to time,
  allow_reminders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patient_profile enable row level security;
revoke all on public.patient_profile from anon, authenticated;
grant select, insert, update, delete on public.patient_profile to authenticated;
grant all on public.patient_profile to service_role;
drop policy if exists ppr_own on public.patient_profile;
create policy ppr_own on public.patient_profile for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.patient_profile_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.user_id := old.user_id; new.created_at := old.created_at; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists patient_profile_touch_trg on public.patient_profile;
create trigger patient_profile_touch_trg before insert or update on public.patient_profile
  for each row execute function public.patient_profile_touch();
revoke all on function public.patient_profile_touch() from public, anon, authenticated;
