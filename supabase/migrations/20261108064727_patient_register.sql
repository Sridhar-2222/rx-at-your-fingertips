-- Patient register for hospitals, doctors (clinics) and chemists (owner request 8 Nov 2026).
-- Each business keeps its own patients' details; only that business's members can see them. Every field is
-- optional (owner: "should not be made mandatory"), but a row needs at least one detail and the staff member must
-- record the patient's consent (consent_at + consent_by). Staff can add and edit; only the owner or an admin can
-- delete. Visitors (anon) get nothing. Used for diet charts: only condition ids and age are ever sent onwards.
create table public.patient_register (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text check (name is null or char_length(btrim(name)) between 1 and 120),
  phone text check (phone is null or phone ~ '^[0-9+ -]{6,20}$'),
  age smallint check (age is null or age between 0 and 120),
  sex text check (sex is null or sex in ('female', 'male', 'other')),
  conditions text[] not null default '{}' check (cardinality(conditions) <= 20),
  height_cm numeric(5,1) check (height_cm is null or height_cm between 30 and 250),
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 1 and 400),
  note text check (note is null or char_length(note) <= 500),
  consent_at timestamptz not null default now(),
  consent_by uuid not null default auth.uid() references auth.users(id),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint patient_register_has_detail check (
    name is not null or phone is not null or age is not null or cardinality(conditions) > 0
    or height_cm is not null or weight_kg is not null or note is not null)
);
create index patient_register_business_idx on public.patient_register (business_id, created_at desc);

alter table public.patient_register enable row level security;
revoke all on public.patient_register from anon, authenticated;
grant select, insert, update, delete on public.patient_register to authenticated;

create policy patient_register_read on public.patient_register for select to authenticated
  using (public.is_business_member(business_id));
create policy patient_register_add on public.patient_register for insert to authenticated
  with check (public.is_business_member(business_id) and created_by = auth.uid() and consent_by = auth.uid());
create policy patient_register_edit on public.patient_register for update to authenticated
  using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));
create policy patient_register_remove on public.patient_register for delete to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'));

-- Who added the row and when consent was given never change after saving; updated_at is kept current.
create or replace function public.patient_register_keep()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.business_id := old.business_id;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.consent_at := old.consent_at;
  new.consent_by := old.consent_by;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.patient_register_keep() from public, anon, authenticated;
create trigger patient_register_keep before update on public.patient_register
  for each row execute function public.patient_register_keep();
