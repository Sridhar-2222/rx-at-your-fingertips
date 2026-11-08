-- Hospital departments, OP/Emergency/IP visits, and Lab/Radiology/Pharmacy worklists (owner request 8 Nov 2026:
-- "No departments of hospitals are built ... plan it"; plan approved "All", ready-made OP + Emergency, IP, Lab +
-- Radiology, Pharmacy + Admin; test data first). Only hospitals and clinics use these tables.
--
-- Need-to-know access:
--   * owner/admin of the hospital see and manage everything;
--   * staff see only departments they are placed in (department_staff) and the visits of those departments;
--   * the doctor who wrote a consultation keeps seeing that visit;
--   * Lab / Radiology / Pharmacy staff see only orders of their kind, and the visits those orders belong to.
-- Visitors (anon) get nothing. Patient details come from public.patient_register (consent recorded there).

create table public.hospital_departments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('op', 'emergency', 'ip', 'lab', 'radiology', 'pharmacy', 'admin', 'other')),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  phone text check (phone is null or phone ~ '^[0-9+ -]{6,20}$'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (business_id, name)
);
create index hospital_departments_business_idx on public.hospital_departments (business_id, kind);

create table public.department_staff (
  department_id uuid not null references public.hospital_departments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (department_id, user_id)
);
create index department_staff_user_idx on public.department_staff (user_id, business_id);

-- Helpers (security definer so policies on one table can look at another without recursion).
create or replace function public.is_hospital_manager(p_business uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.member_role(p_business) in ('owner', 'admin'), false);
$$;

create or replace function public.in_department(p_department uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.department_staff s where s.department_id = p_department and s.user_id = auth.uid());
$$;

create or replace function public.in_department_kind(p_business uuid, p_kind text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.department_staff s join public.hospital_departments d on d.id = s.department_id
    where s.user_id = auth.uid() and s.business_id = p_business and d.business_id = p_business
      and d.kind = p_kind and d.active);
$$;

create table public.hospital_visits (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  department_id uuid not null references public.hospital_departments(id) on delete restrict,
  patient_id uuid not null references public.patient_register(id) on delete restrict,
  visit_date date not null default current_date,
  token integer not null default 0,
  status text not null default 'waiting'
    check (status in ('waiting', 'with_doctor', 'done', 'admitted', 'discharged', 'cancelled')),
  doctor_id uuid references auth.users(id),
  complaints text check (complaints is null or char_length(complaints) <= 2000),
  diagnosis text check (diagnosis is null or char_length(diagnosis) <= 1000),
  advice text check (advice is null or char_length(advice) <= 2000),
  medicines jsonb not null default '[]'::jsonb
    check (jsonb_typeof(medicines) = 'array' and jsonb_array_length(medicines) <= 30),
  follow_up date,
  bed text check (bed is null or char_length(bed) <= 40),
  admitted_at timestamptz,
  discharged_at timestamptz,
  ip_notes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(ip_notes) = 'array' and jsonb_array_length(ip_notes) <= 300),
  discharge_summary text check (discharge_summary is null or char_length(discharge_summary) <= 8000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index hospital_visits_queue_idx on public.hospital_visits (business_id, department_id, visit_date, token);
create index hospital_visits_patient_idx on public.hospital_visits (patient_id);

create table public.hospital_orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  visit_id uuid not null references public.hospital_visits(id) on delete cascade,
  kind text not null check (kind in ('lab', 'radiology', 'pharmacy')),
  item text not null check (char_length(btrim(item)) between 1 and 120),
  qty integer check (qty is null or qty between 1 and 1000),
  status text not null default 'ordered' check (status in ('ordered', 'done', 'cancelled')),
  result_note text check (result_note is null or char_length(result_note) <= 2000),
  result_path text check (result_path is null or char_length(result_path) <= 300),
  done_by uuid references auth.users(id),
  done_at timestamptz,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index hospital_orders_work_idx on public.hospital_orders (business_id, kind, status, created_at);
create index hospital_orders_visit_idx on public.hospital_orders (visit_id);

create or replace function public.can_see_visit(p_visit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.hospital_visits v
    where v.id = p_visit and (
      public.is_hospital_manager(v.business_id)
      or v.doctor_id = auth.uid()
      or public.in_department(v.department_id)
      or exists (select 1 from public.hospital_orders o
                 where o.visit_id = v.id and public.in_department_kind(v.business_id, o.kind))));
$$;

-- Who may write a consultation / admit / discharge: managers, staff of the visit's department, its doctor.
create or replace function public.can_treat_visit(p_visit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.hospital_visits v
    where v.id = p_visit and (
      public.is_hospital_manager(v.business_id) or v.doctor_id = auth.uid() or public.in_department(v.department_id)));
$$;

revoke all on function public.is_hospital_manager(uuid), public.in_department(uuid),
  public.in_department_kind(uuid, text), public.can_see_visit(uuid), public.can_treat_visit(uuid) from public, anon;
grant execute on function public.is_hospital_manager(uuid), public.in_department(uuid),
  public.in_department_kind(uuid, text), public.can_see_visit(uuid), public.can_treat_visit(uuid) to authenticated;

-- Rules every row must keep.
create or replace function public.hospital_department_check() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.businesses b where b.id = new.business_id and b.kind in ('hospital', 'clinic')) then
    raise exception 'not_hospital';
  end if;
  if tg_op = 'UPDATE' then new.business_id := old.business_id; new.created_at := old.created_at; end if;
  return new;
