-- Rx Desk: delegation with evidence, a qualified-pharmacist marker per staff member, and the Benefits Tracker
-- (owner job card "RX FINGERTIP CUSTOMER-CENTRIC REDESIGN", 4 Dec 2026). Additive only: no existing table, row,
-- policy or function changes. Rules mirrored in src/lib/rx-desk.ts (bun tests) and checked by
-- supabase/tests/99zzb_rx_desk.sql.
--
-- Statuses: assigned -> in_progress -> submitted -> verified -> completed (or cancelled).
-- A staff member's "submit" never verifies: only an owner/admin who is NOT the assignee can verify, and a submission
-- whose automatic checks found problems needs a written reason to verify anyway.
-- Money is stored in paise. Estimated and realised benefits are separate rows; one task gives at most one row per
-- benefit kind (an estimate is upgraded in place to realised), so nothing is counted twice.

-- ---------- task kinds (same table as TASK_KINDS in src/lib/rx-desk.ts) ----------
create or replace function public.rxd_kind_spec(p_kind text) returns jsonb
language sql immutable set search_path = public as $$
  select case p_kind
    when 'shortage_photo'     then '{"photos":1,"regulated":false,"counts":["items"],"money":[],"required":[]}'
    when 'invoice_photo'      then '{"photos":1,"regulated":false,"counts":["invoices"],"money":[],"required":["invoices"]}'
    when 'availability_check' then '{"photos":0,"regulated":false,"counts":["checked","available","missing"],"money":[],"required":["checked","available","missing"]}'
    when 'expiry_check'       then '{"photos":0,"regulated":false,"counts":["checked","near_expiry"],"money":["value"],"required":["checked","near_expiry"]}'
    when 'unavailable_record' then '{"photos":0,"regulated":false,"counts":["asked"],"money":[],"required":["asked"],"text":"items_text"}'
    when 'pending_supply'     then '{"photos":0,"regulated":false,"counts":["checked","received","pending"],"money":[],"required":["checked","received","pending"]}'
    when 'daily_closing'      then '{"photos":0,"regulated":false,"counts":[],"money":["cash","upi","expenses"],"required":[]}'
    when 'stock_count'        then '{"photos":0,"regulated":false,"counts":["counted","mismatches"],"money":[],"required":["counted","mismatches"]}'
    when 'special_register'   then '{"photos":1,"regulated":true,"counts":["entries","problems"],"money":[],"required":["entries","problems"]}'
    when 'custom'             then '{"photos":1,"regulated":false,"counts":[],"money":[],"required":[],"text":"note"}'
  end::jsonb $$;

-- ---------- automatic checks on a submission (same rules as checkEvidence in src/lib/rx-desk.ts) ----------
-- Raises bad_evidence for unknown keys or wrong types (the app never sends those); returns {ok, problems[]} for
-- incomplete or inconsistent work, which is allowed to be submitted but is shown to the owner as an exception.
create or replace function public.rxd_check(p_kind text, p_ev jsonb, p_photos int) returns jsonb
language plpgsql immutable set search_path = public as $$
declare
  spec jsonb := public.rxd_kind_spec(p_kind);
  ev jsonb := coalesce(p_ev, '{}'::jsonb);
  probs text[] := '{}';
  k text; v jsonb; need_photos int;
  allowed text[];
  n jsonb := '{}'::jsonb; -- numbers by key
