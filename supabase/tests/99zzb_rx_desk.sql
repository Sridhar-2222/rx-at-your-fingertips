-- Rx Desk delegation + benefits (20261204180240). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000d0e01', 'rxd-owner@example.test'),
  ('00000000-0000-0000-0000-0000000d0e02', 'rxd-pharm@example.test'),
  ('00000000-0000-0000-0000-0000000d0e03', 'rxd-staff@example.test'),
  ('00000000-0000-0000-0000-0000000d0e04', 'rxd-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('0000000d-0000-0000-0000-0000000000b1', 'chemist', 'Rxd Test Shop'),
  ('0000000d-0000-0000-0000-0000000000b2', 'chemist', 'Rxd Other Shop');
insert into public.business_members(business_id, user_id, role) values
  ('0000000d-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000d0e01', 'owner'),
  ('0000000d-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000d0e02', 'staff'),
  ('0000000d-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000d0e03', 'staff'),
  ('0000000d-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000d0e04', 'owner');
create temporary table rxdx(k text primary key, v text);
grant all on rxdx to authenticated, anon;

select t.ok('rxd: visitors cannot read tasks, staff or benefits',
  not has_table_privilege('anon', 'public.rxd_tasks', 'SELECT') and not has_table_privilege('anon', 'public.rxd_benefits', 'SELECT')
  and not has_table_privilege('anon', 'public.rxd_staff', 'SELECT'));
select t.ok('rxd: no direct writes for signed-in people',
  not has_table_privilege('authenticated', 'public.rxd_tasks', 'INSERT') and not has_table_privilege('authenticated', 'public.rxd_tasks', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.rxd_benefits', 'INSERT') and not has_table_privilege('authenticated', 'public.rxd_staff', 'INSERT'));
select t.ok('rxd: RLS on all three tables', (select bool_and(relrowsecurity) from pg_class where oid in
  ('public.rxd_tasks'::regclass, 'public.rxd_benefits'::regclass, 'public.rxd_staff'::regclass)));
select t.ok('rxd: evidence bucket is private and limits file types',
  (select not public and allowed_mime_types is not null from storage.buckets where id = 'rxd-evidence'));
select t.ok('rxd: visitors cannot call the task functions', not has_function_privilege('anon', 'public.rxd_create_task(uuid, text, text, text, uuid, timestamptz)', 'EXECUTE'));
select t.ok('rxd: audit helper is not callable directly', not has_function_privilege('authenticated', 'public.rxd_log(uuid, uuid, text, jsonb)', 'EXECUTE'));

-- automatic checks (same cases as rx-desk.test.ts)
select t.ok('check: complete availability passes', (public.rxd_check('availability_check', '{"checked":10,"available":8,"missing":2}', 0)->>'ok')::boolean);
select t.ok('check: counts that do not add up are flagged', public.rxd_check('availability_check', '{"checked":10,"available":8,"missing":1}', 0)->'problems' ? 'counts_dont_add_up');
select t.ok('check: missing required number flagged', public.rxd_check('invoice_photo', '{}', 1)->'problems' ? 'missing:invoices');
select t.ok('check: photo task without photo flagged', public.rxd_check('shortage_photo', '{}', 0)->'problems' ? 'photo_missing');
select t.ok('check: near-expiry found needs a photo', public.rxd_check('expiry_check', '{"checked":20,"near_expiry":3}', 0)->'problems' ? 'photo_missing');
select t.ok('check: closing without cash or UPI flagged', public.rxd_check('daily_closing', '{"expenses":200}', 0)->'problems' ? 'cash_missing');
select t.ok('check: staff "not sure" is flagged', public.rxd_check('daily_closing', '{"cash":5000,"unsure":true}', 0)->'problems' ? 'staff_unsure');
select t.ok('check: negative number flagged', public.rxd_check('daily_closing', '{"cash":-5}', 0)->'problems' ? 'negative:cash');
select t.ok('check: unknown field refused', t.fails($$select public.rxd_check('daily_closing', '{"profit":5}', 0)$$, 'bad_evidence'));
select t.ok('check: fractional count refused', t.fails($$select public.rxd_check('stock_count', '{"counted":1.5,"mismatches":0}', 0)$$, 'bad_evidence'));
select t.ok('check: custom task needs a note', public.rxd_check('custom', '{"note":" "}', 1)->'problems' ? 'note_missing');

-- owner marks the pharmacist and creates tasks
select t.as_user('00000000-0000-0000-0000-0000000d0e01');
select t.ok('owner marks a qualified pharmacist', not t.fails($$select public.rxd_set_staff('0000000d-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000d0e02', true)$$));
select t.ok('cannot mark someone outside the shop', t.fails($$select public.rxd_set_staff('0000000d-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000d0e04', true)$$, 'not_member'));
select t.ok('staff list shows the marker', (select pharmacist from public.rxd_list_staff('0000000d-0000-0000-0000-0000000000b1') where user_id = '00000000-0000-0000-0000-0000000d0e02'));
insert into rxdx values ('t1', public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'availability_check', 'Check 10 fast movers', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '4 hours'));
insert into rxdx values ('t2', public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'shortage_photo', 'Photo of shortage book', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '4 hours'));
select t.ok('regulated task refused for a non-pharmacist', t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'special_register', 'H1 register check', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '1 day')$$, 'needs_pharmacist'));
select t.ok('regulated task allowed for the pharmacist', not t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'special_register', 'H1 register check', null, '00000000-0000-0000-0000-0000000d0e02', now() + interval '1 day')$$));
select t.ok('assignee must be in the shop', t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'custom', 'X task', null, '00000000-0000-0000-0000-0000000d0e04', now() + interval '1 day')$$, 'not_member'));
select t.ok('due date far away refused', t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'custom', 'X task', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '60 days')$$, 'bad_due'));
select t.ok('unknown kind refused', t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'dispense', 'X task', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '1 day')$$));

