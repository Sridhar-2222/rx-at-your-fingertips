-- Patient medicine times + daily Taken / Not taken / Unsure (owner, 19 Nov 2026: "start step 2" of the Patient
-- Fingertip plan). Additive only: new optional columns on patient_medicines and a new owner-only table.
-- Everything here is what the PATIENT entered (as written on their prescription); the app never invents a dose
-- or schedule and never advises doubling a missed dose. "Not recorded" is simply no row (never shown as "not done").

alter table public.patient_medicines
  add column if not exists times text[] not null default '{}',
  add column if not exists food text,
  add column if not exists prescriber text,
  add column if not exists start_on date,
  add column if not exists end_on date;

alter table public.patient_medicines drop constraint if exists patient_medicines_times_check;
alter table public.patient_medicines add constraint patient_medicines_times_check
  check (times <@ array['morning','afternoon','evening','night']::text[] and cardinality(times) <= 4);
alter table public.patient_medicines drop constraint if exists patient_medicines_food_check;
alter table public.patient_medicines add constraint patient_medicines_food_check
  check (food is null or food in ('before_food','after_food','with_food','any_time'));
alter table public.patient_medicines drop constraint if exists patient_medicines_prescriber_check;
alter table public.patient_medicines add constraint patient_medicines_prescriber_check
  check (prescriber is null or length(btrim(prescriber)) between 1 and 80);
alter table public.patient_medicines drop constraint if exists patient_medicines_dates_check;
alter table public.patient_medicines add constraint patient_medicines_dates_check
  check (end_on is null or start_on is null or end_on >= start_on);

-- One row per medicine, day and time slot; changing the answer updates the same row.
create table if not exists public.patient_dose_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  medicine_id uuid not null references public.patient_medicines(id) on delete cascade,
  day date not null,
  slot text not null check (slot in ('morning','afternoon','evening','night')),
  status text not null check (status in ('taken','not_taken','unsure')),
  noted_at timestamptz not null default now(),
  unique (medicine_id, day, slot)
);
create index if not exists patient_dose_log_user_day_idx on public.patient_dose_log (user_id, day desc);

alter table public.patient_dose_log enable row level security;
revoke all on public.patient_dose_log from anon, authenticated;
grant select, insert, update, delete on public.patient_dose_log to authenticated;
grant all on public.patient_dose_log to service_role;
drop policy if exists pdl_own on public.patient_dose_log;
create policy pdl_own on public.patient_dose_log for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- The medicine must be the person's own; only today and the 7 days before can be marked (India date);
-- owner and medicine never change after the first save.
create or replace function public.patient_dose_validate() returns trigger
language plpgsql set search_path = public as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id; new.medicine_id := old.medicine_id; new.day := old.day; new.slot := old.slot;
  end if;
  if not exists (select 1 from public.patient_medicines m where m.id = new.medicine_id and m.user_id = new.user_id) then
    raise exception 'not_your_medicine';
  end if;
  if new.day > v_today or new.day < v_today - 7 then raise exception 'bad_day'; end if;
  new.noted_at := now();
  return new;
end $$;
drop trigger if exists patient_dose_validate_trg on public.patient_dose_log;
create trigger patient_dose_validate_trg before insert or update on public.patient_dose_log
  for each row execute function public.patient_dose_validate();
revoke all on function public.patient_dose_validate() from public, anon, authenticated;