begin
  if spec is null then raise exception 'bad_kind'; end if;
  if jsonb_typeof(ev) <> 'object' then raise exception 'bad_evidence'; end if;
  allowed := array(select jsonb_array_elements_text(spec->'counts')) || array(select jsonb_array_elements_text(spec->'money'))
    || array['note','items_text','unsure'];
  for k, v in select * from jsonb_each(ev) loop
    if not k = any(allowed) then raise exception 'bad_evidence'; end if;
    if k in ('note','items_text') then
      if jsonb_typeof(v) <> 'string' or length(v #>> '{}') > 1000 then raise exception 'bad_evidence'; end if;
    elsif k = 'unsure' then
      if jsonb_typeof(v) <> 'boolean' then raise exception 'bad_evidence'; end if;
    else
      if jsonb_typeof(v) <> 'number' then raise exception 'bad_evidence'; end if;
      if (v #>> '{}')::numeric < 0 then probs := probs || ('negative:' || k); end if;
      if spec->'counts' ? k and ((v #>> '{}')::numeric <> trunc((v #>> '{}')::numeric) or (v #>> '{}')::numeric > 100000) then
        raise exception 'bad_evidence';
      end if;
      if spec->'money' ? k and (v #>> '{}')::numeric > 10000000 then raise exception 'bad_evidence'; end if;
      n := n || jsonb_build_object(k, (v #>> '{}')::numeric);
    end if;
  end loop;

  for k in select jsonb_array_elements_text(spec->'required') loop
    if not n ? k then probs := probs || ('missing:' || k); end if;
  end loop;
  if spec->>'text' = 'note' and length(btrim(coalesce(ev->>'note', ''))) < 3 then probs := probs || 'note_missing'::text; end if;
  if spec->>'text' = 'items_text' and length(btrim(coalesce(ev->>'items_text', ''))) < 2 then probs := probs || 'items_missing'::text; end if;

  need_photos := (spec->>'photos')::int;
  if p_kind = 'expiry_check' and coalesce((n->>'near_expiry')::numeric, 0) > 0 then need_photos := 1; end if;
  if p_kind = 'stock_count' and coalesce((n->>'mismatches')::numeric, 0) > 0 then need_photos := 1; end if;
  if coalesce(p_photos, 0) < need_photos then probs := probs || 'photo_missing'::text; end if;

  if p_kind = 'availability_check' and n ?& array['checked','available','missing']
     and (n->>'available')::numeric + (n->>'missing')::numeric <> (n->>'checked')::numeric then probs := probs || 'counts_dont_add_up'::text; end if;
  if p_kind = 'pending_supply' and n ?& array['checked','received','pending']
     and (n->>'received')::numeric + (n->>'pending')::numeric <> (n->>'checked')::numeric then probs := probs || 'counts_dont_add_up'::text; end if;
  if p_kind = 'expiry_check' and n ?& array['checked','near_expiry'] and (n->>'near_expiry')::numeric > (n->>'checked')::numeric then probs := probs || 'counts_dont_add_up'::text; end if;
  if p_kind = 'stock_count' and n ?& array['counted','mismatches'] and (n->>'mismatches')::numeric > (n->>'counted')::numeric then probs := probs || 'counts_dont_add_up'::text; end if;
  if p_kind = 'special_register' and n ?& array['entries','problems'] and (n->>'problems')::numeric > (n->>'entries')::numeric then probs := probs || 'counts_dont_add_up'::text; end if;
  if p_kind = 'daily_closing' and not (n ? 'cash' or n ? 'upi') then probs := probs || 'cash_missing'::text; end if;
  if coalesce((ev->>'unsure')::boolean, false) then probs := probs || 'staff_unsure'::text; end if;

  return jsonb_build_object('ok', cardinality(probs) = 0, 'problems', to_jsonb(probs));
end $$;

-- ---------- staff details for the desk (qualified pharmacist marker) ----------
create table public.rxd_staff (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null,
  pharmacist boolean not null default false,
  updated_by uuid not null,
  updated_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
alter table public.rxd_staff enable row level security;
create policy rxd_staff_read on public.rxd_staff for select to authenticated using (public.is_business_member(business_id));
revoke all on public.rxd_staff from anon, authenticated;
grant select on public.rxd_staff to authenticated;
grant all on public.rxd_staff to service_role;

-- ---------- tasks ----------
create table public.rxd_tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (public.rxd_kind_spec(kind) is not null),
  title text not null check (length(btrim(title)) between 2 and 160),
  note text check (note is null or length(note) <= 500),
  assigned_to uuid not null,
  created_by uuid not null,
  due_at timestamptz not null,
  status text not null default 'assigned' check (status in ('assigned','in_progress','submitted','verified','completed','cancelled')),
  evidence jsonb,
  photos text[] not null default '{}' check (cardinality(photos) <= 10),
  check_result jsonb,
  submitted_at timestamptz,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text check (review_note is null or length(review_note) <= 500),
  sent_back int not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rxd_tasks_business_status on public.rxd_tasks (business_id, status);
create index rxd_tasks_assignee_status on public.rxd_tasks (assigned_to, status);
alter table public.rxd_tasks enable row level security;
-- Owners/admins see the shop's tasks; a staff member sees only tasks assigned to them.
create policy rxd_tasks_read on public.rxd_tasks for select to authenticated
  using (public.is_business_admin(business_id) or (assigned_to = auth.uid() and public.is_business_member(business_id)));
revoke all on public.rxd_tasks from anon, authenticated;
grant select on public.rxd_tasks to authenticated;
grant all on public.rxd_tasks to service_role;

-- ---------- benefits ----------
create table public.rxd_benefits (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('saving','gp_recovered','expiry_prevented','capital_recovered','time_saved')),
  basis text not null check (basis in ('estimated','realised')),
  amount_paise bigint check (amount_paise is null or amount_paise between 0 and 1000000000000),
  minutes int check (minutes is null or minutes between 0 and 100000),
  task_id uuid references public.rxd_tasks(id) on delete set null,
  note text not null check (length(btrim(note)) between 3 and 300),
  recorded_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'time_saved') = (minutes is not null) and (kind = 'time_saved') = (amount_paise is null))
);
-- One row per task per kind: an estimate becomes realised in place, never a second row.
create unique index rxd_benefits_once on public.rxd_benefits (business_id, kind, task_id) where task_id is not null;
alter table public.rxd_benefits enable row level security;
create policy rxd_benefits_read on public.rxd_benefits for select to authenticated using (public.is_business_admin(business_id));
revoke all on public.rxd_benefits from anon, authenticated;
grant select on public.rxd_benefits to authenticated;
grant all on public.rxd_benefits to service_role;

-- ---------- evidence photos: private bucket <business>/<task>/<uuid>.<ext> ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rxd-evidence', 'rxd-evidence', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.rxd_evidence_ok(p_name text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p_name, '/'); t public.rxd_tasks;
begin
  if cardinality(parts) <> 3 or parts[3] !~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|pdf)$' then return false; end if;
  begin
    select * into t from public.rxd_tasks where id = parts[2]::uuid and business_id = parts[1]::uuid;
  exception when invalid_text_representation then return false;
  end;
  if t.id is null then return false; end if;
  if p_write then
    return t.assigned_to = auth.uid() and t.status in ('assigned','in_progress') and public.is_business_member(t.business_id);
  end if;
  return public.is_business_admin(t.business_id) or (t.assigned_to = auth.uid() and public.is_business_member(t.business_id));
end $$;

drop policy if exists rxd_evidence_upload on storage.objects;
drop policy if exists rxd_evidence_read on storage.objects;
drop policy if exists rxd_evidence_delete on storage.objects;
create policy rxd_evidence_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'rxd-evidence' and public.rxd_evidence_ok(name, true));
create policy rxd_evidence_read on storage.objects for select to authenticated
  using (bucket_id = 'rxd-evidence' and public.rxd_evidence_ok(name, false));
create policy rxd_evidence_delete on storage.objects for delete to authenticated
  using (bucket_id = 'rxd-evidence' and public.rxd_evidence_ok(name, true));

-- ---------- functions (the only way to write) ----------
create or replace function public.rxd_log(p_business uuid, p_entity uuid, p_action text, p_details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'rxd_task', p_entity, p_action, coalesce(p_details, '{}'::jsonb)) $$;

create or replace function public.rxd_set_staff(p_business uuid, p_user uuid, p_pharmacist boolean) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = p_user) then raise exception 'not_member'; end if;
  insert into public.rxd_staff(business_id, user_id, pharmacist, updated_by) values (p_business, p_user, coalesce(p_pharmacist, false), auth.uid())
  on conflict (business_id, user_id) do update set pharmacist = excluded.pharmacist, updated_by = excluded.updated_by, updated_at = now();
  perform public.rxd_log(p_business, p_user, 'set_pharmacist', jsonb_build_object('pharmacist', coalesce(p_pharmacist, false)));
  return 'ok';
end $$;

-- Members of the shop with role and the pharmacist marker (for the task picker and the staff screen).
create or replace function public.rxd_list_staff(p_business uuid)
returns table(user_id uuid, email text, full_name text, role text, pharmacist boolean)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.email, p.full_name, m.role, coalesce(s.pharmacist, false)
  from public.business_members m
  left join public.profiles p on p.user_id = m.user_id
  left join public.rxd_staff s on s.business_id = m.business_id and s.user_id = m.user_id
  where m.business_id = p_business and public.is_business_member(p_business)
  order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, p.email $$;

create or replace function public.rxd_create_task(p_business uuid, p_kind text, p_title text, p_note text, p_assignee uuid, p_due timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare spec jsonb := public.rxd_kind_spec(p_kind); new_id uuid;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if spec is null then raise exception 'bad_kind'; end if;
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = p_assignee) then raise exception 'not_member'; end if;
  if (spec->>'regulated')::boolean and not exists (select 1 from public.rxd_staff where business_id = p_business and user_id = p_assignee and pharmacist) then
    raise exception 'needs_pharmacist';
  end if;
  if p_due is null or p_due < now() - interval '1 hour' or p_due > now() + interval '31 days' then raise exception 'bad_due'; end if;
  if (select count(*) from public.rxd_tasks where business_id = p_business and status in ('assigned','in_progress','submitted')) >= 200 then
    raise exception 'too_many';
  end if;
  insert into public.rxd_tasks(business_id, kind, title, note, assigned_to, created_by, due_at)
  values (p_business, p_kind, btrim(p_title), nullif(btrim(coalesce(p_note, '')), ''), p_assignee, auth.uid(), p_due)
  returning id into new_id;
  perform public.rxd_log(p_business, new_id, 'create', jsonb_build_object('kind', p_kind, 'assignee', p_assignee));
  return new_id;
end $$;

create or replace function public.rxd_start_task(p_task uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t public.rxd_tasks;
begin
  select * into t from public.rxd_tasks where id = p_task for update;
  if t.id is null or t.assigned_to <> auth.uid() or not public.is_business_member(t.business_id) then raise exception 'not_allowed'; end if;
  if t.status = 'in_progress' then return 'ok'; end if;
  if t.status <> 'assigned' then raise exception 'bad_state'; end if;
  update public.rxd_tasks set status = 'in_progress', updated_at = now() where id = p_task;
  perform public.rxd_log(t.business_id, p_task, 'start', '{}');
  return 'ok';
end $$;

create or replace function public.rxd_submit_task(p_task uuid, p_evidence jsonb, p_photos text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t public.rxd_tasks; res jsonb; ph text[] := coalesce(p_photos, '{}'); x text;
begin
  select * into t from public.rxd_tasks where id = p_task for update;
  if t.id is null or t.assigned_to <> auth.uid() or not public.is_business_member(t.business_id) then raise exception 'not_allowed'; end if;
  if t.status not in ('assigned','in_progress') then raise exception 'bad_state'; end if;
  if cardinality(ph) > 10 then raise exception 'too_many_photos'; end if;
  -- Every photo must be an uploaded file of THIS task (no made-up paths).
  foreach x in array ph loop
    if x not like t.business_id::text || '/' || t.id::text || '/%'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'rxd-evidence' and o.name = x) then
      raise exception 'bad_photo';
    end if;
  end loop;
  res := public.rxd_check(t.kind, p_evidence, cardinality(ph));
  update public.rxd_tasks set status = 'submitted', evidence = coalesce(p_evidence, '{}'::jsonb), photos = ph, check_result = res,
    submitted_at = now(), updated_at = now() where id = p_task;
  perform public.rxd_log(t.business_id, p_task, 'submit', jsonb_build_object('ok', res->'ok'));
  return res;
end $$;

-- Owner/admin review: 'verify' (needs a reason when the checks found problems) or 'send_back' (needs a note).
create or replace function public.rxd_review_task(p_task uuid, p_decision text, p_note text) returns text
language plpgsql security definer set search_path = public as $$
declare t public.rxd_tasks; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select * into t from public.rxd_tasks where id = p_task for update;
  if t.id is null or not public.is_business_admin(t.business_id) then raise exception 'not_allowed'; end if;
  if t.status <> 'submitted' then raise exception 'bad_state'; end if;
  if t.assigned_to = auth.uid() then raise exception 'own_task'; end if;
  if length(coalesce(v_note, '')) > 500 then raise exception 'note_too_long'; end if;
  if p_decision = 'verify' then
    if not coalesce((t.check_result->>'ok')::boolean, false) and v_note is null then raise exception 'reason_needed'; end if;
    update public.rxd_tasks set status = 'verified', reviewed_by = auth.uid(), reviewed_at = now(), review_note = v_note, updated_at = now() where id = p_task;
  elsif p_decision = 'send_back' then
    if v_note is null then raise exception 'reason_needed'; end if;
    update public.rxd_tasks set status = 'in_progress', reviewed_by = auth.uid(), reviewed_at = now(), review_note = v_note,
      sent_back = sent_back + 1, updated_at = now() where id = p_task;
  else
    raise exception 'bad_decision';
  end if;
  perform public.rxd_log(t.business_id, p_task, p_decision, jsonb_build_object('note', v_note));
  return 'ok';
end $$;

create or replace function public.rxd_complete_task(p_task uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t public.rxd_tasks;
begin
  select * into t from public.rxd_tasks where id = p_task for update;
  if t.id is null or not public.is_business_admin(t.business_id) then raise exception 'not_allowed'; end if;
  if t.status <> 'verified' then raise exception 'bad_state'; end if;
  update public.rxd_tasks set status = 'completed', completed_at = now(), updated_at = now() where id = p_task;
  perform public.rxd_log(t.business_id, p_task, 'complete', '{}');
  return 'ok';
end $$;

create or replace function public.rxd_cancel_task(p_task uuid, p_note text) returns text
language plpgsql security definer set search_path = public as $$
declare t public.rxd_tasks;
begin
  select * into t from public.rxd_tasks where id = p_task for update;
  if t.id is null or not public.is_business_admin(t.business_id) then raise exception 'not_allowed'; end if;
  if t.status in ('completed','cancelled') then raise exception 'bad_state'; end if;
  update public.rxd_tasks set status = 'cancelled', review_note = nullif(btrim(coalesce(p_note, '')), ''), updated_at = now() where id = p_task;
  perform public.rxd_log(t.business_id, p_task, 'cancel', '{}');
  return 'ok';
end $$;

-- Benefits: realised money linked to a task needs that task verified or completed; realised money without a task
-- is the owner's own figure from the books and must carry a note saying where it came from. An estimate for the
-- same task + kind is upgraded in place, so the tracker never counts one saving twice.
create or replace function public.rxd_record_benefit(p_business uuid, p_kind text, p_basis text, p_amount_paise bigint,
  p_minutes int, p_task uuid, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cur public.rxd_benefits; t public.rxd_tasks; new_id uuid;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if p_basis not in ('estimated','realised') then raise exception 'bad_basis'; end if;
  if p_task is not null then
    select * into t from public.rxd_tasks where id = p_task and business_id = p_business;
    if t.id is null then raise exception 'not_found'; end if;
    if p_basis = 'realised' and t.status not in ('verified','completed') then raise exception 'task_not_verified'; end if;
    select * into cur from public.rxd_benefits where business_id = p_business and kind = p_kind and task_id = p_task for update;
    if cur.id is not null then
      if cur.basis = 'realised' then raise exception 'already_recorded'; end if;
      update public.rxd_benefits set basis = p_basis, amount_paise = p_amount_paise, minutes = p_minutes, note = btrim(p_note),
        recorded_by = auth.uid(), updated_at = now() where id = cur.id;
      perform public.rxd_log(p_business, p_task, 'benefit_update', jsonb_build_object('kind', p_kind, 'basis', p_basis));
      return cur.id;
    end if;
  end if;
  insert into public.rxd_benefits(business_id, kind, basis, amount_paise, minutes, task_id, note, recorded_by)
  values (p_business, p_kind, p_basis, p_amount_paise, p_minutes, p_task, btrim(coalesce(p_note, '')), auth.uid())
  returning id into new_id;
  perform public.rxd_log(p_business, coalesce(p_task, new_id), 'benefit', jsonb_build_object('kind', p_kind, 'basis', p_basis));
  return new_id;
end $$;

create or replace function public.rxd_delete_benefit(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare b public.rxd_benefits;
begin
  select * into b from public.rxd_benefits where id = p_id;
  if b.id is null or not public.is_business_admin(b.business_id) then raise exception 'not_allowed'; end if;
  delete from public.rxd_benefits where id = p_id;
  perform public.rxd_log(b.business_id, coalesce(b.task_id, b.id), 'benefit_delete', jsonb_build_object('kind', b.kind, 'basis', b.basis));
  return 'ok';
end $$;

-- ---------- grants: signed-in people call the checked functions; visitors get nothing ----------
revoke all on function public.rxd_set_staff(uuid, uuid, boolean), public.rxd_list_staff(uuid),
  public.rxd_create_task(uuid, text, text, text, uuid, timestamptz), public.rxd_start_task(uuid),
  public.rxd_submit_task(uuid, jsonb, text[]), public.rxd_review_task(uuid, text, text), public.rxd_complete_task(uuid),
  public.rxd_cancel_task(uuid, text), public.rxd_record_benefit(uuid, text, text, bigint, int, uuid, text),
  public.rxd_delete_benefit(uuid), public.rxd_log(uuid, uuid, text, jsonb), public.rxd_evidence_ok(text, boolean)
  from public, anon;
grant execute on function public.rxd_set_staff(uuid, uuid, boolean), public.rxd_list_staff(uuid),
  public.rxd_create_task(uuid, text, text, text, uuid, timestamptz), public.rxd_start_task(uuid),
  public.rxd_submit_task(uuid, jsonb, text[]), public.rxd_review_task(uuid, text, text), public.rxd_complete_task(uuid),
  public.rxd_cancel_task(uuid, text), public.rxd_record_benefit(uuid, text, text, bigint, int, uuid, text),
  public.rxd_delete_benefit(uuid), public.rxd_evidence_ok(text, boolean)
  to authenticated, service_role;
revoke all on function public.rxd_log(uuid, uuid, text, jsonb) from authenticated;
revoke all on function public.rxd_kind_spec(text), public.rxd_check(text, jsonb, int) from public, anon;
grant execute on function public.rxd_kind_spec(text), public.rxd_check(text, jsonb, int) to authenticated, service_role;
