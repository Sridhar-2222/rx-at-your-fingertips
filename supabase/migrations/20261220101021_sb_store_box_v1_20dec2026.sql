-- Recorded into the repo on 21 Dec 2026 (branch only). These Store Box (sb_) tables were
-- already applied to the live project on 20 Dec 2026 from the Store Box test copy, with the owner's yes.
-- This file is the reviewed source of version 20261220101021. It already includes the three function
-- fixes from 20261220101135; replaying both files in order gives the same end state as live.
-- Nothing here should be re-applied to the live project.

-- SB_Supabase_Migration_20Dec2026
-- Bharose AI Store Box, version 1 job tables. Project B (fsftbvchnifshndssowe).
-- Owner's yes: "Yes, create tables" (20 Dec 2026, 3:34 PM IST).
-- ADDITIVE ONLY: new sb_* tables, one read view, sb_* functions, one new private
-- storage bucket and sb_* storage policies. No existing table, row, policy or
-- function is changed. Rollback: SB_Supabase_Rollback_20Dec2026.sql
--
-- Reused as they are (read only, never altered):
--   auth.users              = people (sign-in, phone check stays in Supabase Auth)
--   public.profiles         = people's names and language
--   public.businesses       = workspaces (the Store Box workspace is a business)
--   public.business_members = memberships (roles owner / admin / staff)
--   public.is_business_member(), public.is_business_admin() = role checks
-- Not reused, and why:
--   customer_vault.business_files: points at a different businesses table, takes
--     only kind='bill', and its schema is not reachable from the web API.
--   customer_vault.saved_items: only 'link'/'note' kinds, has a size limit trigger,
--     and its schema is not reachable from the web API.
--   So Store Box has its own sb_files and sb_saved_items, keyed to public.businesses.

-- (apply_migration runs this whole file as one transaction)

-- 1. Per-person screen settings (profiles itself is not changed)
create table public.sb_person_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  locale text not null default 'te' check (locale in ('te','en')),
  lite_glass boolean not null default false,
  reduced_motion boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Extra Store Box rules per member (which shelves and projects a staff member sees)
create table public.sb_member_scope (
  business_id uuid not null,
  user_id uuid not null,
  project_scope text[] not null default '{}',
  allowed_shelves text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (business_id, user_id),
  foreign key (business_id, user_id) references public.business_members(business_id, user_id) on delete cascade
);

-- 3. Helpers (ChatGPT, Gemini, Claude-Sridhar, Claude-Rajitha)
create table public.sb_agents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider_label text not null check (provider_label in ('ChatGPT','Gemini','Claude-Sridhar','Claude-Rajitha')),
  project_code text not null default 'AS' check (length(project_code) between 1 and 20),
  session_code text check (session_code is null or length(session_code) <= 40),
  worker_user_id uuid references auth.users(id) on delete set null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (business_id, provider_label, project_code)
);

-- 4. Jobs (work demands)
create table public.sb_work_demands (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  public_number text not null,
  msg_id text check (msg_id is null or length(msg_id) <= 70),
  demand_text text not null check (length(btrim(demand_text)) between 1 and 4000),
  created_by uuid not null references auth.users(id),
  client_request_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1,
  unique (business_id, public_number),
  unique (business_id, created_by, client_request_id)
);

-- 5. One row per helper per job
create table public.sb_assignments (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references public.sb_work_demands(id) on delete cascade,
  agent_id uuid not null references public.sb_agents(id),
  status text not null default 'waiting' check (status in ('waiting','working','done')),
  claimed_by uuid references auth.users(id),
  actual_session text check (actual_session is null or length(actual_session) <= 60),
  claimed_at timestamptz,
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (demand_id, agent_id)
);

-- 6. Private files (photos and documents), stored in bucket store-box-files
create table public.sb_files (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id),
  object_key text not null unique,
  original_name text not null check (length(original_name) between 1 and 200),
  mime text not null,
  bytes integer not null check (bytes between 0 and 10485760),
  note text check (note is null or length(note) <= 500),
  upload_state text not null default 'pending' check (upload_state in ('pending','ready','failed')),
  created_at timestamptz not null default now()
);

