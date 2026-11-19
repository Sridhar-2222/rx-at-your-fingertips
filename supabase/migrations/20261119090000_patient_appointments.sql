-- Patient appointments and tests (owner, 19 Nov 2026: Patient Fingertip step 4 "My appointments and tests, with a
-- reminder"). Owner-only list the PATIENT keeps: doctor visits, tests, other. Preparation notes are copied by the
-- patient from what the doctor/lab said; the app never invents preparation or schedules. Reminders are the phone's
-- own calendar (an .ics file the patient adds) and the in-app "tomorrow" list; nothing is sent by the server.

create table if not exists public.patient_appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  kind text not null check (kind in ('doctor','test','other')),
  title text not null check (length(btrim(title)) between 1 and 120),
  place text check (place is null or length(btrim(place)) between 1 and 160),
  starts_at timestamptz not null,
  purpose text check (purpose is null or length(btrim(purpose)) between 1 and 300),
  prepare text check (prepare is null or length(btrim(prepare)) between 1 and 300),
  status text not null default 'upcoming' check (status in ('upcoming','done','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists patient_appointments_user_time_idx on public.patient_appointments (user_id, starts_at);

alter table public.patient_appointments enable row level security;
revoke all on public.patient_appointments from anon, authenticated;
grant select, insert, update, delete on public.patient_appointments to authenticated;
grant all on public.patient_appointments to service_role;
drop policy if exists pap_own on public.patient_appointments;
create policy pap_own on public.patient_appointments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Owner never changes; times stay within a sensible window (one year back for history, two years ahead).
create or replace function public.patient_appointment_validate() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.user_id := old.user_id; new.created_at := old.created_at; end if;
  if new.starts_at < now() - interval '365 days' or new.starts_at > now() + interval '730 days' then
    raise exception 'bad_time';
  end if;
  new.title := btrim(new.title);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists patient_appointment_validate_trg on public.patient_appointments;
create trigger patient_appointment_validate_trg before insert or update on public.patient_appointments
  for each row execute function public.patient_appointment_validate();
revoke all on function public.patient_appointment_validate() from public, anon, authenticated;
