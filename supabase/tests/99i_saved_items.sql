-- Save to Vault (20261109144006). Synthetic data only. A = owner, B = someone else, S = a business A joined.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000c5001', 'sv-a@example.test'),
  ('00000000-0000-0000-0000-0000000c5002', 'sv-b@example.test');

select t.as_user('00000000-0000-0000-0000-0000000c5001');
select t.ok('sv: save a reel link with category and note', not t.fails($$insert into customer_vault.saved_items(kind, url, title, note, category, source) values ('link', 'https://www.instagram.com/reel/abc123/', 'Sugar control tips', 'Ask the pharmacist', 'Medicine information', 'Instagram')$$));
select t.ok('sv: save a plain note', not t.fails($$insert into customer_vault.saved_items(kind, note, category) values ('note', 'Gas cylinder booked 9 Nov', 'Home')$$));
select t.ok('sv: a non-web link is refused', t.fails($$insert into customer_vault.saved_items(kind, url) values ('link', 'javascript:alert(1)')$$));
select t.ok('sv: a link item needs a link', t.fails($$insert into customer_vault.saved_items(kind, note) values ('link', 'x')$$));
select t.ok('sv: an empty note is refused', t.fails($$insert into customer_vault.saved_items(kind, note) values ('note', '  ')$$));
select t.ok('sv: cannot save into someone else''s vault', t.fails($$insert into customer_vault.saved_items(owner_id, kind, note) values ('00000000-0000-0000-0000-0000000c5002', 'note', 'x')$$));
select t.ok('sv: owner sees own items', (select count(*) = 2 from customer_vault.saved_items));
update customer_vault.saved_items set category = 'Health' where kind = 'note';
select t.ok('sv: owner can change the category', (select count(*) = 1 from customer_vault.saved_items where category = 'Health'));

select t.as_user('00000000-0000-0000-0000-0000000c5002');
select t.ok('sv: someone else sees nothing', (select count(*) = 0 from customer_vault.saved_items));
update customer_vault.saved_items set note = 'hacked';
delete from customer_vault.saved_items;
select t.as_user('00000000-0000-0000-0000-0000000c5001');
select t.ok('sv: someone else could not change or delete', (select count(*) = 2 from customer_vault.saved_items where coalesce(note, '') <> 'hacked'));

select t.as_user(null);
select t.ok('sv: visitors see nothing', t.fails($$select count(*) from customer_vault.saved_items$$));

select t.as_user('00000000-0000-0000-0000-0000000c5001');
delete from customer_vault.saved_items where kind = 'note';
select t.ok('sv: owner deletes', (select count(*) = 1 from customer_vault.saved_items));
reset role;
