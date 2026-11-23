-- Customer vaults opened by a business (20261123020000). Synthetic data only.
-- O = owner of business A, S = staff of A, C = customer, D = second customer (joins A), Z = stranger, X = owner of B.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000cb001', 'cbv-owner@example.test'),
  ('00000000-0000-0000-0000-0000000cb002', 'cbv-staff@example.test'),
  ('00000000-0000-0000-0000-0000000cb003', 'cbv-customer@example.test'),
  ('00000000-0000-0000-0000-0000000cb004', 'cbv-joined@example.test'),
  ('00000000-0000-0000-0000-0000000cb005', 'cbv-stranger@example.test'),
  ('00000000-0000-0000-0000-0000000cb006', 'cbv-other@example.test');
create temp table cbv(k text primary key, v text);
grant all on cbv to authenticated, anon;

select t.as_user('00000000-0000-0000-0000-0000000cb001');
insert into cbv values ('a', customer_vault.create_business('ZZ Vault Kirana', null)::text);
insert into cbv values ('join', customer_vault.business_join_code((select v::uuid from cbv where k = 'a')));
select t.as_user('00000000-0000-0000-0000-0000000cb006');
insert into cbv values ('b', customer_vault.create_business('ZZ Other Shop', null)::text);
reset role;
insert into customer_vault.business_members(business_id, user_id, role) values ((select v::uuid from cbv where k = 'a'), '00000000-0000-0000-0000-0000000cb002', 'staff');