create table public.sb_demand_files (
  demand_id uuid not null references public.sb_work_demands(id) on delete cascade,
  file_id uuid not null references public.sb_files(id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  primary key (demand_id, file_id),
  unique (demand_id, position)
);

-- 7. Results (each return is a new version; earlier versions are kept)
create table public.sb_results (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.sb_assignments(id) on delete cascade,
  version integer not null,
  file_id uuid references public.sb_files(id),
  result_url text check (result_url is null or (length(result_url) <= 2000 and result_url ~ '^https://[^[:space:]]+$')),
  summary text check (summary is null or length(summary) <= 1000),
  returned_by uuid not null references auth.users(id),
  returned_at timestamptz not null default now(),
  access_state text not null default 'pending' check (access_state in ('pending','readable','cannot_open')),
  checked_by uuid references auth.users(id),
  checked_at timestamptz,
  unique (assignment_id, version),
  check ((file_id is null) <> (result_url is null))
);

-- 8. History of every change
create table public.sb_job_events (
  id bigint generated always as identity primary key,
  demand_id uuid not null references public.sb_work_demands(id) on delete cascade,
  assignment_id uuid references public.sb_assignments(id) on delete cascade,
  actor_id uuid not null references auth.users(id),
  action text not null,
  old_status text,
  new_status text,
  occurred_at timestamptz not null default now()
);

-- 9. Bookmarks (Saved items)
create table public.sb_saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('job','file','result','brand','ban')),
  target_id text not null check (length(target_id) <= 80),
  saved_at timestamptz not null default now(),
  unique (user_id, kind, target_id)
);

-- 10. Unanswered questions: category and time only, never the words
create table public.sb_user_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category text not null check (category in ('price','ban','generic','job','file','help','other')),
  created_at timestamptz not null default now(),
  demand_id uuid references public.sb_work_demands(id) on delete set null
);

-- 11. Help text and data releases
create table public.sb_help_articles (
  id uuid primary key default gen_random_uuid(),
  screen_code text not null,
  locale text not null check (locale in ('te','en')),
  text text not null check (length(text) <= 2000),
  source text,
  reviewed_at timestamptz,
  approved boolean not null default false
);

create table public.sb_data_releases (
  id uuid primary key default gen_random_uuid(),
  shelf text not null check (shelf in ('brands','generics','bans')),
  version text not null,
  source_url text,
  row_count integer,
  imported_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  active boolean not null default false,
  unique (shelf, version)
);
create unique index sb_data_releases_one_active on public.sb_data_releases(shelf) where active;

-- Indexes for the lists
create index sb_work_demands_biz_time on public.sb_work_demands(business_id, created_at desc);
create index sb_assignments_demand on public.sb_assignments(demand_id);
create index sb_assignments_agent on public.sb_assignments(agent_id);
create index sb_results_assignment on public.sb_results(assignment_id);
create index sb_job_events_demand on public.sb_job_events(demand_id, occurred_at);
create index sb_files_biz on public.sb_files(business_id, created_at desc);
create index sb_files_owner on public.sb_files(owner_id);
create index sb_demand_files_file on public.sb_demand_files(file_id);
create index sb_saved_items_biz on public.sb_saved_items(business_id);
create index sb_user_requests_biz on public.sb_user_requests(business_id);
create index sb_agents_worker on public.sb_agents(worker_user_id);
create index sb_job_events_assignment on public.sb_job_events(assignment_id);
create index sb_job_events_actor on public.sb_job_events(actor_id);
create index sb_work_demands_creator on public.sb_work_demands(created_by);
create index sb_assignments_claimed on public.sb_assignments(claimed_by);
create index sb_results_file on public.sb_results(file_id);
create index sb_results_returned on public.sb_results(returned_by);
create index sb_results_checked on public.sb_results(checked_by);
create index sb_user_requests_demand on public.sb_user_requests(demand_id);
create index sb_data_releases_approver on public.sb_data_releases(approved_by);

