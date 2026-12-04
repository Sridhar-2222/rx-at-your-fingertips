-- Signed-in hand-off links (20261129130634_wa_go_links). Synthetic data only; runs after 99zn/99zo (same users).
-- 919000007001 = WhatsApp account f7001 (auto-linked in 99zn); 919000009999 = a number with no account.
reset role;
create temp table wg(k text primary key, val text);
grant all on wg to anon, authenticated, service_role;

-- Only the bot / app server (service role) can make or use links.
select t.as_user(null);
select t.ok('wg: visitors cannot make links', t.fails($$select public.wa_go_create('919000007001', '/vault')$$));
select t.ok('wg: visitors cannot use links', t.fails($$select * from public.wa_go_claim('abcdefghijklmnopqrstuvwx')$$));
select t.ok('wg: visitors cannot read the table', t.fails($$select * from public.wa_go_links$$));
select t.as_user('00000000-0000-0000-0000-0000000f7003');
select t.ok('wg: a signed-in person cannot make a link for another number', t.fails($$select public.wa_go_create('919000007001', '/vault')$$));
select t.ok('wg: a signed-in person cannot use links', t.fails($$select * from public.wa_go_claim('abcdefghijklmnopqrstuvwx')$$));

reset role;
set role service_role;
insert into wg values ('a', public.wa_go_create('919000007001', '/purchase-invoice'));
select t.ok('wg: a linked number gets a 24-letter code', (select val ~ '^[A-Za-z0-9_-]{24}$' from wg where k = 'a'));
select t.ok('wg: a number with no account gets nothing', public.wa_go_create('919000009999', '/vault') is null);
select t.ok('wg: a screen not on the list gets nothing', public.wa_go_create('919000007001', '/push-setup') is null);
select t.ok('wg: an outside address gets nothing', public.wa_go_create('919000007001', 'https://evil.example') is null);
select t.ok('wg: a bad number gets nothing', public.wa_go_create('91-abc', '/vault') is null);
reset role;
select t.ok('wg: only the hash is kept', not exists (select 1 from public.wa_go_links g join wg on wg.k = 'a' where g.code_hash = wg.val));
set role service_role;

select t.ok('wg: the link opens the right person and screen',
  (select count(*) = 1 and min(user_id::text) = '00000000-0000-0000-0000-0000000f7001' and min(path) = '/purchase-invoice'
     from public.wa_go_claim((select val from wg where k = 'a'))));
select t.ok('wg: the same link works only once', (select count(*) = 0 from public.wa_go_claim((select val from wg where k = 'a'))));
select t.ok('wg: a made-up code opens nothing', (select count(*) = 0 from public.wa_go_claim('abcdefghijklmnopqrstuvwx')));
select t.ok('wg: a wrong-shaped code opens nothing', (select count(*) = 0 from public.wa_go_claim('short')));

insert into wg values ('b', public.wa_go_create('919000007001', '/vault'));
reset role;
update public.wa_go_links set expires_at = now() - interval '1 second' where used_at is null;
set role service_role;
select t.ok('wg: an expired link opens nothing', (select count(*) = 0 from public.wa_go_claim((select val from wg where k = 'b'))));

-- At most 5 open links: the 6th closes the older ones.
insert into wg select 'c' || i, public.wa_go_create('919000007001', '/vault') from generate_series(1, 6) i;
select t.ok('wg: the newest link still works', (select count(*) = 1 from public.wa_go_claim((select val from wg where k = 'c6'))));
select t.ok('wg: older links were closed', (select count(*) = 0 from public.wa_go_claim((select val from wg where k = 'c1'))));
reset role;
