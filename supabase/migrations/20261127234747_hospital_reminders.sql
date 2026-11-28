-- Hospital step 3 (docs/PLAN-HOSPITAL-WA.md): staff set a reminder for a registered patient ("Review visit 5 Dec").
-- Saved only: nothing is sent from here. The bot sends them later (WhatsApp template, owner's OK needed).
-- Staff (any member) add and read; owner/admin delete; visitors get nothing. Rule 00: wording is checked in the
-- app (no medicines, orders, bills or payments); the database only limits length and dates.
create table public.hospital_reminders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  patient_id uuid not null references public.patient_register(id) on delete cascade,
  note text not null check (char_length(btrim(note)) between 1 and 200),
  due_on date not null,
  status text not null default 'open' check (status in ('open', 'sent', 'done', 'cancelled')),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index hospital_reminders_biz_idx on public.hospital_reminders (business_id, due_on);
create index hospital_reminders_patient_idx on public.hospital_reminders (patient_id);

alter table public.hospital_reminders enable row level security;
revoke all on public.hospital_reminders from anon, authenticated;
grant select, insert, update, delete on public.hospital_reminders to authenticated;

create policy hrem_read on public.hospital_reminders for select to authenticated
  using (public.is_business_member(business_id));
-- the patient must belong to the same hospital
create policy hrem_add on public.hospital_reminders for insert to authenticated
  with check (public.is_business_member(business_id) and created_by = auth.uid()
    and exists (select 1 from public.patient_register p where p.id = patient_id and p.business_id = hospital_reminders.business_id));
create policy hrem_edit on public.hospital_reminders for update to authenticated
  using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));
create policy hrem_remove on public.hospital_reminders for delete to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'));

-- Only the status may change after saving; who, which patient and when never do.
create or replace function public.hrem_keep()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.business_id := old.business_id;
  new.patient_id := old.patient_id;
  new.note := old.note;
  new.due_on := old.due_on;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  return new;
end $$;
revoke all on function public.hrem_keep() from public, anon, authenticated;
create trigger hrem_keep before update on public.hospital_reminders
  for each row execute function public.hrem_keep();