-- ---------- Who can see a job ----------
-- Owners/admins see every job in their workspace. Staff see jobs they made, or
-- jobs given to a helper they work as. Customers (no membership) see nothing.
create function public.sb_can_see_demand(p_demand uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.sb_work_demands d
    where d.id = p_demand
      and public.is_business_member(d.business_id)
      and ( public.is_business_admin(d.business_id)
            or d.created_by = auth.uid()
            or exists (select 1 from public.sb_assignments a join public.sb_agents g on g.id = a.agent_id
                       where a.demand_id = d.id and g.worker_user_id = auth.uid()) )
  );
$$;

create function public.sb_can_see_file(p_file uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.sb_files f
    where f.id = p_file
      and public.is_business_member(f.business_id)
      and ( f.owner_id = auth.uid()
            or public.is_business_admin(f.business_id)
            or exists (select 1 from public.sb_demand_files df where df.file_id = f.id and public.sb_can_see_demand(df.demand_id))
            or exists (select 1 from public.sb_results r join public.sb_assignments a on a.id = r.assignment_id
                       where r.file_id = f.id and public.sb_can_see_demand(a.demand_id)) )
  );
$$;

-- ---------- Row-level security ----------
alter table public.sb_person_prefs  enable row level security;
alter table public.sb_member_scope  enable row level security;
alter table public.sb_agents        enable row level security;
alter table public.sb_work_demands  enable row level security;
alter table public.sb_assignments   enable row level security;
alter table public.sb_files         enable row level security;
alter table public.sb_demand_files  enable row level security;
alter table public.sb_results       enable row level security;
alter table public.sb_job_events    enable row level security;
alter table public.sb_saved_items   enable row level security;
alter table public.sb_user_requests enable row level security;
alter table public.sb_help_articles enable row level security;
alter table public.sb_data_releases enable row level security;

-- Nobody signed out reaches any Store Box table
revoke all on public.sb_person_prefs, public.sb_member_scope, public.sb_agents, public.sb_work_demands,
  public.sb_assignments, public.sb_files, public.sb_demand_files, public.sb_results, public.sb_job_events,
  public.sb_saved_items, public.sb_user_requests, public.sb_help_articles, public.sb_data_releases from anon;

create policy sb_prefs_own on public.sb_person_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy sb_scope_read on public.sb_member_scope for select to authenticated
  using (user_id = (select auth.uid()) or public.is_business_admin(business_id));
create policy sb_scope_admin_write on public.sb_member_scope for all to authenticated
  using (public.is_business_admin(business_id)) with check (public.is_business_admin(business_id));

create policy sb_agents_read on public.sb_agents for select to authenticated
  using (public.is_business_member(business_id));
create policy sb_agents_admin_write on public.sb_agents for all to authenticated
  using (public.is_business_admin(business_id)) with check (public.is_business_admin(business_id));

-- Jobs, assignments, results and events: read here, write only through the sb_* functions below
create policy sb_demands_read on public.sb_work_demands for select to authenticated
  using (public.sb_can_see_demand(id));
create policy sb_assignments_read on public.sb_assignments for select to authenticated
  using (public.sb_can_see_demand(demand_id));
create policy sb_results_read on public.sb_results for select to authenticated
  using (exists (select 1 from public.sb_assignments a where a.id = assignment_id and public.sb_can_see_demand(a.demand_id)));
create policy sb_events_read on public.sb_job_events for select to authenticated
  using (public.sb_can_see_demand(demand_id));

create policy sb_files_read on public.sb_files for select to authenticated
  using (public.sb_can_see_file(id));
create policy sb_files_insert on public.sb_files for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.is_business_member(business_id));
create policy sb_files_update_own on public.sb_files for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy sb_demand_files_read on public.sb_demand_files for select to authenticated
  using (public.sb_can_see_demand(demand_id));

create policy sb_saved_own on public.sb_saved_items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_business_member(business_id));

