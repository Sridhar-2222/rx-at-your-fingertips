-- Access tests for doctor/hospital announcements. Synthetic users only; local throwaway DB.
-- D = clinic owner, S = clinic staff, H = hospital admin, C = chemist owner, P = patient (no workspace).
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000097d1', 'ann-doctor@example.test'),
  ('00000000-0000-0000-0000-0000000097d2', 'ann-staff@example.test'),
  ('00000000-0000-0000-0000-0000000097b1', 'ann-hospital@example.test'),
  ('00000000-0000-0000-0000-0000000097c1', 'ann-chemist@example.test'),
  ('00000000-0000-0000-0000-0000000097a1', 'ann-patient@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('97000000-0000-0000-0000-00000000000d', 'clinic', 'ZZ TEST Clinic'),
  ('97000000-0000-0000-0000-00000000000b', 'hospital', 'ZZ TEST Hospital'),
  ('97000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ TEST Chemist');
insert into public.business_members(business_id, user_id, role) values
  ('97000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000097d1', 'owner'),
  ('97000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000097d2', 'staff'),
  ('97000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000097b1', 'admin'),
  ('97000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000097c1', 'owner');
create temp table av(k text primary key, val text);
grant all on av to anon, authenticated;

select t.as_user(null);
select t.ok('ann: anonymous cannot read the table', t.fails('select * from public.care_announcements'));
select t.ok('ann: anonymous cannot publish', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'free_opd', 'Free OPD', 'Sunday', null, null, current_date, current_date + 1)$$));
select t.ok('ann: anonymous cannot list', t.fails('select * from public.list_care_announcements()'));

select t.as_user('00000000-0000-0000-0000-0000000097d1');
select t.ok('ann: clinic owner can publish', public.can_publish_announcements('97000000-0000-0000-0000-00000000000d'));
insert into av values ('opd', public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'free_opd', '  Free OPD Sunday  ', 'Free consultation 9 am to 1 pm.', 'Hanamkonda', '0870 123456', current_date, current_date + 3));
select t.ok('ann: title trimmed, published', (select title = 'Free OPD Sunday' and status = 'published' from public.care_announcements where id::text = (select val from av where k = 'opd')));
insert into av values ('er', public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'emergency', 'Dengue alert', 'Fever ward open 24x7; come early.', null, null, current_date, current_date + 7));
select t.ok('ann: emergency longer than 7 days rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'emergency', 'Long alert', 'Body text', null, null, current_date, current_date + 8)$$, 'too_long'));
select t.ok('ann: notice longer than 90 days rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'awareness', 'Long notice', 'Body text', null, null, current_date, current_date + 91)$$, 'too_long'));
select t.ok('ann: already-ended dates rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'health_camp', 'Old camp', 'Body text', null, null, current_date - 5, current_date - 1)$$, 'bad_dates'));
select t.ok('ann: end before start rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'health_camp', 'Camp', 'Body text', null, null, current_date + 3, current_date + 1)$$, 'bad_dates'));
select t.ok('ann: unknown kind rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'advert', 'Sale', 'Body text', null, null, current_date, current_date)$$, 'bad_kind'));
select t.ok('ann: bad phone rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'health_camp', 'Camp', 'Body text', null, 'call me', current_date, current_date)$$, 'bad_phone'));
select t.ok('ann: one-letter title rejected', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'health_camp', 'X', 'Body text', null, null, current_date, current_date)$$, 'bad_text'));
select t.ok('ann: owner cannot write the table directly', t.fails($$update public.care_announcements set title = 'hacked'$$));
select t.ok('ann: owner cannot insert directly', t.fails($$insert into public.care_announcements(business_id, kind, title, body, starts_on, ends_on, created_by) values ('97000000-0000-0000-0000-00000000000d', 'awareness', 'Direct', 'Body', current_date, current_date, auth.uid())$$));
select t.ok('ann: owner cannot publish for another workspace', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000b', 'free_opd', 'Not mine', 'Body text', null, null, current_date, current_date)$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000097d2');
select t.ok('ann: clinic staff cannot publish', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000d', 'free_opd', 'Staff notice', 'Body text', null, null, current_date, current_date)$$, 'not_allowed'));
select t.ok('ann: clinic staff cannot withdraw', t.fails(format('select public.withdraw_care_announcement(%L)', (select val from av where k = 'opd')), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000097c1');
select t.ok('ann: chemist owner cannot publish', t.fails($$select public.publish_care_announcement('97000000-0000-0000-0000-00000000000c', 'free_opd', 'Chemist notice', 'Body text', null, null, current_date, current_date)$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000097b1');
insert into av values ('camp', public.publish_care_announcement('97000000-0000-0000-0000-00000000000b', 'vaccination', 'Flu shots', 'Free flu vaccination for seniors.', 'Warangal', null, current_date + 2, current_date + 4));
select t.ok('ann: hospital admin publishes', (select val from av where k = 'camp') is not null);
select t.ok('ann: hospital admin cannot withdraw the clinic notice', t.fails(format('select public.withdraw_care_announcement(%L)', (select val from av where k = 'opd')), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000097d1');
select public.withdraw_care_announcement((select val from av where k = 'opd')::uuid);
select t.ok('ann: owner withdraws (kept, marked withdrawn)', (select status = 'withdrawn' and withdrawn_at is not null from public.care_announcements where id::text = (select val from av where k = 'opd')));
select public.withdraw_care_announcement((select val from av where k = 'opd')::uuid);
select t.ok('ann: withdrawing twice is harmless', (select count(*) = 1 from public.audit_logs where entity_type = 'care_announcement' and action = 'withdrawn'));
select t.ok('ann: owner still sees own withdrawn notice', t.rows($$select * from public.care_announcements where title = 'Free OPD Sunday'$$) = 1);

reset role;
update public.care_announcements set starts_on = current_date - 3, ends_on = current_date - 1 where title = 'Dengue alert';
insert into av values ('ended', 'Dengue alert');

select t.as_user('00000000-0000-0000-0000-0000000097a1');
select t.ok('ann: patient sees current published notices', t.rows($$select * from public.list_care_announcements() where title = 'Flu shots'$$) = 1);
select t.ok('ann: patient sees publisher name via list', (select publisher = 'ZZ TEST Hospital' from public.list_care_announcements() where title = 'Flu shots'));
select t.ok('ann: patient does not see withdrawn notice', t.rows($$select * from public.care_announcements where title = 'Free OPD Sunday'$$) = 0);
select t.ok('ann: patient does not see ended notice', t.rows($$select * from public.care_announcements where title = 'Dengue alert'$$) = 0);
select t.ok('ann: list hides withdrawn and ended', t.rows($$select * from public.list_care_announcements() where title in ('Free OPD Sunday', 'Dengue alert')$$) = 0);
select t.ok('ann: patient cannot withdraw', t.fails(format('select public.withdraw_care_announcement(%L)', (select val from av where k = 'camp')), 'not_allowed'));

reset role;
select t.ok('ann: table refuses emergency over 7 days', t.fails($$update public.care_announcements set ends_on = starts_on + 8 where title = 'Dengue alert'$$));
select t.ok('ann: table refuses withdrawn without date', t.fails($$update public.care_announcements set status = 'withdrawn' where title = 'Flu shots'$$));
select t.ok('ann: audit log records publish and withdraw with workspace',
  (select count(*) from public.audit_logs where entity_type = 'care_announcement' and business_id is not null) = 4);
