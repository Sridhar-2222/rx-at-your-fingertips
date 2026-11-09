-- WhatsApp forward-to-save (20261109160000). Synthetic data only. A = linked person, B = someone else (linked too).
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000f5001', 'fs-a@example.test'),
  ('00000000-0000-0000-0000-0000000f5002', 'fs-b@example.test');
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-0000000f5001', '919000005001'),
  ('00000000-0000-0000-0000-0000000f5002', '919000005002');
create temp table fs(k text primary key, val jsonb);
grant all on fs to anon, authenticated, service_role;
grant usage on schema t to service_role;
grant execute on all functions in schema t to service_role;

-- Only the bot (service role) can save: visitors and signed-in people cannot call these functions.
select t.as_user(null);
select t.ok('fs: visitors cannot save', t.fails($$select public.wa_save_items('919000005001', '[{"kind":"note","note":"x"}]')$$));
select t.as_user('00000000-0000-0000-0000-0000000f5002');
select t.ok('fs: a signed-in person cannot save as someone else', t.fails($$select public.wa_save_items('919000005001', '[{"kind":"note","note":"x"}]')$$));
select t.ok('fs: a signed-in person cannot set categories', t.fails($$select public.wa_set_saved_category('919000005001', '{}'::uuid[], 'Other')$$));

reset role;
set role service_role;
select t.ok('fs: an unlinked number cannot save', t.fails($$select public.wa_save_items('919000009999', '[{"kind":"note","note":"x"}]')$$));
insert into fs values ('r1', public.wa_save_items('919000005001', '[
  {"kind":"link","url":"https://www.youtube.com/watch?v=abc","title":"Sugar tips","note":"WhatsApp","source":"YouTube"},
  {"kind":"link","url":"https://maps.app.goo.gl/xyz","title":"Clinic","note":"WhatsApp","source":"Google Maps"}]'));
select t.ok('fs: two links saved', (select jsonb_array_length(val->'ids') = 2 and (val->>'duplicates')::int = 0 from fs where k = 'r1'));
insert into fs values ('r2', public.wa_save_items('919000005001', '[{"kind":"link","url":"https://www.youtube.com/watch?v=abc","title":"again"}, {"kind":"note","note":"Gas booked 9 Nov","source":"WhatsApp"}]'));
select t.ok('fs: a link already saved is skipped; the note is saved', (select jsonb_array_length(val->'ids') = 1 and (val->>'duplicates')::int = 1 from fs where k = 'r2'));
select t.ok('fs: a non-web link is refused', t.fails($$select public.wa_save_items('919000005001', '[{"kind":"link","url":"javascript:alert(1)"}]')$$));
select t.ok('fs: an empty note is refused', t.fails($$select public.wa_save_items('919000005001', '[{"kind":"note","note":"  "}]')$$));
select t.ok('fs: more than 10 items are refused', t.fails(format('select public.wa_save_items(%L, %L)', '919000005001', (select jsonb_agg(jsonb_build_object('kind','note','note','n'||g)) from generate_series(1, 11) g))));
select t.ok('fs: a bad category is refused', t.fails(format('select public.wa_set_saved_category(%L, %L::uuid[], %L)', '919000005001', (select array_agg(x)::text from jsonb_array_elements_text((select val->'ids' from fs where k = 'r1')) x), 'Hacked')));
select t.ok('fs: category set on own items', (select public.wa_set_saved_category('919000005001', (select array_agg(x::uuid) from jsonb_array_elements_text((select val->'ids' from fs where k = 'r1')) x), 'Medicine information') = 2));
select t.ok('fs: B cannot change A''s items', (select public.wa_set_saved_category('919000005002', (select array_agg(x::uuid) from jsonb_array_elements_text((select val->'ids' from fs where k = 'r1')) x), 'Other') = 0));
reset role;

select t.as_user('00000000-0000-0000-0000-0000000f5001');
select t.ok('fs: A sees the 3 items in their own Saved, links in the chosen category', (select count(*) = 3 and count(*) filter (where category = 'Medicine information') = 2 from customer_vault.saved_items));
select t.ok('fs: source kept', (select count(*) = 1 from customer_vault.saved_items where source = 'Google Maps'));
select t.as_user('00000000-0000-0000-0000-0000000f5002');
select t.ok('fs: B sees none of A''s items', (select count(*) = 0 from customer_vault.saved_items));
reset role;
set role service_role;
select t.ok('fs: the bot can wait for a category choice', not t.fails($$insert into public.wa_pending(wa_number, action, payload, expires_at) values ('919000005001', 'item_category', '{"ids":[]}', now() + interval '15 minutes')$$));
reset role;
