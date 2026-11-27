-- WhatsApp-only Vault part 1 (20261127170000_wa_vault_files). Synthetic data only.
-- W = WhatsApp-made account (phone 919000007001, source whatsapp); A = app account with the same phone digits but
-- no whatsapp source (must never be joined); L = app account linked by code to 919000007003.
reset role;
insert into auth.users(id, email, phone, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000f7001', null, '919000007001', '{"source":"whatsapp","full_name":"Ravi"}'),
  ('00000000-0000-0000-0000-0000000f7002', 'app@example.test', '919000007002', '{}'),
  ('00000000-0000-0000-0000-0000000f7003', 'linked@example.test', null, '{}');
insert into public.wa_links(user_id, wa_number) values ('00000000-0000-0000-0000-0000000f7003', '919000007003');
create temp table wv(k text primary key, val text);
grant all on wv to anon, authenticated, service_role;
grant usage on schema t to service_role;
grant execute on all functions in schema t to service_role;

-- Only the bot (service role) can call these.
select t.as_user(null);
select t.ok('wv: visitors cannot make WhatsApp accounts', t.fails($$select public.wa_auto_link('919000007001', '00000000-0000-0000-0000-0000000f7001')$$));
select t.ok('wv: visitors cannot hold files', t.fails($$select public.wa_vault_hold('919000007001', '{"id":"m1","mime":"image/jpeg"}')$$));
select t.as_user('00000000-0000-0000-0000-0000000f7003');
select t.ok('wv: a signed-in person cannot read another number''s papers', t.fails($$select * from public.wa_my_documents('919000007001')$$));
select t.ok('wv: a signed-in person cannot add papers', t.fails($$select public.wa_add_document('919000007003', 'x', 'image/jpeg', 1, 't')$$));

reset role;
set role service_role;
select t.ok('wv: the WhatsApp account is found by its number', public.wa_auto_account_user('919000007001') = '00000000-0000-0000-0000-0000000f7001');
select t.ok('wv: an app account with the same phone is never used', public.wa_auto_account_user('919000007002') is null);
select t.ok('wv: an app account cannot be auto-linked', t.fails($$select public.wa_auto_link('919000007002', '00000000-0000-0000-0000-0000000f7002')$$));
select t.ok('wv: a WhatsApp account cannot take another number', t.fails($$select public.wa_auto_link('919000007009', '00000000-0000-0000-0000-0000000f7001')$$));
select t.ok('wv: auto link works once', public.wa_auto_link('919000007001', '00000000-0000-0000-0000-0000000f7001') = 'linked');
select t.ok('wv: second time says already', public.wa_auto_link('919000007001', '00000000-0000-0000-0000-0000000f7001') = 'already');
select t.ok('wv: a code-linked number keeps its app account', public.wa_auto_link('919000007003', '00000000-0000-0000-0000-0000000f7001') = 'already');

-- Holding files for the "Save?" question.
select t.ok('wv: bad media id refused', t.fails($$select public.wa_vault_hold('919000007001', '{"id":"bad id!","mime":"image/jpeg"}')$$));
select t.ok('wv: other file types refused', t.fails($$select public.wa_vault_hold('919000007001', '{"id":"m0","mime":"video/mp4"}')$$));
select t.ok('wv: first file waits', public.wa_vault_hold('919000007001', '{"id":"m1","mime":"image/jpeg","caption":"Gas bill"}') = 1);
select t.ok('wv: same file twice counts once', public.wa_vault_hold('919000007001', '{"id":"m1","mime":"image/jpeg"}') = 1);
select t.ok('wv: second file joins', public.wa_vault_hold('919000007001', '{"id":"m2","mime":"application/pdf","name":"warranty.pdf"}') = 2);
select public.wa_vault_hold('919000007001', format('{"id":"n%s","mime":"image/png"}', g)::jsonb) from generate_series(3, 10) g;
select t.ok('wv: an 11th file is not held', public.wa_vault_hold('919000007001', '{"id":"m11","mime":"image/png"}') = 0);
select t.ok('wv: held files are in wa_pending', (select jsonb_array_length(payload->'files') = 10 and action = 'vault_hold' from public.wa_pending where wa_number = '919000007001'));
insert into public.wa_pending(wa_number, action, payload, expires_at) values ('919000007003', 'seva', '{"step":"home"}', now() + interval '10 minutes');
select t.ok('wv: another waiting step is not replaced', t.fails($$select public.wa_vault_hold('919000007003', '{"id":"m1","mime":"image/jpeg"}')$$));

-- Recording stored files.
insert into storage.objects(bucket_id, name) values
  ('customer-vault', '00000000-0000-0000-0000-0000000f7001/wa-11111111-1111-1111-1111-111111111111.jpg'),
  ('customer-vault', '00000000-0000-0000-0000-0000000f7003/wa-22222222-2222-2222-2222-222222222222.pdf');
select t.ok('wv: an unlinked number cannot add', t.fails($$select public.wa_add_document('919000009999', '00000000-0000-0000-0000-0000000f7001/wa-11111111-1111-1111-1111-111111111111.jpg', 'image/jpeg', 100, 't')$$));
select t.ok('wv: a file in someone else''s folder is refused', t.fails($$select public.wa_add_document('919000007001', '00000000-0000-0000-0000-0000000f7003/wa-22222222-2222-2222-2222-222222222222.pdf', 'application/pdf', 100, 't')$$));
select t.ok('wv: a file that was not stored is refused', t.fails($$select public.wa_add_document('919000007001', '00000000-0000-0000-0000-0000000f7001/wa-33333333-3333-3333-3333-333333333333.jpg', 'image/jpeg', 100, 't')$$));
insert into wv values ('d1', public.wa_add_document('919000007001', '00000000-0000-0000-0000-0000000f7001/wa-11111111-1111-1111-1111-111111111111.jpg', 'image/jpeg', 2048, 'Gas bill')::text);
reset role;
select t.ok('wv: the paper is in the Vault as personal / other', (select domain = 'personal' and kind = 'other' and owner_id = '00000000-0000-0000-0000-0000000f7001' and title = 'Gas bill'
  from customer_vault.vault_documents where id = (select val::uuid from wv where k = 'd1')));
set role service_role;
select t.ok('wv: MY PAPERS lists own papers', (select count(*) = 1 from public.wa_my_documents('919000007001')));
select t.ok('wv: another number sees none of them', (select count(*) = 0 from public.wa_my_documents('919000007003')));
select t.ok('wv: own paper gives its file', public.wa_document_path('919000007001', (select val::uuid from wv where k = 'd1')) like '00000000-0000-0000-0000-0000000f7001/wa-%');
select t.ok('wv: someone else''s paper gives nothing', public.wa_document_path('919000007003', (select val::uuid from wv where k = 'd1')) is null);

-- The owner can open it in the app later through the existing rules (document row + cv_read).
reset role;
select t.as_user('00000000-0000-0000-0000-0000000f7001');
select t.ok('wv: the owner reads the paper row', (select count(*) = 1 from customer_vault.vault_documents));
select t.as_user('00000000-0000-0000-0000-0000000f7003');
select t.ok('wv: others do not', (select count(*) = 0 from customer_vault.vault_documents where owner_id = '00000000-0000-0000-0000-0000000f7001'));
reset role;
