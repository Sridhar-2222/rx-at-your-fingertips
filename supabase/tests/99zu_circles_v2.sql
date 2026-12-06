-- Circles v2 (20261202120000_circles_v2). Synthetic people only.
-- e201 admin/creator, e202 member, e203 outsider, e204 friend inviter.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000e201', 'c2-admin@test.local'),
  ('00000000-0000-0000-0000-00000000e202', 'c2-member@test.local'),
  ('00000000-0000-0000-0000-00000000e203', 'c2-outsider@test.local'),
  ('00000000-0000-0000-0000-00000000e204', 'c2-friend@test.local') on conflict do nothing;

select t.as_user(null);
select t.ok('c2: visitors cannot make a circle', t.fails($$select public.gr_create_circle('Private pals', null, 'friends', null, 'Ravi', true)$$));
select t.ok('c2: visitors cannot read unread counts', t.fails($$select * from public.gr_unread()$$));

-- private circle
select t.as_user('00000000-0000-0000-0000-00000000e201');
select t.ok('c2: phone number in the circle name refused', t.fails($$select public.gr_create_circle('Call 9848012345', null, 'friends', null, 'Ravi', true)$$));
create temp table c(id uuid, code text);
insert into c select public.gr_create_circle('Private pals', 'just us', 'friends', null, 'Ravi', true), null;
update c set code = (select invite_code from public.gr_groups where id = c.id);
select t.ok('c2: private circle is invitation-only with a code', (select count(*) from public.gr_groups g, c where g.id = c.id and not g.is_open and g.invite_code ~ '^[A-Z2-9]{8}$') = 1);
create temp table o(a uuid, b uuid);
insert into o select public.gr_create_circle('Open pals', null, 'music', null, 'Ravi', false), public.gr_create_circle('Odd topic', null, 'casino', null, 'Ravi', false);
select t.ok('c2: an open circle has no invite code', (select invite_code is null and is_open from public.gr_groups g, o where g.id = o.a));
select t.ok('c2: unknown topic falls back to other', (select topic = 'other' from public.gr_groups g, o where g.id = o.b));
select t.ok('c2: a 4th circle in a day is refused', t.fails($$select public.gr_create_circle('Fourth', null, 'fun', null, 'Ravi', false)$$));

select t.as_user('00000000-0000-0000-0000-00000000e203');
select t.ok('c2: outsider cannot see the private circle', (select count(*) from public.gr_groups g, c where g.id = c.id) = 0);
select t.ok('c2: wrong code refused', t.fails($$select public.gr_join_code('AAAAAAAA', 'Sita')$$));
select t.ok('c2: plain join of a private circle refused', t.fails(format($$select public.gr_join(%L, 'Sita')$$, (select id from c))));

select t.as_user('00000000-0000-0000-0000-00000000e202');
select t.ok('c2: member joins with the code (lower case ok)', public.gr_join_code(lower((select code from c)), 'Lata') = (select id from c));
select t.ok('c2: member sees the private circle', (select count(*) from public.gr_groups g, c where g.id = c.id) = 1);
select t.ok('c2: member cannot change the code', t.fails(format($$select public.gr_rotate_invite(%L)$$, (select id from c))));
select t.ok('c2: members cannot read other people''s read times', t.fails($$select last_read_at from public.gr_members$$));
select t.ok('c2: members see names', (select count(*) from (select display_name from public.gr_members) x) = 2);

select t.as_user('00000000-0000-0000-0000-00000000e201');
select t.ok('c2: admin changes the code, old one dies', (select public.gr_rotate_invite((select id from c)) <> (select code from c)));
select t.as_user('00000000-0000-0000-0000-00000000e203');
select t.ok('c2: old code no longer works', t.fails(format($$select public.gr_join_code(%L, 'Sita')$$, (select code from c))));

-- unread, mute, pin
select t.as_user('00000000-0000-0000-0000-00000000e201');
create temp table p(id uuid);
insert into p select public.gr_post((select id from c), 'text', 'Welcome all', null, null, null, null, null);
select t.as_user('00000000-0000-0000-0000-00000000e202');
select t.ok('c2: member has 1 unread, not muted', (select n = 1 and not muted from public.gr_unread() where group_id = (select id from c)));
select t.ok('c2: mute works', public.gr_set_muted((select id from c), true));
select t.ok('c2: muted shows in unread', (select muted from public.gr_unread() where group_id = (select id from c)));
select t.ok('c2: mark read works', public.gr_mark_read((select id from c)));
select t.ok('c2: mark read clears unread', (select n = 0 from public.gr_unread() where group_id = (select id from c)));
select t.ok('c2: member cannot pin in a circle', t.fails(format($$select public.gr_pin(%L, %L)$$, (select id from c), (select id from p))));
select t.as_user('00000000-0000-0000-0000-00000000e201');
select t.ok('c2: admin pins', public.gr_pin((select id from c), (select id from p)));
select t.ok('c2: the pin shows on the circle', (select pinned_post = (select id from p) from public.gr_groups where id = (select id from c)));
select t.ok('c2: admin cannot pin a post from elsewhere', t.fails($$select public.gr_pin((select id from c), gen_random_uuid())$$));
select t.ok('c2: admin unpins', public.gr_pin((select id from c), null));
select t.ok('c2: the pin is gone', (select pinned_post is null from public.gr_groups where id = (select id from c)));