create policy sb_requests_insert on public.sb_user_requests for insert to authenticated
  with check (public.is_business_member(business_id));
create policy sb_requests_admin_read on public.sb_user_requests for select to authenticated
  using (public.is_business_admin(business_id));

create policy sb_help_read on public.sb_help_articles for select to authenticated
  using (approved);

create policy sb_releases_read on public.sb_data_releases for select to authenticated
  using (true);

-- ---------- Actions (each one is a single all-or-nothing step) ----------
create function public.sb_status_of(p_demand uuid)
returns text language sql stable set search_path = public, pg_temp as $$
  select case
    when count(*) = 0 then 'waiting'
    when bool_and(status = 'done') then 'done'
    when bool_or(status <> 'waiting') then 'working'
    else 'waiting' end
  from public.sb_assignments where demand_id = p_demand;
$$;

-- Save to queue. Same client_request_id twice returns the first job (no double jobs).
create function public.sb_create_demand(p_business uuid, p_text text, p_msg_id text,
  p_client_request_id uuid, p_targets text[], p_file_ids uuid[] default '{}')
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_num text; v_agent record; v_n int := 0; v_targets text[]; i int;
begin
  if v_uid is null or not public.is_business_member(p_business) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select id into v_id from public.sb_work_demands
   where business_id = p_business and created_by = v_uid and client_request_id = p_client_request_id;
  if v_id is not null then return v_id; end if;

  if p_targets is null or cardinality(p_targets) = 0 then raise exception 'choose who this is for'; end if;
  if 'All' = any(p_targets) then
    if not public.is_business_admin(p_business) then raise exception 'only owners choose All' using errcode = '42501'; end if;
    v_targets := array['ChatGPT','Gemini','Claude-Sridhar','Claude-Rajitha'];
  else
    v_targets := p_targets;
  end if;
  if cardinality(coalesce(p_file_ids,'{}')) > 5 then raise exception 'up to 5 files'; end if;

  for i in 1..5 loop
    v_num := 'SB-' || to_char(now() at time zone 'Asia/Kolkata','YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text),1,4));
    exit when not exists (select 1 from public.sb_work_demands where business_id = p_business and public_number = v_num);
  end loop;

  insert into public.sb_work_demands(business_id, public_number, msg_id, demand_text, created_by, client_request_id)
  values (p_business, v_num, nullif(btrim(p_msg_id),''), btrim(p_text), v_uid, p_client_request_id)
  returning id into v_id;

  for v_agent in select id from public.sb_agents
                  where business_id = p_business and enabled and provider_label = any(v_targets) loop
    insert into public.sb_assignments(demand_id, agent_id) values (v_id, v_agent.id);
    v_n := v_n + 1;
  end loop;
  if v_n <> cardinality(v_targets) then
    raise exception 'a chosen helper is not set up in this workspace';  -- whole save is undone
  end if;

  if cardinality(coalesce(p_file_ids,'{}')) > 0 then
    insert into public.sb_demand_files(demand_id, file_id, position)
    select v_id, f.id, row_number() over (order by t.ord)
      from unnest(p_file_ids) with ordinality t(fid, ord)
      join public.sb_files f on f.id = t.fid and f.business_id = p_business and f.owner_id = v_uid;
  end if;

  insert into public.sb_job_events(demand_id, actor_id, action, new_status) values (v_id, v_uid, 'created', 'waiting');
  return v_id;
end $$;

-- Edit, only while no helper has started
create function public.sb_edit_demand(p_demand uuid, p_text text, p_msg_id text, p_revision int)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); d public.sb_work_demands;
begin
  select * into d from public.sb_work_demands where id = p_demand for update;
  if v_uid is null or d.id is null or not public.is_business_member(d.business_id)
     or not (public.is_business_admin(d.business_id) or d.created_by = v_uid) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.sb_assignments where demand_id = p_demand and status <> 'waiting') then
    raise exception 'work already started';
  end if;
  if d.revision <> p_revision then raise exception 'changed by someone else, refresh'; end if;
  update public.sb_work_demands set demand_text = btrim(p_text), msg_id = nullif(btrim(p_msg_id),''),
         revision = revision + 1, updated_at = now() where id = p_demand;
  insert into public.sb_job_events(demand_id, actor_id, action) values (p_demand, v_uid, 'edited');
  return d.revision + 1;