-- 1. Open by phone.
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: a bad phone is refused', t.fails($$select * from customer_vault.open_biz_vault((select v::uuid from cbv where k = 'a'), '12345', 'X')$$, 'bad_phone'));
insert into cbv select 'v1', vault_id::text from customer_vault.open_biz_vault((select v::uuid from cbv where k = 'a'), '+91 98490 11111', 'Ravi');
insert into cbv select 'code_old', code from customer_vault.biz_vault_new_code((select v::uuid from cbv where k = 'v1')) code;
insert into cbv select 'code', code from customer_vault.open_biz_vault((select v::uuid from cbv where k = 'a'), '9849011111', null);
select t.ok('cbv: opening the same phone again reuses the waiting vault', (select count(*) from customer_vault.biz_vaults where business_id = (select v::uuid from cbv where k = 'a') and phone = '9849011111') = 1);
select t.ok('cbv: +91 is removed from the phone', (select phone = '9849011111' and label = 'Ravi' from customer_vault.biz_vaults where id = (select v::uuid from cbv where k = 'v1')));
select t.ok('cbv: the code is 8 letters without 0/O/1/I', (select v ~ '^[A-HJ-NP-Z2-9]{8}$' from cbv where k = 'code'));
select t.ok('cbv: the owner adds a note to a waiting vault', not t.fails($$select customer_vault.add_biz_vault_note((select v::uuid from cbv where k = 'v1'), 'Warranty', 'Fan warranty till March')$$));
select t.as_user('00000000-0000-0000-0000-0000000cb002');
select t.ok('cbv: staff cannot open vaults', t.fails($$select * from customer_vault.open_biz_vault((select v::uuid from cbv where k = 'a'), '9849022222', null)$$, 'not_allowed'));
select t.ok('cbv: staff can add a note', not t.fails($$select customer_vault.add_biz_vault_note((select v::uuid from cbv where k = 'v1'), '', 'Bill 42 paid')$$));
select t.ok('cbv: staff sees the waiting vault items', t.rows($$select 1 from customer_vault.biz_vault_items where vault_id = (select v::uuid from cbv where k = 'v1')$$) = 2);
select t.as_user('00000000-0000-0000-0000-0000000cb006');
select t.ok('cbv: another business cannot open in A', t.fails($$select * from customer_vault.open_biz_vault((select v::uuid from cbv where k = 'a'), '9849033333', null)$$, 'not_allowed'));
select t.ok('cbv: another business sees no vault of A', t.rows($$select 1 from customer_vault.biz_vaults where business_id = (select v::uuid from cbv where k = 'a')$$) = 0);
select t.ok('cbv: another business cannot list A', t.fails($$select * from customer_vault.list_biz_vaults((select v::uuid from cbv where k = 'a'))$$, 'not_allowed'));
select t.ok('cbv: another business cannot add to A''s vault', t.fails($$select customer_vault.add_biz_vault_note((select v::uuid from cbv where k = 'v1'), 'x', 'x')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000cb003');
select t.ok('cbv: before claiming, the customer sees nothing (phone alone gives no access)', t.rows($$select 1 from customer_vault.biz_vault_items$$) = 0 and t.rows($$select 1 from customer_vault.my_biz_vaults()$$) = 0);
select t.ok('cbv: codes and tries are closed to clients', t.fails($$select * from customer_vault.biz_vault_codes$$) and t.fails($$select * from customer_vault.biz_vault_claim_tries$$));
select t.ok('cbv: code helpers are not callable', t.fails($$select customer_vault.bv_set_code((select v::uuid from cbv where k = 'v1'))$$));
select t.ok('cbv: the old code no longer works', (select customer_vault.claim_biz_vault((select v from cbv where k = 'code_old')) ->> 'status') = 'bad_code');

-- The owner cannot claim their own customer's vault.
select t.as_user('00000000-0000-0000-0000-0000000cb002');
select t.ok('cbv: a member cannot claim their own shop''s vault', (select customer_vault.claim_biz_vault((select v from cbv where k = 'code')) ->> 'status') = 'own_business');

-- Claim.
select t.as_user('00000000-0000-0000-0000-0000000cb003');
select t.ok('cbv: the customer claims with the code (spaces and lower case ok)', (select customer_vault.claim_biz_vault(lower(substr(v, 1, 4) || ' ' || substr(v, 5))) ->> 'status' = 'ok' from cbv where k = 'code'));
select t.ok('cbv: the customer now sees the vault and both notes', t.rows($$select 1 from customer_vault.my_biz_vaults() where business_name = 'ZZ Vault Kirana' and items = 2 and status = 'active'$$) = 1
  and t.rows($$select 1 from customer_vault.biz_vault_items$$) = 2);
select t.ok('cbv: a code works once', (select customer_vault.claim_biz_vault((select v from cbv where k = 'code')) ->> 'status') = 'bad_code');
select t.as_user('00000000-0000-0000-0000-0000000cb005');
select t.ok('cbv: a stranger sees nothing', t.rows($$select 1 from customer_vault.biz_vaults$$) = 0 and t.rows($$select 1 from customer_vault.biz_vault_items$$) = 0);
select customer_vault.claim_biz_vault('AAAAAAAA'), customer_vault.claim_biz_vault('BBBBBBBB'), customer_vault.claim_biz_vault('CCCCCCCC'), customer_vault.claim_biz_vault('DDDDDDDD');
select t.ok('cbv: the 5th wrong code is still counted', (select customer_vault.claim_biz_vault('EEEEEEEE') ->> 'status') = 'bad_code');
select t.ok('cbv: then guessing stops for an hour', (select customer_vault.claim_biz_vault('FFFFFFFF') ->> 'status') = 'too_many_tries');
select t.ok('cbv: a stranger cannot stop someone else''s vault', t.fails($$select customer_vault.end_biz_vault((select v::uuid from cbv where k = 'v1'))$$, 'not_allowed'));

-- Files: upload only into an open vault's folder, read only through a recorded item.
select t.as_user('00000000-0000-0000-0000-0000000cb001');
insert into storage.objects(bucket_id, name, owner) values ('customer-vault', 'bv/' || (select v from cbv where k = 'v1') || '/f1.jpg', '00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: an upload outside bv/<vault>/ is refused', t.fails($$insert into storage.objects(bucket_id, name) values ('customer-vault', 'bv/x.jpg')$$));
select t.ok('cbv: a file path of another vault is refused', t.fails($$select customer_vault.add_biz_vault_file((select v::uuid from cbv where k = 'v1'), 'Bill', 'bv/00000000-0000-0000-0000-000000000000/f.jpg', 'image/jpeg', 100)$$, 'bad_file'));
select t.ok('cbv: the owner records the bill photo', not t.fails($$select customer_vault.add_biz_vault_file((select v::uuid from cbv where k = 'v1'), 'Bill photo', 'bv/' || (select v from cbv where k = 'v1') || '/f1.jpg', 'image/jpeg', 1000)$$));
select t.as_user('00000000-0000-0000-0000-0000000cb003');
select t.ok('cbv: the customer can read the file', t.rows($$select 1 from storage.objects where name = 'bv/' || (select v from cbv where k = 'v1') || '/f1.jpg'$$) = 1);
select t.as_user('00000000-0000-0000-0000-0000000cb005');
select t.ok('cbv: a stranger cannot read the file', t.rows($$select 1 from storage.objects where name like 'bv/%'$$) = 0);
select t.ok('cbv: a stranger cannot upload into the vault', t.fails($$insert into storage.objects(bucket_id, name) values ('customer-vault', 'bv/' || (select v from cbv where k = 'v1') || '/evil.jpg')$$));

-- 2. Off: the business stops seeing items, the customer keeps everything.
select t.as_user('00000000-0000-0000-0000-0000000cb002');
select t.ok('cbv: staff cannot switch a vault off', t.fails($$select customer_vault.set_biz_vault((select v::uuid from cbv where k = 'v1'), false)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: the owner switches it off', (select customer_vault.set_biz_vault((select v::uuid from cbv where k = 'v1'), false)) = 'off');
select t.ok('cbv: off: the business sees no items, no file, cannot add', t.rows($$select 1 from customer_vault.biz_vault_items where vault_id = (select v::uuid from cbv where k = 'v1')$$) = 0
  and t.rows($$select 1 from storage.objects where name like 'bv/%'$$) = 0
  and t.fails($$select customer_vault.add_biz_vault_note((select v::uuid from cbv where k = 'v1'), 'x', 'x')$$, 'not_allowed'));
select t.ok('cbv: off: the list shows the vault without a count', t.rows($$select 1 from customer_vault.list_biz_vaults((select v::uuid from cbv where k = 'a')) where status = 'off' and items is null$$) = 1);
select t.as_user('00000000-0000-0000-0000-0000000cb003');
select t.ok('cbv: off: the customer keeps all 3 items', t.rows($$select 1 from customer_vault.biz_vault_items$$) = 3);
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: claimed by code only (not joined): switching on needs the customer to join', t.fails($$select customer_vault.set_biz_vault((select v::uuid from cbv where k = 'v1'), true)$$, 'customer_not_linked'));

-- Customer stops the shop.
select t.as_user('00000000-0000-0000-0000-0000000cb003');
select t.ok('cbv: the customer stops this shop', not t.fails($$select customer_vault.end_biz_vault((select v::uuid from cbv where k = 'v1'))$$));
select t.ok('cbv: stopped: the customer still sees it and its items', t.rows($$select 1 from customer_vault.my_biz_vaults() where status = 'ended' and items = 3$$) = 1);
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: stopped: the business no longer sees the vault', t.rows($$select 1 from customer_vault.biz_vaults where id = (select v::uuid from cbv where k = 'v1')$$) = 0
  and t.rows($$select 1 from customer_vault.list_biz_vaults((select v::uuid from cbv where k = 'a'))$$) = 0);

-- 3. Invite with vault (D joins with consent in one step), then the switch.
select t.as_user('00000000-0000-0000-0000-0000000cb004');
select t.ok('cbv: joining with vault needs consent', t.fails($$select customer_vault.link_business_with_vault((select v from cbv where k = 'join'), false)$$, 'consent_required'));
select t.ok('cbv: D joins with vault', not t.fails($$select customer_vault.link_business_with_vault((select v from cbv where k = 'join'), true)$$));
select t.ok('cbv: D is joined and has an active vault', t.rows($$select 1 from customer_vault.customer_links where customer_id = '00000000-0000-0000-0000-0000000cb004' and status = 'active'$$) = 1
  and t.rows($$select 1 from customer_vault.my_biz_vaults() where status = 'active'$$) = 1);
insert into cbv select 'vd', id::text from customer_vault.my_biz_vaults();
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: off then on again for a joined customer', (select customer_vault.set_biz_vault((select v::uuid from cbv where k = 'vd'), false)) = 'off'
  and (select customer_vault.set_biz_vault((select v::uuid from cbv where k = 'vd'), true)) = (select v from cbv where k = 'vd'));
select t.ok('cbv: start for a joined customer returns the same vault', (select customer_vault.start_biz_vault((select v::uuid from cbv where k = 'a'), '00000000-0000-0000-0000-0000000cb004')::text) = (select v from cbv where k = 'vd'));
select t.ok('cbv: start refuses a customer who did not join', t.fails($$select customer_vault.start_biz_vault((select v::uuid from cbv where k = 'a'), '00000000-0000-0000-0000-0000000cb005')$$, 'customer_not_linked'));
select t.as_user('00000000-0000-0000-0000-0000000cb004');
select customer_vault.end_biz_vault((select v::uuid from cbv where k = 'vd'));
select t.as_user('00000000-0000-0000-0000-0000000cb001');
select t.ok('cbv: after the customer stops, the business cannot switch it back on', t.fails($$select customer_vault.start_biz_vault((select v::uuid from cbv where k = 'a'), '00000000-0000-0000-0000-0000000cb004')$$, 'customer_stopped'));
select t.as_user('00000000-0000-0000-0000-0000000cb004');
select t.ok('cbv: joining again opens a new vault', not t.fails($$select customer_vault.link_business_with_vault((select v from cbv where k = 'join'), true)$$)
  and t.rows($$select 1 from customer_vault.my_biz_vaults() where status = 'active'$$) = 1);

-- Visitors and grants.
select t.as_user(null);
select t.ok('cbv: visitors cannot read vaults or call the functions', t.fails($$select * from customer_vault.biz_vaults$$)
  and t.fails($$select customer_vault.claim_biz_vault('AAAAAAAA')$$) and t.fails($$select * from customer_vault.my_biz_vaults()$$));
reset role;
select t.ok('cbv: clients have no write grants', not has_table_privilege('authenticated', 'customer_vault.biz_vaults', 'INSERT')
  and not has_table_privilege('authenticated', 'customer_vault.biz_vault_items', 'UPDATE')
  and not has_table_privilege('authenticated', 'customer_vault.biz_vault_codes', 'SELECT'));
