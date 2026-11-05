-- Access tests for WhatsApp Phase 1 (linking + acting as the linked person). Synthetic users; local throwaway DB.
-- P = patient joined to shop S; Q = other patient (not joined); C = chemist owner of S.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000098a1', 'wa-patient@example.test'),
  ('00000000-0000-0000-0000-0000000098a2', 'wa-other@example.test'),
  ('00000000-0000-0000-0000-0000000098c1', 'wa-chemist@example.test');
insert into public.profiles(user_id, email, full_name) values ('00000000-0000-0000-0000-0000000098a1', 'wa-patient@example.test', 'Ravi Kumar')
  on conflict (user_id) do update set full_name = excluded.full_name;
insert into public.businesses(id, kind, legal_name, phone_e164) values ('98000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ WA Shop', '+919000000001');
insert into public.business_members(business_id, user_id, role) values ('98000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000098c1', 'owner');
insert into public.patient_shop_links(patient_id, business_id, status, consent_at) values ('00000000-0000-0000-0000-0000000098a1', '98000000-0000-0000-0000-00000000000c', 'active', now());
create temp table wv(k text primary key, val text);
grant usage on schema t to service_role;
grant execute on all functions in schema t to service_role;
grant insert, select on all tables in schema t to service_role;
grant usage on all sequences in schema t to service_role;
grant all on wv to anon, authenticated, service_role;

-- Nobody can read codes, attempts or pending requests directly; anon cannot call anything.
select t.as_user(null);
select t.ok('wa: anon cannot create a code', t.fails('select public.create_wa_link_code()'));
select t.ok('wa: anon cannot claim a link', t.fails($$select public.wa_claim_link('919999999999', '123456')$$));
select t.ok('wa: anon cannot read links', t.fails('select * from public.wa_links'));

select t.as_user('00000000-0000-0000-0000-0000000098a1');
insert into wv values ('code', public.create_wa_link_code());
select t.ok('wa: code is 6 digits', (select val ~ '^[0-9]{6}$' from wv where k = 'code'));
select t.ok('wa: patient cannot read codes table', t.fails('select * from public.wa_link_codes'));
select t.ok('wa: patient cannot write links directly', t.fails($$insert into public.wa_links(user_id, wa_number) values (auth.uid(), '919999999999')$$));
select t.ok('wa: patient cannot claim a link (bot only)', t.fails(format('select public.wa_claim_link(%L, %L)', '919999999999', (select val from wv where k = 'code'))));
select t.ok('wa: patient cannot act through bot functions', t.fails($$select * from public.wa_my_shops('919999999999')$$));
select t.ok('wa: patient cannot call wa_act_as', t.fails($$select public.wa_act_as('919999999999')$$));
insert into wv values ('code2', public.create_wa_link_code());

reset role;
select t.ok('wa: only one live code per person', (select count(*) = 1 from public.wa_link_codes where user_id = '00000000-0000-0000-0000-0000000098a1'));
select t.ok('wa: old code no longer works', public.wa_claim_link('919999999999', (select val from wv where k = 'code')) = 'bad_code'
  or (select val from wv where k = 'code') = (select val from wv where k = 'code2'));

-- Bot (service role) links the number with the right code.
set role service_role;
select t.ok('wa: unlinked number is not linked', (select not linked from public.wa_whoami('919999999999')));
select t.ok('wa: unlinked number cannot act', t.fails($$select * from public.wa_my_shops('919999999999')$$, 'not_linked'));
select t.ok('wa: right code links', public.wa_claim_link('919999999999', (select val from wv where k = 'code2')) = 'linked');
select t.ok('wa: code is single-use', public.wa_claim_link('918888888888', (select val from wv where k = 'code2')) = 'bad_code');
select t.ok('wa: whoami gives first name and account', (select linked and first_name = 'Ravi' and user_id = '00000000-0000-0000-0000-0000000098a1' from public.wa_whoami('919999999999')));
select t.ok('wa: shops are the person''s active shops, with phone', (select count(*) = 1 and bool_and(shop_name = 'ZZ WA Shop' and phone = '+919000000001') from public.wa_my_shops('919999999999')));

