-- Teachers for Kids' Corner (20261130160000_learn_teach_kids). Synthetic people only.
-- e201 dance teacher (promises), e202 tutor (no promise), e203 parent.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000e201', 'ltk-dance@test.local'),
  ('00000000-0000-0000-0000-00000000e202', 'ltk-tutor@test.local'),
  ('00000000-0000-0000-0000-00000000e203', 'ltk-parent@test.local') on conflict do nothing;

select t.as_user('00000000-0000-0000-0000-00000000e202');
select t.ok('ltk: card without the promise', public.lt_save_teacher('Kiran Sir', 'school', array['Maths'], null, null, null, null, null));
select t.ok('ltk: no promise = not for kids', (public.lt_my()->'teacher'->>'kids_ok')::boolean = false and (public.lt_my()->'teacher'->>'kids_pledge_at') is null);
select t.ok('ltk: children''s class refused without the promise',
  t.fails($$select public.lt_announce('class', 'Maths fun for kids', null, null, null, null, null, null, null, null, false, 7, true, 6, 9)$$, 'kids_pledge_needed'));
select t.ok('ltk: a grown-ups class still works', public.lt_announce('class', 'Maths for adults', null, null, null, null, null, null, null, null, false, 7) is not null);

select t.as_user('00000000-0000-0000-0000-00000000e201');
select t.ok('ltk: card with the promise', public.lt_save_teacher('Swathi Madam', 'dance', array['Folk dance'], 'Karimnagar', array['group'], null, '95555 00000', null, true));
select t.ok('ltk: promise time recorded', (public.lt_my()->'teacher'->>'kids_ok')::boolean and (public.lt_my()->'teacher'->>'kids_pledge_at') is not null);
select t.ok('ltk: bad ages refused', t.fails($$select public.lt_announce('class', 'Folk dance for kids', null, null, null, null, null, null, null, null, false, 7, true, 12, 6)$$, 'bad_ages'));
select t.ok('ltk: age 2 refused', t.fails($$select public.lt_announce('class', 'Folk dance for kids', null, null, null, null, null, null, null, null, false, 7, true, 2, 6)$$, 'bad_ages'));
select t.ok('ltk: children''s class announced', public.lt_announce('batch', 'Folk dance for kids', null, 'Dance', null, 'Sat 4 pm', null, null, null, 12, false, 30, true, 6, 12) is not null);
select t.ok('ltk: ages ignored on a grown-ups post', public.lt_announce('class', 'Dance for adults', null, null, null, null, null, null, null, null, false, 7, false, 6, 9) is not null);

select t.as_user(null);
select t.ok('ltk: visitors see only children''s classes with p_kids', jsonb_array_length(public.lt_browse('', '', 60, true)) = 1);
select t.ok('ltk: the children''s class shows its ages', (public.lt_browse('', '', 60, true)->0->>'age_from')::int = 6 and (public.lt_browse('', '', 60, true)->0->>'age_to')::int = 12);
select t.ok('ltk: teacher marked as kids_ok', (public.lt_browse('', '', 60, true)->0->'teacher'->>'kids_ok')::boolean);
select t.ok('ltk: grown-ups post has no ages', (select (x->>'age_from') is null from jsonb_array_elements(public.lt_browse('', 'adults dance', 60)) x limit 1));
select t.ok('ltk: no phone in the kids list', position('95555' in public.lt_browse('', '', 60, true)::text) = 0);

select t.as_user('00000000-0000-0000-0000-00000000e203');
select t.ok('ltk: parent asks (for_child not ticked)', public.lt_ask((public.lt_browse('', '', 1, true)->0->>'id')::uuid, 'Ramya', 'Daughter, 8', null, false) is not null);
select t.as_user('00000000-0000-0000-0000-00000000e201');
select t.ok('ltk: request to a children''s class is always for a child', (public.lt_my()->'to_me'->0->>'for_child')::boolean);

select t.ok('ltk: teacher turns children off', public.lt_save_teacher('Swathi Madam', 'dance', array['Folk dance'], 'Karimnagar', array['group'], null, '95555 00000', null, false));
select t.ok('ltk: which clears the promise', (public.lt_my()->'teacher'->>'kids_pledge_at') is null);
select t.ok('ltk: and new children''s classes are refused again',
  t.fails($$select public.lt_announce('class', 'Another kids class', null, null, null, null, null, null, null, null, false, 7, true, null, null)$$, 'kids_pledge_needed'));
select t.ok('ltk: old 3-argument browse is gone', t.fails($$select public.lt_browse('', '', 60::integer, null::boolean, 1)$$));
reset role;
