-- Synthetic, LOCAL ONLY. Staged migration must be included by INCLUDE_PENDING=1.
DO $$ BEGIN IF to_regclass('customer_vault.khata_events') IS NULL THEN RAISE NOTICE 'Khata staged migration not included'; END IF; END $$;
-- This test runs only when the staged migration has been included.
\if :{?KHATA_SKIP}
\else
reset role;
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000f0001','kh-owner@example.test'),('00000000-0000-0000-0000-0000000f0002','kh-staff@example.test'),
 ('00000000-0000-0000-0000-0000000f0003','kh-customer@example.test'),('00000000-0000-0000-0000-0000000f0004','kh-other-customer@example.test'),('00000000-0000-0000-0000-0000000f0005','kh-other-owner@example.test');
create temp table kh(k text primary key,v text);grant all on kh to authenticated,anon;
select t.as_user('00000000-0000-0000-0000-0000000f0001');
insert into kh values('a',customer_vault.create_business('ZZ Khata test',null));
insert into kh values('book',customer_vault.business_book((select v::uuid from kh where k='a')));
insert into kh values('code',customer_vault.business_join_code((select v::uuid from kh where k='a')));
insert into kh values('customer',customer_vault.save_party((select v::uuid from kh where k='book'),'customer','Test buyer',null,'9999999999'));
insert into kh values('supplier',customer_vault.save_party((select v::uuid from kh where k='book'),'supplier','Test supplier'));
reset role;
update customer_vault.businesses set gstin='36ABCDE1234F1Z5' where id=(select v::uuid from kh where k='a');
insert into customer_vault.business_members values((select v::uuid from kh where k='a'),'00000000-0000-0000-0000-0000000f0002','staff');
insert into kh select code,id::text from customer_vault.ledger_accounts where book_id=(select v::uuid from kh where k='book') and code in ('CASH','BANK');
select t.as_user('00000000-0000-0000-0000-0000000f0003');select customer_vault.link_business((select v from kh where k='code'),true);
select t.as_user('00000000-0000-0000-0000-0000000f0004');select customer_vault.link_business((select v from kh where k='code'),true);
select t.as_user('00000000-0000-0000-0000-0000000f0005');insert into kh values('b',customer_vault.create_business('ZZ Khata other',null));
select t.ok('khata other business cannot read setup',t.fails($$select customer_vault.khata_setup((select v::uuid from kh where k='a'))$$,'not_allowed'));
select t.as_user(null);select t.ok('khata anon no read',t.fails('select * from customer_vault.khata_events','permission denied'));
select t.ok('khata anon no write RPC',t.fails($$select customer_vault.khata_setup((select v::uuid from kh where k='a'))$$));
select t.as_user('00000000-0000-0000-0000-0000000f0001');
select customer_vault.khata_link_customer((select v::uuid from kh where k='a'),(select v::uuid from kh where k='customer'),'00000000-0000-0000-0000-0000000f0003');
-- Helpers for test calls, never installed outside pg_temp.
reset role;
create function pg_temp.ks(k text,kind text,payload jsonb) returns uuid language plpgsql as $$ declare i uuid:=gen_random_uuid();begin insert into kh values(k,i::text);return customer_vault.khata_save((select v::uuid from kh where kh.k='a'),i,kind,'2026-11-10',payload);end $$;
grant execute on function pg_temp.ks(text,text,jsonb) to authenticated;
select t.as_user('00000000-0000-0000-0000-0000000f0002');
select pg_temp.ks('draft','receipt',jsonb_build_object('party',(select v from kh where k='customer'),'account',(select v from kh where k='CASH'),'amount',1));
select t.ok('khata staff saves draft only',t.fails($$select customer_vault.khata_post((select v::uuid from kh where k='draft'),true)$$,'not_allowed'));
select t.ok('khata no direct writes',t.fails($$insert into customer_vault.khata_events default values$$,'permission denied'));
select t.as_user('00000000-0000-0000-0000-0000000f0001');
select pg_temp.ks('opening','opening_customer',jsonb_build_object('party',(select v from kh where k='customer'),'amount',100000));select customer_vault.khata_post((select v::uuid from kh where k='opening'),true);
select pg_temp.ks('cashopen','opening_account',jsonb_build_object('account',(select v from kh where k='CASH'),'amount',200000));select customer_vault.khata_post((select v::uuid from kh where k='cashopen'),true);
select pg_temp.ks('bill','bill',jsonb_build_object('party',(select v from kh where k='customer'),'kind','sale','number','K1','terms','credit','due_date','2026-11-10','items','[{"description":"Rice","qty":10,"rate":12000,"discount_percent":5,"tax":12}]'::jsonb));
select t.ok('khata review excluded from balances',(select sum(amount_paise)=100000 from customer_vault.khata_statement((select v::uuid from kh where k='a'),(select v::uuid from kh where k='customer'),'customer','0001-01-01','9999-12-31')));
select customer_vault.khata_post((select v::uuid from kh where k='bill'),true);
insert into kh select 'invoice',invoice_id::text from customer_vault.khata_events where id=(select v::uuid from kh where k='bill');
select t.ok('khata exact final 1276.80',(select total_paise=127680 and taxable_paise=114000 and cgst_paise+sgst_paise+igst_paise=13680 from customer_vault.invoices where id=(select v::uuid from kh where k='invoice')));
select pg_temp.ks('r1','receipt',jsonb_build_object('party',(select v from kh where k='customer'),'account',(select v from kh where k='CASH'),'amount',50000,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='invoice'),'amount',50000))));select customer_vault.khata_post((select v::uuid from kh where k='r1'),true);
select pg_temp.ks('r2','receipt',jsonb_build_object('party',(select v from kh where k='customer'),'account',(select v from kh where k='BANK'),'amount',30000,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='invoice'),'amount',30000))));select customer_vault.khata_post((select v::uuid from kh where k='r2'),true);
select t.ok('khata two receipts outstanding 476.80',(select sum(amount_paise)=47680 from customer_vault.khata_bill_rows((select v::uuid from kh where k='a'),(select v::uuid from kh where k='invoice'))));
select pg_temp.ks('return','return',jsonb_build_object('party',(select v from kh where k='customer'),'invoice',(select v from kh where k='invoice'),'items','[{"line":1,"qty":1}]'::jsonb));select customer_vault.khata_post((select v::uuid from kh where k='return'),true);
select t.ok('khata one unit return is 127.68',(select amount_paise=12768 from customer_vault.khata_events where id=(select v::uuid from kh where k='return')));
select t.ok('khata outstanding drilldown 349.12',(select sum(amount_paise)=34912 from customer_vault.khata_bill_rows((select v::uuid from kh where k='a'),(select v::uuid from kh where k='invoice'))));
select t.ok('khata customer closing drilldown 1349.12',(select sum(amount_paise)=134912 from customer_vault.khata_statement((select v::uuid from kh where k='a'),(select v::uuid from kh where k='customer'),'customer','0001-01-01','9999-12-31')));
select t.ok('khata cash 2500',(select debit_paise-credit_paise=250000 from customer_vault.account_totals((select v::uuid from kh where k='book'),'0001-01-01','9999-12-31') where code='CASH'));
select t.ok('khata bank 300',(select debit_paise-credit_paise=30000 from customer_vault.account_totals((select v::uuid from kh where k='book'),'0001-01-01','9999-12-31') where code='BANK'));
select t.ok('khata reminder is due',(select count(*)=1 from customer_vault.khata_due((select v::uuid from kh where k='a'),'2026-11-10')));
select pg_temp.ks('r3','receipt',jsonb_build_object('party',(select v from kh where k='customer'),'account',(select v from kh where k='CASH'),'amount',34912,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='invoice'),'amount',34912))));select customer_vault.khata_post((select v::uuid from kh where k='r3'),true);
select t.ok('khata paid reminder stops',(select count(*)=0 from customer_vault.khata_due((select v::uuid from kh where k='a'),'2026-11-10')));
select t.ok('khata only opening 1000 remains',(select sum(amount_paise)=100000 from customer_vault.khata_statement((select v::uuid from kh where k='a'),(select v::uuid from kh where k='customer'),'customer','0001-01-01','9999-12-31')));
select t.ok('khata idempotent save returns same ID',(select customer_vault.khata_save(business_id,id,kind,entry_date,payload)=id from customer_vault.khata_events where id=(select v::uuid from kh where k='r3')));
select t.ok('khata repeated post is idempotent',customer_vault.khata_post((select v::uuid from kh where k='r3'),true)=(select v::uuid from kh where k='r3'));
select t.ok('khata conflicting idempotency refused',t.fails($$select customer_vault.khata_save((select v::uuid from kh where k='a'),(select v::uuid from kh where k='r3'),'receipt','2026-11-10','{}')$$,'idempotency_conflict'));
select t.ok('khata duplicate receipt needs override',t.fails($$select customer_vault.khata_save((select v::uuid from kh where k='a'),gen_random_uuid(),'receipt','2026-11-10',jsonb_build_object('party',(select v from kh where k='customer'),'account',(select v from kh where k='CASH'),'amount',34912))$$,'duplicate_entry'));
select pg_temp.ks('dup','bill',(select payload from customer_vault.khata_events where id=(select v::uuid from kh where k='bill')));
select t.ok('khata duplicate bill number refused',t.fails($$select customer_vault.khata_post((select v::uuid from kh where k='dup'),true)$$,'duplicate_number'));
-- Supplier acceptance mirrored.
select pg_temp.ks('so','opening_supplier',jsonb_build_object('party',(select v from kh where k='supplier'),'amount',100000));select customer_vault.khata_post((select v::uuid from kh where k='so'),true);
select pg_temp.ks('sb','bill',jsonb_build_object('party',(select v from kh where k='supplier'),'kind','purchase','number','S1','terms','credit','due_date','2026-11-10','items','[{"description":"Rice","qty":10,"rate":12000,"discount_percent":5,"tax":12}]'::jsonb));select customer_vault.khata_post((select v::uuid from kh where k='sb'),true);
insert into kh select 'si',invoice_id::text from customer_vault.khata_events where id=(select v::uuid from kh where k='sb');
select pg_temp.ks('sp1','payment',jsonb_build_object('party',(select v from kh where k='supplier'),'account',(select v from kh where k='CASH'),'amount',50000,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='si'),'amount',50000))));select customer_vault.khata_post((select v::uuid from kh where k='sp1'),true);
select pg_temp.ks('sp2','payment',jsonb_build_object('party',(select v from kh where k='supplier'),'account',(select v from kh where k='BANK'),'amount',30000,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='si'),'amount',30000))));select customer_vault.khata_post((select v::uuid from kh where k='sp2'),true);
select pg_temp.ks('sr','return',jsonb_build_object('party',(select v from kh where k='supplier'),'invoice',(select v from kh where k='si'),'items','[{"line":1,"qty":1}]'::jsonb));select customer_vault.khata_post((select v::uuid from kh where k='sr'),true);
select t.ok('khata supplier outstanding 349.12',(select sum(amount_paise)=34912 from customer_vault.khata_bill_rows((select v::uuid from kh where k='a'),(select v::uuid from kh where k='si'))));
select t.ok('khata supplier closing 1349.12',(select sum(amount_paise)=134912 from customer_vault.khata_statement((select v::uuid from kh where k='a'),(select v::uuid from kh where k='supplier'),'supplier','0001-01-01','9999-12-31')));
select pg_temp.ks('sp3','payment',jsonb_build_object('party',(select v from kh where k='supplier'),'account',(select v from kh where k='CASH'),'amount',34912,'allocations',jsonb_build_array(jsonb_build_object('invoice',(select v from kh where k='si'),'amount',34912))));select customer_vault.khata_post((select v::uuid from kh where k='sp3'),true);
select t.ok('khata supplier paid opening remains',(select sum(amount_paise)=100000 from customer_vault.khata_statement((select v::uuid from kh where k='a'),(select v::uuid from kh where k='supplier'),'supplier','0001-01-01','9999-12-31')));
-- Isolation after real posting.
select t.as_user('00000000-0000-0000-0000-0000000f0003');
select t.ok('khata customer safe own account',(customer_vault.khata_customer_view((select v::uuid from kh where k='a'))->>'party')=(select v from kh where k='customer'));
select t.ok('khata customer cannot see cash ledger',t.fails($$select customer_vault.account_totals((select v::uuid from kh where k='book'),'0001-01-01','9999-12-31')$$,'not_allowed'));
select t.ok('khata customer cannot read suppliers',(select count(*)=0 from customer_vault.khata_events where kind in ('payment','opening_supplier','opening_account')));
select t.as_user('00000000-0000-0000-0000-0000000f0004');
select t.ok('khata another customer has no account',(customer_vault.khata_customer_view((select v::uuid from kh where k='a'))->>'party') is null);
select t.ok('khata another customer no bill drilldown',t.fails($$select customer_vault.khata_bill_rows((select v::uuid from kh where k='a'),(select v::uuid from kh where k='invoice'))$$,'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000f0005');
select t.ok('khata other business events invisible',(select count(*)=0 from customer_vault.khata_events));
select t.as_user('00000000-0000-0000-0000-0000000f0001');
-- Cash transfer is balanced and neither income nor expense.
select pg_temp.ks('transfer','transfer',jsonb_build_object('account',(select v from kh where k='CASH'),'to_account',(select v from kh where k='BANK'),'amount',10000));select customer_vault.khata_post((select v::uuid from kh where k='transfer'),true);
select t.ok('khata transfer exactly 2 asset lines',(select count(*)=2 and sum(l.debit_paise)=10000 and sum(l.credit_paise)=10000 and bool_and(a.type='asset') from customer_vault.journal_lines l join customer_vault.ledger_accounts a on a.id=l.account_id where l.entry_id=(select entry_id from customer_vault.khata_events where id=(select v::uuid from kh where k='transfer'))));
select t.ok('khata void requires reason',t.fails($$select customer_vault.khata_void((select v::uuid from kh where k='transfer'),'')$$,'reason_required'));
select pg_temp.ks('replacement','transfer',jsonb_build_object('account',(select v from kh where k='CASH'),'to_account',(select v from kh where k='BANK'),'amount',5000));
select customer_vault.khata_void((select v::uuid from kh where k='transfer'),'Correct amount',(select v::uuid from kh where k='replacement'));
select t.ok('khata void replacement history',(select count(*)=1 from customer_vault.khata_history where event_id=(select v::uuid from kh where k='transfer') and action='void' and replacement_id=(select v::uuid from kh where k='replacement')));
select t.ok('khata posted entries append only',t.fails($$update customer_vault.khata_events set amount_paise=0 where id=(select v::uuid from kh where k='bill')$$,'permission denied'));
reset role;
select t.ok('khata SELECT-only grants match every new table policy',not exists(select 1 from information_schema.role_table_grants where table_schema='customer_vault' and table_name like 'khata_%' and grantee in ('anon','authenticated') and (grantee='anon' or privilege_type<>'SELECT')));
\endif