-- Pre-order goes through the same submit_preorder rules, as the linked person.
insert into wv values ('po', public.wa_submit_preorder('919999999999', '98000000-0000-0000-0000-00000000000c', '98aa0000-0000-0000-0000-000000000001', '[{"name":"TEST Dolo 650","qty":2}]'));
select t.ok('wa: pre-order created for the linked patient', (select patient_id = '00000000-0000-0000-0000-0000000098a1' and note = 'Sent from WhatsApp' from public.patient_preorders where id::text = (select val from wv where k = 'po')));
select t.ok('wa: same request id is not duplicated', public.wa_submit_preorder('919999999999', '98000000-0000-0000-0000-00000000000c', '98aa0000-0000-0000-0000-000000000001', '[{"name":"TEST Dolo 650","qty":2}]')::text = (select val from wv where k = 'po'));
select t.ok('wa: shop the patient has not joined is refused', t.fails($$select public.wa_submit_preorder('919999999999', '98000000-0000-0000-0000-0000000000ff', gen_random_uuid(), '[{"name":"X","qty":1}]')$$, 'not_joined'));
select t.ok('wa: bad items refused (same rules)', t.fails($$select public.wa_submit_preorder('919999999999', '98000000-0000-0000-0000-00000000000c', gen_random_uuid(), '[{"name":"X","qty":0}]')$$, 'bad_items'));

-- Records: only into the linked person's own folder, with the app's table rules.
select t.ok('wa: record saved to own vault', public.wa_add_record('919999999999', '98bb0000-0000-0000-0000-000000000001', 'prescription', 'Prescription from WhatsApp', '00000000-0000-0000-0000-0000000098a1/wa-98bb0000-0000-0000-0000-000000000001.jpg')::text = '98bb0000-0000-0000-0000-000000000001');
select t.ok('wa: saving the same record twice is harmless', public.wa_add_record('919999999999', '98bb0000-0000-0000-0000-000000000001', 'prescription', 'Prescription from WhatsApp', '00000000-0000-0000-0000-0000000098a1/wa-98bb0000-0000-0000-0000-000000000001.jpg')::text = '98bb0000-0000-0000-0000-000000000001');
select t.ok('wa: another person''s folder refused', t.fails($$select public.wa_add_record('919999999999', gen_random_uuid(), 'report', 'X', '00000000-0000-0000-0000-0000000098a2/x.jpg')$$, 'bad_path'));
select t.ok('wa: path tricks refused', t.fails($$select public.wa_add_record('919999999999', gen_random_uuid(), 'report', 'X', '00000000-0000-0000-0000-0000000098a1/../00000000-0000-0000-0000-0000000098a2/x.jpg')$$, 'bad_path'));
select t.ok('wa: bad kind refused by the app''s rule', t.fails($$select public.wa_add_record('919999999999', gen_random_uuid(), 'selfie', 'X', '00000000-0000-0000-0000-0000000098a1/y.jpg')$$, 'bad_kind'));
reset role;
select t.ok('wa: record has consent time and right owner', (select user_id = '00000000-0000-0000-0000-0000000098a1' and consent_at is not null from public.patient_records where id = '98bb0000-0000-0000-0000-000000000001'));

-- The patient sees their own link and record in the app; the other patient sees neither.
select t.as_user('00000000-0000-0000-0000-0000000098a1');
select t.ok('wa: patient sees own link', t.rows('select * from public.wa_links') = 1);
select t.as_user('00000000-0000-0000-0000-0000000098a2');
select t.ok('wa: other patient sees no link', t.rows('select * from public.wa_links') = 0);
select t.ok('wa: other patient sees no record', t.rows($$select * from public.patient_records where id = '98bb0000-0000-0000-0000-000000000001'$$) = 0);

-- Brute force: 5 wrong codes per hour per number, then refused even with a right code.
reset role;
set role service_role;
select public.wa_claim_link('917777777777', '000000') from generate_series(1, 5);
select t.as_user('00000000-0000-0000-0000-0000000098a2');
insert into wv values ('code3', public.create_wa_link_code());
reset role;
set role service_role;
select t.ok('wa: sixth try within the hour is refused', public.wa_claim_link('917777777777', (select val from wv where k = 'code3')) = 'too_many');
select t.ok('wa: bad number format refused', public.wa_claim_link('abc', '123456') = 'bad_number');

-- Moving a number: linking it to another account removes the old link.
select t.ok('wa: other patient links a different number', public.wa_claim_link('916666666666', (select val from wv where k = 'code3')) = 'linked');
reset role;
select t.ok('wa: one number per person, one person per number', (select count(*) = 2 and count(distinct wa_number) = 2 from public.wa_links));

-- Unlink from WhatsApp and from the app.
set role service_role;
select t.ok('wa: unlink on WhatsApp', public.wa_unlink_number('916666666666'));
select t.ok('wa: unlinked number can no longer act', t.fails($$select * from public.wa_my_shops('916666666666')$$, 'not_linked'));
select t.as_user('00000000-0000-0000-0000-0000000098a1');
select t.ok('wa: unlink in the app', public.unlink_my_whatsapp());
reset role;
select t.ok('wa: no links left', (select count(*) = 0 from public.wa_links));
select t.ok('wa: linking and unlinking are audited without the full number',
  (select count(*) >= 4 and bool_and(coalesce(details->>'number_end', '') !~ '^[0-9]{5,}$') from public.audit_logs where entity_type = 'wa_link'));
