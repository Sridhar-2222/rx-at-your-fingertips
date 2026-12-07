-- Cleanup for the Examination 02 TEST accounts (created 7 Dec 2026 on owner "Approve A and B"; issue #682 Stage 0.2).
-- NOT run. Review first, then run in ONE transaction only on the owner's written OK, after the examination is finished.
-- Everything it touches is synthetic: 8 auth users with emails ending @test.rxfingertip.invalid and the 5 workspaces
-- named "TEST Chemist X/Y/Z", "TEST Distributor D", "TEST Hospital H" that those accounts created.
begin;
-- workspaces first (members, links, orders and other shop rows follow their own foreign keys)
delete from public.businesses b
 where b.legal_name in ('TEST Chemist X','TEST Chemist Y','TEST Chemist Z','TEST Distributor D','TEST Hospital H')
   and b.created_by in (select id from auth.users where email like '%@test.rxfingertip.invalid');
-- then the accounts (profiles, app_testers, patient rows follow on delete cascade)
delete from auth.users where email like '%@test.rxfingertip.invalid';
-- check: both must be 0 before commit
select (select count(*) from auth.users where email like '%@test.rxfingertip.invalid') users_left,
       (select count(*) from public.businesses where legal_name like 'TEST %') shops_left;
-- commit;   -- run by hand after the check
rollback;
