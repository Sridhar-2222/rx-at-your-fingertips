-- Distributor invitations and chemist returns (20261030130000). Synthetic data only.
-- DO = distributor owner, DS = distributor staff, CO = chemist owner, CS = chemist staff, XO = other chemist owner.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000008d1', 'inv-dist-owner@example.test'),
  ('00000000-0000-0000-0000-0000000008d2', 'inv-dist-staff@example.test'),
  ('00000000-0000-0000-0000-0000000008c1', 'inv-chem-owner@example.test'),
  ('00000000-0000-0000-0000-0000000008c2', 'inv-chem-staff@example.test'),
  ('00000000-0000-0000-0000-0000000008e1', 'inv-other-owner@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('80000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ Inv Distributor'),
  ('80000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ Inv Chemist'),
  ('80000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ Inv Other Chemist');
insert into public.business_members(business_id, user_id, role) values
  ('80000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000008d1', 'owner'),
  ('80000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000008d2', 'staff'),
  ('80000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000008c1', 'owner'),
  ('80000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000008c2', 'staff'),
  ('80000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000008e1', 'owner');
create temp table iv(k text primary key, val text);
grant all on iv to anon, authenticated;

-- Invitations
select t.as_user('00000000-0000-0000-0000-0000000008d2');
select t.ok('distributor staff cannot create invites', t.fails($q$select public.create_trade_invite('80000000-0000-0000-0000-00000000000d')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000008c1');
select t.ok('a chemist cannot create distributor invites', t.fails($q$select public.create_trade_invite('80000000-0000-0000-0000-00000000000c')$q$, 'not_distributor'));
select t.as_user('00000000-0000-0000-0000-0000000008d1');
insert into iv values ('code', public.create_trade_invite('80000000-0000-0000-0000-00000000000d'));
select t.ok('owner gets an 8-letter invite code valid 14 days', (select val ~ '^[A-HJ-NP-Z2-9]{8}$' from iv where k = 'code')
  and (select count(*) = 1 from public.list_trade_invites('80000000-0000-0000-0000-00000000000d') where used_at is null and expires_at > now() + interval '13 days'));
select t.ok('invites table is not readable directly', t.fails($q$select 1 from public.trade_invites$q$));
select t.as_user('00000000-0000-0000-0000-0000000008c2');
select t.ok('chemist staff cannot accept an invite', t.fails(format($q$select public.accept_trade_invite('80000000-0000-0000-0000-00000000000c', %L)$q$, (select val from iv where k='code')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000008c1');
select t.ok('wrong code refused', t.fails($q$select public.accept_trade_invite('80000000-0000-0000-0000-00000000000c', 'ZZZZZZZZ')$q$, 'bad_invite'));
select t.ok('chemist owner accepts an invite typed with a dash and in lowercase',
  public.accept_trade_invite('80000000-0000-0000-0000-00000000000c', lower(substr((select val from iv where k='code'), 1, 4) || '-' || substr((select val from iv where k='code'), 5))) is not null);
select t.ok('the link is active straight away', public.is_active_trade_link('80000000-0000-0000-0000-00000000000d', '80000000-0000-0000-0000-00000000000c'));
select t.as_user('00000000-0000-0000-0000-0000000008e1');
select t.ok('a used invite cannot be used again by another shop', t.fails(format($q$select public.accept_trade_invite('80000000-0000-0000-0000-00000000000e', %L)$q$, (select val from iv where k='code')), 'bad_invite'));
select t.as_user('00000000-0000-0000-0000-0000000008d1');
select t.ok('distributor sees who used the invite', (select chemist_name = 'ZZ Inv Chemist' and used_at is not null from public.list_trade_invites('80000000-0000-0000-0000-00000000000d')));
insert into iv values ('code2', public.create_trade_invite('80000000-0000-0000-0000-00000000000d'));
reset role;
update public.trade_invites set expires_at = now() - interval '1 minute' where code = (select val from iv where k='code2');
select t.as_user('00000000-0000-0000-0000-0000000008e1');
select t.ok('an expired invite is refused', t.fails(format($q$select public.accept_trade_invite('80000000-0000-0000-0000-00000000000e', %L)$q$, (select val from iv where k='code2')), 'bad_invite'));
select t.as_user('00000000-0000-0000-0000-0000000008e1');
select t.ok('other chemist cannot list the distributor''s invites', t.fails($q$select * from public.list_trade_invites('80000000-0000-0000-0000-00000000000d')$q$, 'not_allowed'));

-- Returns
select t.as_user('00000000-0000-0000-0000-0000000008c2');
with n as (insert into public.shop_stock_entries(business_id, product_name, batch, quantity) values ('80000000-0000-0000-0000-00000000000c', 'TEST Expired Syrup', 'EX1', 6) returning id)
insert into iv select 'entry', id::text from n;
select t.ok('cannot return more than the shop holds; nothing is written', t.fails(format($q$select public.send_return('80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000d', %L, 7, 'expired', null)$q$, (select val from iv where k='entry')), 'not_enough_stock')
  and t.rows($q$select 1 from public.stock_returns where product_name = 'TEST Expired Syrup'$q$) = 0);
select t.ok('unknown reason refused', t.fails(format($q$select public.send_return('80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000d', %L, 1, 'because', null)$q$, (select val from iv where k='entry')), 'bad_reason'));
select t.ok('cannot return to a distributor you are not linked to', t.fails(format($q$select public.send_return('80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000e', %L, 1, 'expired', null)$q$, (select val from iv where k='entry')), 'not_linked'));
insert into iv values ('r1', public.send_return('80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000d', (select val::uuid from iv where k='entry'), 4, 'expired', 'Exp Sep'));
select t.ok('stock drops 6 -> 2 when the return is sent, as an adjust movement marked RETURN',
  (select quantity = 2 from public.shop_stock_entries where id = (select val::uuid from iv where k='entry'))
  and (select count(*) = 1 from public.stock_movements where entry_id = (select val::uuid from iv where k='entry') and kind = 'adjust' and qty = -4 and invoice_ref = 'RETURN' and party = 'ZZ Inv Distributor'));
insert into iv values ('r2', public.send_return('80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000d', (select val::uuid from iv where k='entry'), 2, 'damaged', null));
select t.ok('chemist cannot decide its own return', t.fails(format($q$select public.decide_return(%L, true, 10, null)$q$, (select val from iv where k='r1')), 'not_allowed'));
select t.ok('chemist cannot take back a return that was not rejected', t.fails(format($q$select public.take_back_return(%L)$q$, (select val from iv where k='r1')), 'not_rejected'));
select t.ok('returns cannot be written directly', t.fails($q$update public.stock_returns set status = 'accepted', credit_amount = 1$q$, 'permission denied'));
select t.as_user('00000000-0000-0000-0000-0000000008e1');
select t.ok('other chemist sees no returns', t.rows($q$select 1 from public.stock_returns$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000008d2');
select t.ok('credit must be a valid amount', t.fails(format($q$select public.decide_return(%L, true, -5, null)$q$, (select val from iv where k='r1')), 'bad_amount'));
select t.ok('distributor staff accepts return 1 with a 120.00 credit', public.decide_return((select val::uuid from iv where k='r1'), true, 120, 'Credit note CN-1') = 'accepted');
select t.ok('distributor rejects return 2', public.decide_return((select val::uuid from iv where k='r2'), false, null, 'Not ours') = 'rejected');
select t.ok('a decided return cannot be decided again', t.fails(format($q$select public.decide_return(%L, false, null, null)$q$, (select val from iv where k='r1')), 'already_answered'));
select t.as_user('00000000-0000-0000-0000-0000000008c1');
select t.ok('chemist takes back the rejected return: stock 0 -> 2', public.take_back_return((select val::uuid from iv where k='r2')) = 2);
select t.ok('the return is marked taken back', (select status = 'taken_back' from public.stock_returns where id = (select val::uuid from iv where k='r2')));
select t.ok('cannot take it back twice', t.fails(format($q$select public.take_back_return(%L)$q$, (select val from iv where k='r2')), 'not_rejected'));

-- Ledger: bill 500 (recorded directly as the server would), payment 200, credit 120 -> outstanding 180.
reset role;
insert into public.orders(id, chemist_id, distributor_id, status, client_request_id) values
  ('8e000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-00000000000c', '80000000-0000-0000-0000-00000000000d', 'billed', gen_random_uuid());
insert into public.bills(order_id, distributor_id, chemist_id, bill_number, subtotal, tax_total, grand_total, issued_by)
  values ('8e000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-00000000000d', '80000000-0000-0000-0000-00000000000c', 'INV-B1', 500, 0, 500, '00000000-0000-0000-0000-0000000008d1');
select t.as_user('00000000-0000-0000-0000-0000000008d1');
select public.record_payment('80000000-0000-0000-0000-00000000000d', '80000000-0000-0000-0000-00000000000c', 200, current_date, 'cash', null, null);
select t.ok('ledger: billed 500, paid 200, credited 120, outstanding 180',
  (select (billed, paid, credited, outstanding) = (500::numeric, 200::numeric, 120::numeric, 180::numeric)
   from public.party_ledger_summary('80000000-0000-0000-0000-00000000000d', '80000000-0000-0000-0000-00000000000c')));
select t.as_user(null);
select t.ok('visitors cannot call invite or return RPCs', t.fails($q$select public.create_trade_invite(gen_random_uuid())$q$, 'permission denied')
  and t.fails($q$select public.send_return(gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 1, 'expired', null)$q$, 'permission denied'));
reset role;
select t.ok('every invite and return step was audited',
  (select count(*) >= 8 from public.audit_logs where entity_type in ('trade_invite','trade_link','stock_return') and business_id in ('80000000-0000-0000-0000-00000000000c','80000000-0000-0000-0000-00000000000d')));