end $$;
create trigger hospital_department_check before insert or update on public.hospital_departments
  for each row execute function public.hospital_department_check();

create or replace function public.department_staff_check() returns trigger
language plpgsql set search_path = '' as $$
begin
  select d.business_id into new.business_id from public.hospital_departments d where d.id = new.department_id;
  if not exists (select 1 from public.business_members m where m.business_id = new.business_id and m.user_id = new.user_id) then
    raise exception 'not_staff';
  end if;
  return new;
end $$;
create trigger department_staff_check before insert on public.department_staff
  for each row execute function public.department_staff_check();

create or replace function public.hospital_visit_check() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.hospital_departments d where d.id = new.department_id and d.business_id = new.business_id)
      then raise exception 'bad_department'; end if;
    if not exists (select 1 from public.patient_register p where p.id = new.patient_id and p.business_id = new.business_id)
      then raise exception 'bad_patient'; end if;
    -- Token: next number in this department for the day (one at a time per department and day).
    perform pg_advisory_xact_lock(hashtext(new.department_id::text || new.visit_date::text));
    select coalesce(max(v.token), 0) + 1 into new.token from public.hospital_visits v
      where v.department_id = new.department_id and v.visit_date = new.visit_date;
    new.created_by := auth.uid();
    new.created_at := now();
  else
    new.business_id := old.business_id; new.patient_id := old.patient_id; new.visit_date := old.visit_date;
    new.token := old.token; new.created_by := old.created_by; new.created_at := old.created_at;
    -- Moving a visit (OP → IP ward) stays inside the same hospital.
    if new.department_id <> old.department_id and not exists (
      select 1 from public.hospital_departments d where d.id = new.department_id and d.business_id = old.business_id)
      then raise exception 'bad_department'; end if;
    if new.status = 'admitted' and old.status <> 'admitted' then new.admitted_at := now(); new.discharged_at := null; end if;
    if new.status = 'discharged' and old.status <> 'discharged' then new.discharged_at := now(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger hospital_visit_check before insert or update on public.hospital_visits
  for each row execute function public.hospital_visit_check();

create or replace function public.hospital_order_check() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    select v.business_id into new.business_id from public.hospital_visits v where v.id = new.visit_id;
    new.created_by := auth.uid(); new.created_at := now();
    new.status := 'ordered'; new.done_by := null; new.done_at := null;
  else
    new.business_id := old.business_id; new.visit_id := old.visit_id; new.kind := old.kind;
    new.created_by := old.created_by; new.created_at := old.created_at;
    if new.status = 'done' and old.status <> 'done' then new.done_by := auth.uid(); new.done_at := now(); end if;
    if new.status <> 'done' then new.done_by := null; new.done_at := null; end if;
    if new.result_path is not null and new.result_path not like new.business_id::text || '/' || new.id::text || '/%' then
      raise exception 'bad_path';
    end if;
  end if;
  return new;
end $$;
create trigger hospital_order_check before insert or update on public.hospital_orders
  for each row execute function public.hospital_order_check();

revoke all on function public.hospital_department_check(), public.department_staff_check(),
  public.hospital_visit_check(), public.hospital_order_check() from public, anon, authenticated;

-- Row rules.
alter table public.hospital_departments enable row level security;
alter table public.department_staff enable row level security;
alter table public.hospital_visits enable row level security;
alter table public.hospital_orders enable row level security;
revoke all on public.hospital_departments, public.department_staff, public.hospital_visits, public.hospital_orders
  from anon, authenticated;
grant select, insert, update, delete on public.hospital_departments, public.hospital_visits, public.hospital_orders
  to authenticated;
grant select, insert, delete on public.department_staff to authenticated;

create policy hospital_departments_read on public.hospital_departments for select to authenticated
  using (public.is_business_member(business_id));
create policy hospital_departments_add on public.hospital_departments for insert to authenticated
  with check (public.is_hospital_manager(business_id));
create policy hospital_departments_edit on public.hospital_departments for update to authenticated
  using (public.is_hospital_manager(business_id)) with check (public.is_hospital_manager(business_id));
create policy hospital_departments_remove on public.hospital_departments for delete to authenticated
  using (public.is_hospital_manager(business_id));

create policy department_staff_read on public.department_staff for select to authenticated
  using (public.is_business_member(business_id));
create policy department_staff_add on public.department_staff for insert to authenticated
  with check (exists (select 1 from public.hospital_departments d
                      where d.id = department_id and public.is_hospital_manager(d.business_id)));
create policy department_staff_remove on public.department_staff for delete to authenticated
  using (public.is_hospital_manager(business_id));

create policy hospital_visits_read on public.hospital_visits for select to authenticated
  using (public.can_see_visit(id));
create policy hospital_visits_add on public.hospital_visits for insert to authenticated
  with check (public.is_business_member(business_id)
              and (public.is_hospital_manager(business_id) or public.in_department(department_id)));
create policy hospital_visits_edit on public.hospital_visits for update to authenticated
  using (public.can_treat_visit(id))
  with check (public.is_hospital_manager(business_id) or doctor_id = auth.uid() or public.in_department(department_id));
create policy hospital_visits_remove on public.hospital_visits for delete to authenticated
  using (public.is_hospital_manager(business_id));

create policy hospital_orders_read on public.hospital_orders for select to authenticated
  using (public.is_hospital_manager(business_id) or public.in_department_kind(business_id, kind)
         or public.can_treat_visit(visit_id));
create policy hospital_orders_add on public.hospital_orders for insert to authenticated
  with check (public.can_treat_visit(visit_id));
create policy hospital_orders_edit on public.hospital_orders for update to authenticated
  using (public.is_hospital_manager(business_id) or public.in_department_kind(business_id, kind)
         or public.can_treat_visit(visit_id))
  with check (public.is_hospital_manager(business_id) or public.in_department_kind(business_id, kind)
              or public.can_treat_visit(visit_id));
create policy hospital_orders_remove on public.hospital_orders for delete to authenticated
  using (public.is_hospital_manager(business_id));

-- Result files (lab reports, X-ray/scan reports): private bucket at <business_id>/<order_id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hospital-files', 'hospital-files', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

create or replace function public.hospital_file_ok(p_name text, p_write boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.hospital_orders o
    where o.business_id::text = split_part(p_name, '/', 1) and o.id::text = split_part(p_name, '/', 2)
      and o.kind in ('lab', 'radiology')
      and (public.is_hospital_manager(o.business_id) or public.in_department_kind(o.business_id, o.kind)
           or (not p_write and public.can_treat_visit(o.visit_id))));
$$;
revoke all on function public.hospital_file_ok(text, boolean) from public, anon;
grant execute on function public.hospital_file_ok(text, boolean) to authenticated;

create policy hospital_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'hospital-files' and public.hospital_file_ok(name, true));
create policy hospital_files_read on storage.objects for select to authenticated
  using (bucket_id = 'hospital-files' and public.hospital_file_ok(name, false));
