-- Central owner improvement register. Observations are private to their author unless the
-- existing platform-owner allow-list says otherwise; there is intentionally no anon access.
create table public.owner_observations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  route text not null check (length(route) between 1 and 200),
  department text not null default '' check (length(department) <= 120),
  service text not null default '' check (length(service) <= 120),
  observation text not null check (length(observation) between 1 and 20000),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'blocked', 'resolved')),
  responsibility text not null default '' check (length(responsibility) <= 160),
  external_dependency text check (external_dependency is null or length(external_dependency) <= 500),
  developer_response text check (developer_response is null or length(developer_response) <= 20000),
  resolution_notes text check (resolution_notes is null or length(resolution_notes) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index owner_observations_created_by_idx on public.owner_observations (created_by, created_at desc);
create index owner_observations_register_idx on public.owner_observations (department, service, status, priority);

alter table public.owner_observations enable row level security;
revoke all on public.owner_observations from public, anon, authenticated;
grant select, insert, update on public.owner_observations to authenticated;
grant all on public.owner_observations to service_role;

create policy owner_observations_select on public.owner_observations for select to authenticated
  using (created_by = auth.uid() or public.is_platform_owner());
create policy owner_observations_insert on public.owner_observations for insert to authenticated
  with check (created_by = auth.uid());
create policy owner_observations_update on public.owner_observations for update to authenticated
  using (created_by = auth.uid() or public.is_platform_owner())
  with check (created_by = auth.uid() or public.is_platform_owner());

create trigger owner_observations_touch before update on public.owner_observations
  for each row execute function public.touch_updated_at();
