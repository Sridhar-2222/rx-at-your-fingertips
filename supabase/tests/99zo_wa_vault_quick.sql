-- WhatsApp Vault v23 helpers (20261128000000_wa_vault_quick). Synthetic data only; runs after 99zn (same users).
-- 919000007001 = WhatsApp account f7001 (auto-linked in 99zn, owns 'Gas bill'); 919000007003 = app account f7003.
reset role;
insert into storage.objects(bucket_id, name) values
  ('customer-vault', '00000000-0000-0000-0000-0000000f7001/wa-44444444-4444-4444-4444-444444444444.jpg'),
  ('customer-vault', '00000000-0000-0000-0000-0000000f7001/wa-55555555-5555-5555-5555-555555555555.pdf');
create temp table wq(k text primary key, val text);
grant all on wq to anon, authenticated, service_role;

-- Only the bot (service role) can call them.
select t.as_user(null);
select t.ok('wq: visitors cannot delete papers', t.fails($$select public.wa_delete_document('919000007001', gen_random_uuid())$$));
select t.as_user('00000000-0000-0000-0000-0000000f7003');
select t.ok('wq: a signed-in person cannot search another number', t.fails($$select * from public.wa_find_documents('919000007001', '{pan}')$$));

reset role;
set role service_role;
insert into wq values ('pan', public.wa_add_document('919000007001', '00000000-0000-0000-0000-0000000f7001/wa-44444444-4444-4444-4444-444444444444.jpg', 'image/jpeg', 900, 'PAN card Preetham')::text);
insert into wq values ('gst', public.wa_add_document('919000007001', '00000000-0000-0000-0000-0000000f7001/wa-55555555-5555-5555-5555-555555555555.pdf', 'application/pdf', 900, 'GST certificate')::text);

-- Search by words.
select t.ok('wq: one word finds its paper', (select count(*) = 1 and min(title) = 'PAN card Preetham' from public.wa_find_documents('919000007001', '{pan}')));
select t.ok('wq: case does not matter', (select count(*) = 1 from public.wa_find_documents('919000007001', '{GST}')));
select t.ok('wq: every word must match', (select count(*) = 0 from public.wa_find_documents('919000007001', '{pan,gst}')));
select t.ok('wq: one-letter words are ignored', (select count(*) = 0 from public.wa_find_documents('919000007001', '{a}')));
select t.ok('wq: another number finds none of them', (select count(*) = 0 from public.wa_find_documents('919000007003', '{pan}')));
select t.ok('wq: an unlinked number finds nothing', (select count(*) = 0 from public.wa_find_documents('919000009999', '{pan}')));
select t.ok('wq: % is a plain letter, not a wildcard', (select count(*) = 0 from public.wa_find_documents('919000007001', '{%%}')));

-- UNDO.
select t.ok('wq: another number cannot delete it', public.wa_delete_document('919000007003', (select val::uuid from wq where k = 'pan')) is null);
select t.ok('wq: own fresh paper is deleted and its file returned', public.wa_delete_document('919000007001', (select val::uuid from wq where k = 'pan')) like '00000000-0000-0000-0000-0000000f7001/wa-44444444-%');
select t.ok('wq: deleting twice gives nothing', public.wa_delete_document('919000007001', (select val::uuid from wq where k = 'pan')) is null);
reset role;
select t.ok('wq: the row is gone', not exists (select 1 from customer_vault.vault_documents where id = (select val::uuid from wq where k = 'pan')));
update customer_vault.vault_documents set created_at = now() - interval '2 hours' where id = (select val::uuid from wq where k = 'gst');
set role service_role;
select t.ok('wq: a paper older than an hour is not deleted', public.wa_delete_document('919000007001', (select val::uuid from wq where k = 'gst')) is null);
reset role;
select t.ok('wq: the older paper is still there', exists (select 1 from customer_vault.vault_documents where id = (select val::uuid from wq where k = 'gst')));
reset role;
