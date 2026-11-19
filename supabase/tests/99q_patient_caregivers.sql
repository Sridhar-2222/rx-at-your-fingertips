-- Caregiver link (20261119130000). Synthetic data only. P = patient, C = caregiver, X = stranger.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fea1', 'cg-patient@example.test'),
  ('00000000-0000-0000-0000-00000000fea2', 'cg-carer@example.test'),
  ('00000000-0000-0000-0000-00000000fea3', 'cg-stranger@example.test');
create temp table cg(code text, link uuid);
grant all on cg to authenticated;

select t.ok('visitors cannot read links or call invites', not has_table_privilege('anon', 'public.patient_caregivers', 'SELECT')
  and not has_function_privilege('anon', 'public.create_caregiver_invite(text, boolean, boolean, boolean)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.caregiver_view(uuid)', 'EXECUTE'));
select t.ok('no direct writes for signed-in users', not has_table_privilege('authenticated', 'public.patient_caregivers', 'INSERT')
  and not has_table_privilege('authenticated', 'public.patient_caregivers', 'UPDATE') and not has_table_privilege('authenticated', 'public.patient_caregivers', 'DELETE'));

-- Patient data
select t.as_user('00000000-0000-0000-0000-00000000fea1');
insert into public.patient_profile(preferred_name) values ('Lakshmamma');
insert into public.patient_medicines(id, user_id, name, times) values ('fea00000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fea1', 'Tablet A', '{morning}');
insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fea00000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'morning', 'taken');
insert into public.patient_appointments(kind, title, starts_at) values ('doctor', 'Dr Rao', now() + interval '1 day');
select t.ok('must share at least one thing', t.fails($$select public.create_caregiver_invite('Son', false, false, false)$$));
insert into cg(code) select public.create_caregiver_invite('Son Ravi', true, true, false);
select t.ok('invite code made', (select length(code) = 8 from cg));

select t.as_user('00000000-0000-0000-0000-00000000fea2');
select t.ok('carer previews: name and what is shared, nothing else', (select patient_name = 'Lakshmamma' and see_doses and see_appointments and not see_readings
  from public.preview_caregiver_invite((select code from cg))));
select t.ok('carer sees nothing before accepting', (select count(*) = 0 from public.patient_caregivers));
select t.ok('cannot view before accepting', t.fails($$select public.caregiver_view((select id from public.patient_caregivers limit 1))$$));
update cg set link = public.accept_caregiver_invite((select code from cg));
select t.ok('accepted: link is active', (select status = 'active' and code is null from public.patient_caregivers where id = (select link from cg)));
select t.ok('code cannot be used twice', t.fails($$select public.accept_caregiver_invite((select code from cg))$$));
select t.ok('carer lists the patient', (select count(*) = 1 and bool_and(patient_name = 'Lakshmamma') from public.caregiver_patients()));
select t.ok('carer sees ticks and appointments', (select (v->'doses'->0->>'status') = 'taken' and jsonb_array_length(v->'appointments') = 1 and (v->'medicines'->0->>'name') = 'Tablet A'
  from (select public.caregiver_view((select link from cg)) v) x));
select t.ok('readings not shared → not in the view', (select not (public.caregiver_view((select link from cg)) ? 'readings')));
select t.ok('carer cannot read patient tables directly', (select count(*) = 0 from public.patient_medicines) and (select count(*) = 0 from public.patient_dose_log)
  and (select count(*) = 0 from public.patient_appointments) and (select count(*) = 0 from public.patient_profile));
select t.ok('carer cannot change permissions', t.fails($$select public.set_caregiver_permissions((select link from cg), true, true, true)$$));

select t.as_user('00000000-0000-0000-0000-00000000fea3');
select t.ok('stranger cannot view', t.fails($$select public.caregiver_view((select link from cg))$$));
select t.ok('stranger cannot end it', t.fails($$select public.end_caregiver((select link from cg))$$));
select t.ok('stranger sees no links', (select count(*) = 0 from public.patient_caregivers));

select t.as_user('00000000-0000-0000-0000-00000000fea1');
select public.set_caregiver_permissions((select link from cg), false, true, false);
select t.as_user('00000000-0000-0000-0000-00000000fea2');
select t.ok('patient turned ticks off → carer no longer sees them', (select not (public.caregiver_view((select link from cg)) ? 'doses')));
select t.as_user('00000000-0000-0000-0000-00000000fea1');
select public.end_caregiver((select link from cg));
select t.ok('patient stopped sharing', (select status = 'ended' from public.patient_caregivers where id = (select link from cg)));
select t.as_user('00000000-0000-0000-0000-00000000fea2');
select t.ok('after stop, carer cannot view', t.fails($$select public.caregiver_view((select link from cg))$$));
select t.ok('after stop, patient not listed', (select count(*) = 0 from public.caregiver_patients()));
select t.as_user('00000000-0000-0000-0000-00000000fea1');
select t.ok('patient cannot accept own invite', t.fails($$select public.accept_caregiver_invite(public.create_caregiver_invite('Me', true, false, false))$$));
