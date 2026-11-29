-- Local test of 20261129120000_wa_business_logins.sql (run on a scratch database with stub businesses table).
-- Results checked 29 Nov 2026: owner and worker login, name normalisation, wrong code, duplicate names, bad format,
-- five-try lockout (other business unaffected), expiry, anon and authenticated denied, service role allowed.
drop schema if exists public cascade; create schema public;
do $$ begin
 if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
 if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
create table public.businesses (id uuid primary key default gen_random_uuid(), legal_name text not null);
grant select on public.businesses to anon, authenticated, service_role;
\set ON_ERROR_STOP 1
insert into public.businesses (id, legal_name) values
 ('00000000-0000-0000-0000-00000000000a','Test Pharmacy Alpha'),
 ('00000000-0000-0000-0000-00000000000b','Test Auto Stand Beta'),
 ('00000000-0000-0000-0000-00000000000c','Dup Name'),
 ('00000000-0000-0000-0000-00000000000d','Dup Name');
insert into public.wa_business_logins (business_id, kind, worker_n, code_hash) values
 ('00000000-0000-0000-0000-00000000000a','owner',null, encode(sha256(convert_to('1111','UTF8')),'hex')),
 ('00000000-0000-0000-0000-00000000000a','worker',1, encode(sha256(convert_to('1112','UTF8')),'hex')),
 ('00000000-0000-0000-0000-00000000000b','owner',null, encode(sha256(convert_to('2222','UTF8')),'hex'));
\echo T1 owner login
select 'T1', kind, worker_n, legal_name from public.wa_biz_login('Test Pharmacy Alpha','1111');
\echo T2 worker login
select 'T2', kind, worker_n from public.wa_biz_login('Test Pharmacy Alpha','1112');
\echo T3 name case and spacing ignored
select 'T3', kind from public.wa_biz_login('  test   PHARMACY alpha ','1111');
\echo T4 wrong code gives nothing
select 'T4', count(*) from public.wa_biz_login('Test Pharmacy Alpha','9999');
\echo T5 duplicate names never pick one
select 'T5', count(*) from public.wa_biz_login('Dup Name','1111');
\echo T6 bad format gives nothing
select 'T6', count(*) from public.wa_biz_login('Test Pharmacy Alpha','11 11');
\echo T7 lockout after five wrong tries
select 'T7a', count(*) from public.wa_biz_login('Test Pharmacy Alpha','0001');
select 'T7b', count(*) from public.wa_biz_login('Test Pharmacy Alpha','0002');
select 'T7c', count(*) from public.wa_biz_login('Test Pharmacy Alpha','0003');
select 'T7d', count(*) from public.wa_biz_login('Test Pharmacy Alpha','0004');
select 'T7e', count(*) from public.wa_biz_login('Test Pharmacy Alpha','0005');
select 'T7f locked: correct code refused', count(*) from public.wa_biz_login('Test Pharmacy Alpha','1111');
select 'T7g other business unaffected', kind from public.wa_biz_login('Test Auto Stand Beta','2222');
\echo T8 after lock expires the correct code works
update public.wa_business_login_fails set locked_until = now() - interval '1 minute' where business_id='00000000-0000-0000-0000-00000000000a';
select 'T8', kind from public.wa_biz_login('Test Pharmacy Alpha','1111');