-- friend invitation → private 1:1 chat
select t.as_user('00000000-0000-0000-0000-00000000e204');
create temp table f(code text);
insert into f select public.gr_make_friend_link('Kiran');
select t.ok('c2: friend link is 8 safe letters', (select code ~ '^[A-Z2-9]{8}$' from f));
select t.ok('c2: no chat exists before the other person accepts', (select count(*) from public.gr_groups where kind = 'dm') = 0);
select t.ok('c2: cannot accept my own link', t.fails(format($$select public.gr_accept_friend_link(%L, 'Kiran')$$, (select code from f))));
select t.ok('c2: own link shows no preview', public.gr_friend_link_info((select code from f)) is null);
select t.as_user('00000000-0000-0000-0000-00000000e203');
select t.ok('c2: invitee sees only the inviter''s chosen name', public.gr_friend_link_info((select code from f)) = 'Kiran');
create temp table d(id uuid);
insert into d select public.gr_accept_friend_link((select code from f), 'Sita');
select t.ok('c2: chat is a private 1:1 with two members', (select kind = 'dm' and not is_open from public.gr_groups where id = (select id from d)) and (select count(*) from public.gr_members where group_id = (select id from d)) = 2);
select t.ok('c2: the link works once only', t.fails(format($$select public.gr_accept_friend_link(%L, 'Sita')$$, (select code from f))));
select t.ok('c2: they can talk', public.gr_post((select id from d), 'text', 'Hi Kiran', null, null, null, null, null) is not null);
select t.as_user('00000000-0000-0000-0000-00000000e202');
select t.ok('c2: a third person cannot see the chat', (select count(*) from public.gr_groups g, d where g.id = d.id) = 0);
select t.ok('c2: a third person cannot post in it', t.fails(format($$select public.gr_post(%L, 'text', 'hello', null, null, null, null, null)$$, (select id from d))));

-- block freezes the 1:1 chat; unblock reopens it
select t.as_user('00000000-0000-0000-0000-00000000e204');
select t.ok('c2: block', public.gr_block_user('00000000-0000-0000-0000-00000000e203'));
select t.ok('c2: blocked chat takes no messages from either side', t.fails(format($$select public.gr_post(%L, 'text', 'hello?', null, null, null, null, null)$$, (select id from d))));
select t.as_user('00000000-0000-0000-0000-00000000e203');
select t.ok('c2: the blocked person cannot post either', t.fails(format($$select public.gr_post(%L, 'text', 'please', null, null, null, null, null)$$, (select id from d))));
select t.ok('c2: the blocked person cannot see who blocked them', (select count(*) from public.gr_blocks) = 0);
select t.as_user('00000000-0000-0000-0000-00000000e204');
select t.ok('c2: blocker sees own block list', (select count(*) from public.gr_blocks) = 1);
select t.ok('c2: cannot block myself', t.fails($$select public.gr_block_user('00000000-0000-0000-0000-00000000e204')$$));
select t.ok('c2: unblock', public.gr_unblock_user('00000000-0000-0000-0000-00000000e203'));
select t.ok('c2: unblock reopens the chat', public.gr_post((select id from d), 'text', 'sorry', null, null, null, null, null) is not null);

-- a blocked person cannot be re-invited by link
select t.ok('c2: block then new link is refused', public.gr_block_user('00000000-0000-0000-0000-00000000e203'));
select t.as_user('00000000-0000-0000-0000-00000000e203');
create temp table f2(code text);
insert into f2 select public.gr_make_friend_link('Sita');
select t.as_user('00000000-0000-0000-0000-00000000e204');
select t.ok('c2: blocker cannot accept the blocked person''s link', t.fails(format($$select public.gr_accept_friend_link(%L, 'Kiran')$$, (select code from f2))));

-- starter circles and no direct writes
select t.ok('c2: job and youth starter circles exist', (select count(*) from public.gr_groups where created_by is null and topic in ('pharmacy','freshers','skilled','interview','alerts','friends','college','talent','music','art','games','live','town')) >= 13);
select t.ok('c2: no direct table writes', t.fails($$update public.gr_members set muted = true$$) and t.fails($$insert into public.gr_blocks(user_id, blocked_id) values (auth.uid(), gen_random_uuid())$$) and t.fails($$select * from public.gr_friend_links$$));
