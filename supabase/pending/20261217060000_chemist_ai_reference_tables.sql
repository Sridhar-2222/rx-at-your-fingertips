-- Chemist AI reference tables (issue #847). NOT APPLIED (supabase/pending/, owner OK needed before any apply).
-- Two read-only PUBLIC reference stores for the Chemist AI service (src/lib/chemist-ai/deps.server.ts):
--   drug_bank_records  : verified price records (same formulation brands), kept apart from every shop's private data;
--   regulation_records : owner-verified drug rules, each with jurisdiction, effective date and an official source link.
-- Additive only. No shop data, no patient data. Signed-in users may SELECT; nobody may write from the app
-- (rows come later from a reviewed import run by the owner). Until applied, the service answers "not connected".

create table if not exists public.drug_bank_records (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (length(brand) between 1 and 120),
  company text check (company is null or length(company) <= 120),
  ingredients jsonb not null default '[]'::jsonb check (jsonb_typeof(ingredients) = 'array'),
  composition_key text not null check (length(composition_key) between 1 and 400), -- same format as rxd_composition_key
  form text check (form is null or form in ('tablet','capsule','syrup','suspension','drops','injection','cream','ointment','gel','inhaler','powder','sachet','spray','patch','solution','other')),
  release text check (release is null or release in ('ir','sr','er','cr','dr','mr','od')),
  pack text check (pack is null or length(pack) <= 60),
  mrp numeric(10,2) check (mrp is null or mrp > 0),        -- rupees; null = pending
  mrp_date date,                                            -- when this MRP was seen
  source_url text check (source_url is null or source_url ~ '^https://'),
  status text not null default 'needs_check' check (status in ('verified','needs_check')),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'verified' or (verified_by is not null and verified_at is not null))
);
create index if not exists drug_bank_records_key on public.drug_bank_records (composition_key);
create index if not exists drug_bank_records_brand on public.drug_bank_records (lower(brand));

create table if not exists public.regulation_records (
  id uuid primary key default gen_random_uuid(),
  jurisdiction text not null check (jurisdiction in ('india','telangana','andhra_pradesh')),
  title text not null check (length(title) between 3 and 200),
  rule_text text not null check (length(rule_text) between 3 and 2000),
  effective_date date,                                     -- null = the official page does not state it
  source_url text not null check (source_url ~ '^https://'),
  verified_by uuid not null references auth.users(id),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists regulation_records_j on public.regulation_records (jurisdiction);

alter table public.drug_bank_records enable row level security;
alter table public.regulation_records enable row level security;
revoke all on public.drug_bank_records, public.regulation_records from anon, authenticated;
grant select on public.drug_bank_records, public.regulation_records to authenticated;

drop policy if exists drug_bank_read on public.drug_bank_records;
create policy drug_bank_read on public.drug_bank_records for select to authenticated using (true);
drop policy if exists regulation_read on public.regulation_records;
create policy regulation_read on public.regulation_records for select to authenticated using (true);
-- No insert/update/delete policies: the app can never write these tables.
