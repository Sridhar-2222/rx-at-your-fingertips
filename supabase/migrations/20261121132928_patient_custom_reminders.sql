-- Custom medicine reminders (owner, 21 Nov 2026: "ask customer to give details, product name, and time to take,
-- time for reminder, every day or week, and the description ... If they have not specified one, only those apply";
-- "keep it despite of lock"; the reminder stays until the patient answers with a button or by voice).
-- Additive only. Every new column is optional, so older rows and screens keep working.
--   take_at    time the patient takes it (India time)
--   remind_at  time to remind (India time). The sender uses remind_at, else take_at, else the old slot times.
--   repeat     daily | weekly (weekday 0 = Sunday … 6 = Saturday, needed for weekly)
--   remind_note the patient's own words shown on the reminder (lock screen too, by the owner's decision)
-- push_dose_sent: server-only log so one dose gets at most 3 reminders (at the time, +30 and +60 minutes) and
-- never again after it is recorded.

alter table public.patient_medicines
  add column if not exists take_at time,
  add column if not exists remind_at time,
  add column if not exists repeat text not null default 'daily',
  add column if not exists weekday smallint,
  add column if not exists remind_note text;

alter table public.patient_medicines drop constraint if exists patient_medicines_repeat_check;
alter table public.patient_medicines add constraint patient_medicines_repeat_check
  check (repeat in ('daily', 'weekly') and (weekday is null or weekday between 0 and 6) and (repeat = 'daily' or weekday is not null));
alter table public.patient_medicines drop constraint if exists patient_medicines_remind_note_check;
alter table public.patient_medicines add constraint patient_medicines_remind_note_check
  check (remind_note is null or length(btrim(remind_note)) between 1 and 160);

create table if not exists public.push_dose_sent (
  medicine_id uuid not null references public.patient_medicines(id) on delete cascade,
  user_id uuid not null,
  day date not null,
  slot text not null check (slot in ('morning','afternoon','evening','night')),
  sends smallint not null default 1 check (sends between 1 and 3),
  last_at timestamptz not null default now(),
  primary key (medicine_id, day, slot)
);
create index if not exists push_dose_sent_user_day_idx on public.push_dose_sent (user_id, day);
alter table public.push_dose_sent enable row level security;
revoke all on public.push_dose_sent from anon, authenticated;
grant all on public.push_dose_sent to service_role;