-- staff see only their own tasks; cannot create
select t.as_user('00000000-0000-0000-0000-0000000d0e03');
select t.ok('staff sees only tasks assigned to them', (select count(*) = 2 from public.rxd_tasks));
select t.ok('staff cannot create tasks', t.fails($$select public.rxd_create_task('0000000d-0000-0000-0000-0000000000b1', 'custom', 'Self task', null, '00000000-0000-0000-0000-0000000d0e03', now() + interval '1 day')$$, 'not_allowed'));
select t.ok('staff cannot read benefits', (select count(*) = 0 from public.rxd_benefits));
select t.ok('staff starts the task', public.rxd_start_task((select v::uuid from rxdx where k = 't1')) = 'ok');
select t.ok('made-up photo path refused', t.fails(format($$select public.rxd_submit_task(%L, '{"checked":10,"available":8,"missing":2}', array[%L])$$,
  (select v from rxdx where k = 't1'), '0000000d-0000-0000-0000-0000000000b1/' || (select v from rxdx where k = 't1') || '/00000000-0000-0000-0000-000000000000.jpg'), 'bad_photo'));
select t.ok('staff can upload evidence for their task', not t.fails(format($$insert into storage.objects(bucket_id, name) values ('rxd-evidence', %L)$$,
  '0000000d-0000-0000-0000-0000000000b1/' || (select v from rxdx where k = 't2') || '/11111111-1111-1111-1111-111111111111.jpg')));
select t.ok('upload outside the shape refused', t.fails($$insert into storage.objects(bucket_id, name) values ('rxd-evidence', 'x/y.jpg')$$));
select t.ok('submit with counts that add up passes the checks',
  (public.rxd_submit_task((select v::uuid from rxdx where k = 't1'), '{"checked":10,"available":8,"missing":2}', '{}')->>'ok')::boolean);
select t.ok('submit without the photo is flagged',
  public.rxd_submit_task((select v::uuid from rxdx where k = 't2'), '{"items":5}', '{}')->'problems' ? 'photo_missing');
select t.ok('submitted twice refused', t.fails(format($$select public.rxd_submit_task(%L, '{}', '{}')$$, (select v from rxdx where k = 't1')), 'bad_state'));
select t.ok('staff cannot verify', t.fails(format($$select public.rxd_review_task(%L, 'verify', null)$$, (select v from rxdx where k = 't1')), 'not_allowed'));

