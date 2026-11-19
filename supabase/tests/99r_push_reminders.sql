-- Phone reminders (20261119150000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000feb1', 'pr-p1@example.test'),
  ('00000000-0000-0000-0000-00000000feb2', 'pr-p2@example.test');
select t.ok('visitors have no access', not has_table_privilege('anon', 'public.push_subscriptions', 'SELECT') and not has_table_privilege('anon', 'public.push_subscriptions', 'INSERT'));
select t.ok('nobody but the server touches the sent log', not has_table_privilege('authenticated', 'public.push_sent', 'SELECT') and not has_table_privilege('authenticated', 'public.push_sent', 'INSERT'));
select t.as_user('00000000-0000-0000-0000-00000000feb1');
select t.ok('saves own subscription', not t.fails($$insert into public.push_subscriptions(endpoint, p256dh, auth) values ('https://fcm.googleapis.com/fcm/send/abc', repeat('A', 87), repeat('B', 22))$$));
select t.ok('non-https endpoint refused', t.fails($$insert into public.push_subscriptions(endpoint, p256dh, auth) values ('http://evil.example/x', repeat('A', 87), repeat('B', 22))$$));
select t.ok('bad key refused', t.fails($$insert into public.push_subscriptions(endpoint, p256dh, auth) values ('https://fcm.googleapis.com/fcm/send/def', 'short', repeat('B', 22))$$));
select t.ok('cannot save for someone else', t.fails($$insert into public.push_subscriptions(user_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-00000000feb2', 'https://fcm.googleapis.com/fcm/send/ghi', repeat('A', 87), repeat('B', 22))$$));
update public.push_subscriptions set endpoint = 'https://evil.example/x', user_id = '00000000-0000-0000-0000-00000000feb2';
select t.ok('endpoint and owner cannot be changed', (select endpoint = 'https://fcm.googleapis.com/fcm/send/abc' and user_id = '00000000-0000-0000-0000-00000000feb1' from public.push_subscriptions));
select t.as_user('00000000-0000-0000-0000-00000000feb2');
select t.ok('another person sees nothing', (select count(*) = 0 from public.push_subscriptions));
delete from public.push_subscriptions;
select t.as_user('00000000-0000-0000-0000-00000000feb1');
select t.ok('another person deleted nothing', (select count(*) = 1 from public.push_subscriptions));
delete from public.push_subscriptions;
select t.ok('owner can turn reminders off (delete)', (select count(*) = 0 from public.push_subscriptions));
