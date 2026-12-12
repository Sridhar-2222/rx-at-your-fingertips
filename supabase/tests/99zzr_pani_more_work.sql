-- More work types (20261212190000_pani_more_work). Synthetic numbers only.
reset role;
set role service_role;
select t.ok('more work: new type driver saved', (select public.pn_save_svc('919000008101', '{"work":"driver"}')->>'ok') = 'true');
select t.ok('more work: new type care saved', (select public.pn_save_svc('919000008101', '{"work":"care"}')->>'ok') = 'true');
select t.ok('more work: old type build still saved', (select public.pn_save_svc('919000008101', '{"work":"build"}')->>'ok') = 'true');
select t.ok('more work: new type beedi saved', (select public.pn_save_svc('919000008101', '{"work":"beedi"}')->>'ok') = 'true');
select t.ok('more work: unknown type refused', coalesce((select public.pn_save_svc('919000008101', '{"work":"pilot"}')->>'ok'), 'false') <> 'true');
reset role;