-- another shop sees nothing
select t.as_user('00000000-0000-0000-0000-0000000d0e04');
select t.ok('another shop sees no tasks', (select count(*) = 0 from public.rxd_tasks));
select t.ok('another shop cannot review', t.fails(format($$select public.rxd_review_task(%L, 'verify', null)$$, (select v from rxdx where k = 't1')), 'not_allowed'));
select t.ok('another shop cannot read the evidence file',
  not public.rxd_evidence_ok('0000000d-0000-0000-0000-0000000000b1/' || (select v from rxdx where k = 't2') || '/11111111-1111-1111-1111-111111111111.jpg', false));

-- owner reviews
select t.as_user('00000000-0000-0000-0000-0000000d0e01');
select t.ok('owner sees all three tasks', (select count(*) = 3 from public.rxd_tasks));
select t.ok('owner verifies a clean submission', public.rxd_review_task((select v::uuid from rxdx where k = 't1'), 'verify', null) = 'ok');
select t.ok('flagged submission needs a reason to verify', t.fails(format($$select public.rxd_review_task(%L, 'verify', '')$$, (select v from rxdx where k = 't2')), 'reason_needed'));
select t.ok('send back needs a note', t.fails(format($$select public.rxd_review_task(%L, 'send_back', null)$$, (select v from rxdx where k = 't2')), 'reason_needed'));
select t.ok('send back with a note', public.rxd_review_task((select v::uuid from rxdx where k = 't2'), 'send_back', 'Photo missing, please add') = 'ok');
select t.ok('sent back task returns to the staff', (select status = 'in_progress' and sent_back = 1 from public.rxd_tasks where id = (select v::uuid from rxdx where k = 't2')));
select t.ok('complete only after verify', t.fails(format($$select public.rxd_complete_task(%L)$$, (select v from rxdx where k = 't2')), 'bad_state')
  and public.rxd_complete_task((select v::uuid from rxdx where k = 't1')) = 'ok');
select t.ok('audit log written', (select count(*) >= 6 from public.audit_logs where entity_type = 'rxd_task'));

-- benefits: estimated vs realised, no double counting
select t.ok('realised saving refused for an unverified task', t.fails(format($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'saving', 'realised', 50000, null, %L, 'Scheme found')$$, (select v from rxdx where k = 't2')), 'task_not_verified'));
insert into rxdx values ('b1', public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'gp_recovered', 'estimated', 120000, null, (select v::uuid from rxdx where k = 't1'), 'Two missing items reordered'));
select t.ok('estimate upgraded returns the same row',
  public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'gp_recovered', 'realised', 95000, null, (select v::uuid from rxdx where k = 't1'), 'Sold this week per sales book')::text = (select v from rxdx where k = 'b1'));
select t.ok('still one row, now realised', (select count(*) = 1 and bool_and(basis = 'realised' and amount_paise = 95000) from public.rxd_benefits));
select t.ok('realised cannot be recorded twice', t.fails(format($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'gp_recovered', 'realised', 1, null, %L, 'Again')$$, (select v from rxdx where k = 't1')), 'already_recorded'));
select t.ok('time saved takes minutes, not money', t.fails($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'time_saved', 'estimated', 100, null, null, 'Owner time')$$)
  and not t.fails($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'time_saved', 'estimated', null, 30, null, 'Owner time')$$));
select t.ok('benefit needs a note', t.fails($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'saving', 'realised', 100, null, null, '')$$));

select t.as_user('00000000-0000-0000-0000-0000000d0e04');
select t.ok('another shop cannot record benefits here', t.fails($$select public.rxd_record_benefit('0000000d-0000-0000-0000-0000000000b1', 'saving', 'estimated', 100, null, null, 'Hack')$$, 'not_allowed'));
reset role;

-- Visitors (anon) cannot run any Rx Desk function, including the pure rule helpers.
select t.ok('anon cannot execute any rxd_ function', not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'rxd\_%' and has_function_privilege('anon', p.oid, 'execute')));
