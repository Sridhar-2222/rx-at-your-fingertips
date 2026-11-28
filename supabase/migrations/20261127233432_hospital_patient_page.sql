-- Hospital step 4 (docs/PLAN-HOSPITAL-WA.md): the page and words a hospital's patients see, editable on screen.
-- One row per hospital/clinic. Owner or admin edits; every member can read. Visitors (anon) get nothing.
-- The bot reads it with the service role. Rule 00: nothing here is about medicines, orders, bills or payments.
create table public.hospital_patient_page (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  title text check (title is null or char_length(btrim(title)) between 1 and 80),
  welcome_en text check (welcome_en is null or char_length(welcome_en) <= 200),
  welcome_te text check (welcome_te is null or char_length(welcome_te) <= 200),
  emergency_phone text check (emergency_phone is null or emergency_phone ~ '^[0-9+ -]{3,20}$'),
  -- list of {key: 'MY'|'HELP'|'REPORTS', on: bool, label_en, label_te}; order = order patients see
  words jsonb not null default '[]'
    check (jsonb_typeof(words) = 'array' and jsonb_array_length(words) <= 8),
  -- hospital information patients can see (owner 28 Nov 2026): departments, specialities, emergency note,
  -- numbers (front office, OP, pharmacy, lab, ambulance ...) and promo videos (links only)
  departments text[] not null default '{}' check (cardinality(departments) <= 30),
  specialities text[] not null default '{}' check (cardinality(specialities) <= 30),
  emergency_info text check (emergency_info is null or char_length(emergency_info) <= 300),
  contacts jsonb not null default '[]'
    check (jsonb_typeof(contacts) = 'array' and jsonb_array_length(contacts) <= 12),
  videos jsonb not null default '[]'
    check (jsonb_typeof(videos) = 'array' and jsonb_array_length(videos) <= 10),
  updated_by uuid default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now()
);

alter table public.hospital_patient_page enable row level security;
revoke all on public.hospital_patient_page from anon, authenticated;
grant select, insert, update on public.hospital_patient_page to authenticated;

create policy hpp_read on public.hospital_patient_page for select to authenticated
  using (public.is_business_member(business_id));
create policy hpp_add on public.hospital_patient_page for insert to authenticated
  with check (public.member_role(business_id) in ('owner', 'admin'));
create policy hpp_edit on public.hospital_patient_page for update to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'))
  with check (public.member_role(business_id) in ('owner', 'admin'));

create or replace function public.hpp_keep()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.business_id := old.business_id;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.hpp_keep() from public, anon, authenticated;
create trigger hpp_keep before update on public.hospital_patient_page
  for each row execute function public.hpp_keep();
