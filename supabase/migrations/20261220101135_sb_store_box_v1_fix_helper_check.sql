-- Fix: a helper with no linked worker (outside AI) must not be startable by staff.
create or replace function public.sb_start_assignment(p_assignment uuid, p_actual_session text default null)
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

create or replace function public.sb_add_result(p_assignment uuid, p_url text, p_file uuid, p_summary text)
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

create or replace function public.sb_edit_demand(p_demand uuid, p_text text, p_msg_id text, p_revision int)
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