-- BX-2 live voice daily cap (20261207062444_bz_live_voice_usage, LIVE 7 Dec 2026). Synthetic businesses only.
reset role;
insert into public.bz_businesses (word, name, kind) values ('lvdemo', 'Live Demo Hospital', 'hospital'), ('lvoff', 'Closed Demo', 'hotel')
  on conflict (word) do nothing;
update public.bz_businesses set active = false where word = 'lvoff';
-- Since 20261207120000 a business takes live calls only with live_voice on (and up to its own live_cap).
update public.bz_businesses set live_voice = true, live_cap = 2000 where word in ('lvdemo', 'lvoff');
set role service_role;
select t.ok('blv: first session is counted', (public.bz_live_claim('lvdemo', 2) ->> 'used') = '1');
select t.ok('blv: word is matched ignoring case and spaces', (public.bz_live_claim(' LVDemo ', 2) ->> 'used') = '2');
select t.ok('blv: over the cap is refused', (public.bz_live_claim('lvdemo', 2) ->> 'why') = 'cap');
select t.ok('blv: refused claim does not count', (select sessions from public.bz_live_usage u join public.bz_businesses b on b.id = u.biz_id where b.word = 'lvdemo') = 2);
select t.ok('blv: a higher cap allows one more', (public.bz_live_claim('lvdemo', 3) ->> 'ok') = 'true');
select t.ok('blv: unknown or inactive business is refused', (public.bz_live_claim('nosuchbiz', 5) ->> 'why') = 'no_business' and (public.bz_live_claim('lvoff', 5) ->> 'why') = 'no_business');
select t.ok('blv: odd words are refused', (public.bz_live_claim('a;drop', 5) ->> 'why') = 'no_business' and (public.bz_live_claim(null, 5) ->> 'why') = 'no_business');
select t.ok('blv: silly caps are refused', (public.bz_live_claim('lvdemo', 0) ->> 'why') = 'bad_cap' and (public.bz_live_claim('lvdemo', 5000) ->> 'why') = 'bad_cap');
reset role;
select t.as_user(null);
select t.ok('blv: visitors cannot claim', t.fails($$select public.bz_live_claim('lvdemo', 5)$$));
select t.ok('blv: visitors cannot read usage', t.fails($$select * from public.bz_live_usage$$));
reset role;
