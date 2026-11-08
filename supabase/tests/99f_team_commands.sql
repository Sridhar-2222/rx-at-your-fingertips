-- Team commands (20261108075106). Synthetic data only. S = staff of A, O = owner of A, X = owner of B.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fa01', 'tc-staff@example.test'),
  ('00000000-0000-0000-0000-00000000fa02', 'tc-owner@example.test'),
  ('00000000-0000-0000-0000-00000000fa03', 'tc-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-00000000fa01', 'chemist', 'ZZ Commands Shop A'),
  ('90000000-0000-0000-0000-00000000fa02', 'hospital', 'ZZ Commands Hospital B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-00000000fa01', '00000000-0000-0000-0000-00000000fa01', 'staff'),
  ('90000000-0000-0000-0000-00000000fa01', '00000000-0000-0000-0000-00000000fa02', 'owner'),
  ('90000000-0000-0000-0000-00000000fa02', '00000000-0000-0000-0000-00000000fa03', 'owner');

select t.ok('cmd: visitors have no access', not has_table_privilege('anon', 'public.team_commands', 'SELECT'));

select t.as_user('00000000-0000-0000-0000-00000000fa02');
select t.ok('cmd: owner creates a command', not t.fails($$insert into public.team_commands(id, business_id, name, instruction, needs_photos) values ('9f000000-0000-0000-0000-00000000fa01', '90000000-0000-0000-0000-00000000fa01', 'Check products', 'List brand, salt, MRP for each photo', true)$$));
select t.ok('cmd: same name twice refused', t.fails($$insert into public.team_commands(business_id, name, instruction) values ('90000000-0000-0000-0000-00000000fa01', 'Check products', 'x')$$));
select t.ok('cmd: empty instruction refused', t.fails($$insert into public.team_commands(business_id, name, instruction) values ('90000000-0000-0000-0000-00000000fa01', 'Empty', '  ')$$));
select t.ok('cmd: owner cannot add to another shop', t.fails($$insert into public.team_commands(business_id, name, instruction) values ('90000000-0000-0000-0000-00000000fa02', 'X', 'x')$$));

select t.as_user('00000000-0000-0000-0000-00000000fa01');
select t.ok('cmd: staff sees the team command', (select count(*) = 1 from public.team_commands));
select t.ok('cmd: staff cannot create', t.fails($$insert into public.team_commands(business_id, name, instruction) values ('90000000-0000-0000-0000-00000000fa01', 'Mine', 'x')$$));
update public.team_commands set instruction = 'changed';
delete from public.team_commands;
select t.ok('cmd: staff cannot change or delete', (select instruction = 'List brand, salt, MRP for each photo' from public.team_commands));

select t.as_user('00000000-0000-0000-0000-00000000fa03');
select t.ok('cmd: another shop sees nothing', (select count(*) = 0 from public.team_commands));

select t.as_user('00000000-0000-0000-0000-00000000fa02');
update public.team_commands set instruction = 'Check every product';
select t.ok('cmd: owner edits', (select instruction = 'Check every product' from public.team_commands));
delete from public.team_commands;
select t.ok('cmd: owner deletes', (select count(*) = 0 from public.team_commands));
