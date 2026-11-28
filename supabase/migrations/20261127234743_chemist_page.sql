-- Chemist page (owner 28 Nov 2026, "like the hospital one"): what a chemist shop shows to its customers,
-- editable on screen by the shop's owner or admin. Every member can read; visitors (anon) get nothing.
-- Rule 00: no medicine lists, orders, bills or payments; the shop is only a name, place, hours and numbers.
create table public.chemist_page (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  title text check (title is null or char_length(btrim(title)) between 1 and 80),
  welcome_en text check (welcome_en is null or char_length(welcome_en) <= 200),
  welcome_te text check (welcome_te is null or char_length(welcome_te) <= 200),
  phone text check (phone is null or phone ~ '^[0-9+ -]{3,20}$'),
  address text check (address is null or char_length(address) <= 200),
  hours text check (hours is null or char_length(hours) <= 120),
  services text[] not null default '{}' check (cardinality(services) <= 20),
  contacts jsonb not null default '[]'
    check (jsonb_typeof(contacts) = 'array' and jsonb_array_length(contacts) <= 12),
  videos jsonb not null default '[]'
    check (jsonb_typeof(videos) = 'array' and jsonb_array_length(videos) <= 10),
  updated_by uuid default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now()
);

alter table public.chemist_page enable row level security;
revoke all on public.chemist_page from anon, authenticated;
grant select, insert, update on public.chemist_page to authenticated;

create policy cpg_read on public.chemist_page for select to authenticated
  using (public.is_business_member(business_id));
create policy cpg_add on public.chemist_page for insert to authenticated
  with check (public.member_role(business_id) in ('owner', 'admin'));
create policy cpg_edit on public.chemist_page for update to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'))
  with check (public.member_role(business_id) in ('owner', 'admin'));

create or replace function public.cpg_keep()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.business_id := old.business_id;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.cpg_keep() from public, anon, authenticated;
create trigger cpg_keep before update on public.chemist_page
  for each row execute function public.cpg_keep();
