-- నాకు పని కావాలి step 2 (20261212150000_pani_worker_page). Synthetic numbers only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000f8001', 'pn-page-1@example.invalid'),
  ('00000000-0000-0000-0000-0000000f8002', 'pn-page-2@example.invalid');
insert into public.wa_links(user_id, wa_number) values ('00000000-0000-0000-0000-0000000f8001', '919000009001');
insert into public.pn_workers(phone, work) values ('919000009001', 'plumb'), ('919000009002', 'farm');

select t.as_user(null);
select t.ok('pani page: visitors cannot call pn_mine', t.fails($$select public.pn_mine()$$));
select t.ok('pani page: visitors cannot call pn_save_mine', t.fails($$select public.pn_save_mine('{"name":"A"}')$$));

select t.as_user('00000000-0000-0000-0000-0000000f8002');
select t.ok('pani page: an account without a WhatsApp link sees nothing', (select public.pn_mine()->>'linked') = 'false');
select t.ok('pani page: an account without a link cannot save', (select public.pn_save_mine('{"name":"A"}')->>'reason') = 'not_linked');
select t.ok('pani page: clients still cannot read the table', t.fails($$select * from public.pn_workers$$));

select t.as_user('00000000-0000-0000-0000-0000000f8001');
select t.ok('pani page: the linked worker sees their own work', (select public.pn_mine()->>'work') = 'plumb');
select t.ok('pani page: save details', (select public.pn_save_mine('{"name":"Ravi","contact":"9000009001","village":"Karimnagar","lat":18.43,"lng":79.12,"avail":"today"}')->>'ok') = 'true');
select t.ok('pani page: bad phone refused', (select public.pn_save_mine('{"contact":"call me"}')->>'reason') = 'bad_value');
select t.ok('pani page: bad when refused', (select public.pn_save_mine('{"avail":"sometime"}')->>'reason') = 'bad_value');

reset role;
select t.ok('pani page: own row saved', (select name = 'Ravi' and contact = '9000009001' and village = 'Karimnagar' and lat is not null and avail = 'today' from public.pn_workers where phone = '919000009001'));
select t.ok('pani page: other row untouched', (select name is null and contact is null from public.pn_workers where phone = '919000009002'));
select t.ok('pani page: now registered for the bot', (select public.pn_get_svc('919000009001')->>'registered') = 'true');