end $$;

-- Accept (staff who work as that helper) or Record start (owner, for outside AI sessions).
-- Only one wins: the update only happens while the row is still waiting.
create function public.sb_start_assignment(p_assignment uuid, p_actual_session text default null)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); a record; v_rows int;
begin
  select s.id, s.demand_id, s.status, g.worker_user_id, d.business_id into a
    from public.sb_assignments s join public.sb_agents g on g.id = s.agent_id
    join public.sb_work_demands d on d.id = s.demand_id where s.id = p_assignment;
  if v_uid is null or a.id is null or not public.is_business_member(a.business_id)
     or not (public.is_business_admin(a.business_id) or coalesce(a.worker_user_id = v_uid, false)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.sb_assignments set status = 'working', claimed_by = v_uid, claimed_at = now(),
         actual_session = nullif(btrim(p_actual_session),''), updated_at = now()
   where id = p_assignment and status = 'waiting';
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return (select status from public.sb_assignments where id = p_assignment); end if;
  insert into public.sb_job_events(demand_id, assignment_id, actor_id, action, old_status, new_status)
  values (a.demand_id, p_assignment, v_uid, 'started', 'waiting', 'working');
  return 'working';
end $$;

-- Add result: a file, or an https link. A file counts as readable at once;
-- a link stays Working until the owner confirms it opens.
create function public.sb_add_result(p_assignment uuid, p_url text, p_file uuid, p_summary text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); a record; v_id uuid; v_ver int; v_state text;
begin
  select s.id, s.demand_id, s.status, g.worker_user_id, d.business_id into a
    from public.sb_assignments s join public.sb_agents g on g.id = s.agent_id
    join public.sb_work_demands d on d.id = s.demand_id where s.id = p_assignment for update of s;
  if v_uid is null or a.id is null or not public.is_business_member(a.business_id)
     or not (public.is_business_admin(a.business_id) or coalesce(a.worker_user_id = v_uid, false)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if a.status = 'waiting' then raise exception 'record the start first'; end if;
  if p_file is not null and not exists (select 1 from public.sb_files where id = p_file and business_id = a.business_id and upload_state = 'ready') then
    raise exception 'file not ready';
  end if;
  v_state := case when p_file is not null then 'readable' else 'pending' end;
  select coalesce(max(version),0) + 1 into v_ver from public.sb_results where assignment_id = p_assignment;
  insert into public.sb_results(assignment_id, version, file_id, result_url, summary, returned_by, access_state)
  values (p_assignment, v_ver, p_file, nullif(btrim(p_url),''), p_summary, v_uid, v_state) returning id into v_id;
  insert into public.sb_job_events(demand_id, assignment_id, actor_id, action) values (a.demand_id, p_assignment, v_uid, 'result_added');
  if v_state = 'readable' and a.status <> 'done' then
    update public.sb_assignments set status = 'done', completed_at = now(), updated_at = now() where id = p_assignment;
    insert into public.sb_job_events(demand_id, assignment_id, actor_id, action, old_status, new_status)
    values (a.demand_id, p_assignment, v_uid, 'completed', a.status, 'done');
  end if;
  return v_id;
end $$;

-- Owner opened the link: Opens -> assignment Done; Cannot open -> stays Working
create function public.sb_check_result(p_result uuid, p_opens boolean)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); r record;
begin
  select x.id, x.assignment_id, s.demand_id, s.status, d.business_id into r
    from public.sb_results x join public.sb_assignments s on s.id = x.assignment_id
    join public.sb_work_demands d on d.id = s.demand_id where x.id = p_result for update of s;
  if r.id is null or not public.is_business_admin(r.business_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.sb_results set access_state = case when p_opens then 'readable' else 'cannot_open' end,
         checked_by = v_uid, checked_at = now() where id = p_result;
  insert into public.sb_job_events(demand_id, assignment_id, actor_id, action)
  values (r.demand_id, r.assignment_id, v_uid, case when p_opens then 'link_opens' else 'link_cannot_open' end);
  if p_opens and r.status <> 'done' then
    update public.sb_assignments set status = 'done', completed_at = now(), updated_at = now() where id = r.assignment_id;
    insert into public.sb_job_events(demand_id, assignment_id, actor_id, action, old_status, new_status)
    values (r.demand_id, r.assignment_id, v_uid, 'completed', r.status, 'done');
    return 'done';
  end if;
  return (select status from public.sb_assignments where id = r.assignment_id);
end $$;

-- Only signed-in people may call the actions (each one checks membership itself)
revoke execute on function public.sb_can_see_demand(uuid), public.sb_can_see_file(uuid), public.sb_status_of(uuid),
  public.sb_create_demand(uuid,text,text,uuid,text[],uuid[]), public.sb_edit_demand(uuid,text,text,int),
  public.sb_start_assignment(uuid,text), public.sb_add_result(uuid,text,uuid,text),
  public.sb_check_result(uuid,boolean) from public, anon;
grant execute on function public.sb_can_see_demand(uuid), public.sb_can_see_file(uuid), public.sb_status_of(uuid),
  public.sb_create_demand(uuid,text,text,uuid,text[],uuid[]), public.sb_edit_demand(uuid,text,text,int),
  public.sb_start_assignment(uuid,text), public.sb_add_result(uuid,text,uuid,text),
  public.sb_check_result(uuid,boolean) to authenticated;

-- ---------- Read view for the job list ----------
create view public.store_box_requests with (security_invoker = true) as
select d.id as demand_id, d.business_id, d.public_number, d.msg_id, d.demand_text, d.created_by, d.created_at, d.updated_at,
       coalesce(array_agg(g.provider_label order by g.provider_label) filter (where g.id is not null), '{}') as to_agent,
       public.sb_status_of(d.id) as status,
       count(a.id) filter (where a.status = 'done') as done_count,
       count(a.id) as total_count,
       (select coalesce(array_agg(r.id order by r.returned_at desc), '{}') from public.sb_results r
          join public.sb_assignments a2 on a2.id = r.assignment_id
         where a2.demand_id = d.id and r.access_state = 'readable') as readable_result_ids
from public.sb_work_demands d
left join public.sb_assignments a on a.demand_id = d.id
left join public.sb_agents g on g.id = a.agent_id
group by d.id;
revoke all on public.store_box_requests from anon;
grant select on public.store_box_requests to authenticated;

-- ---------- Private file bucket ----------
-- Path: <business_id>/<user_id>/<file name>. Up to 10 MB; photos, PDF, CSV, XLSX, DOCX, TXT.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-box-files', 'store-box-files', false, 10485760,
  array['image/jpeg','image/png','image/webp','image/heic','application/pdf','text/csv','text/plain',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

-- Safe path check: never errors on other apps' file names (CASE checks the bucket first)
create function public.sb_path_ok(p_bucket text, p_name text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when p_bucket <> 'store-box-files' then false
    when coalesce((storage.foldername(p_name))[1],'') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then false
    when coalesce((storage.foldername(p_name))[2],'') <> coalesce(auth.uid()::text,'-') then false
    else public.is_business_member(((storage.foldername(p_name))[1])::uuid) end;
$$;
revoke execute on function public.sb_path_ok(text,text) from public, anon;
grant execute on function public.sb_path_ok(text,text) to authenticated;

create policy sb_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'store-box-files' and public.sb_path_ok(bucket_id, name));
create policy sb_files_download on storage.objects for select to authenticated
  using (bucket_id = 'store-box-files'
         and exists (select 1 from public.sb_files f where f.object_key = name and public.sb_can_see_file(f.id)));

