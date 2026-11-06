-- Photo Desk second-person review (20261106200000). Synthetic data only.
-- SO = shop owner, SS = shop staff (submitter), XO = other shop owner, PO = platform owner (not a member).
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000009a1', 'pd-owner@example.test'),
  ('00000000-0000-0000-0000-0000000009a2', 'pd-staff@example.test'),
  ('00000000-0000-0000-0000-0000000009a3', 'pd-other@example.test'),
  ('00000000-0000-0000-0000-0000000009a4', 'pd-platform@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000009a4');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-0000000000a1', 'chemist', 'ZZ Photo Desk Shop'),
  ('90000000-0000-0000-0000-0000000000a2', 'chemist', 'ZZ Photo Desk Other');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000009a1', 'owner'),
  ('90000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000009a2', 'staff'),
  ('90000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000009a3', 'owner');
-- Two product captures: one by staff, one by the owner. Photos exist in the private bucket.
insert into public.chemist_capture_drafts(id, business_id, created_by, operation, photos, details) values
  ('9d000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000009a2', 'product',
   '[{"path":"90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg","side":"front","name":"f","type":"image/jpeg","size":1}]', '{}'),
  ('9d000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000009a1', 'product',
   '[{"path":"90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000002/front.jpg","side":"front","name":"f","type":"image/jpeg","size":1}]', '{}');
insert into storage.objects(bucket_id, name) values
  ('chemist-captures', '90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg'),
  ('chemist-captures', '90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000002/front.jpg');

select t.as_user('00000000-0000-0000-0000-0000000009a2');
select t.ok('staff confirms a product capture',
  public.confirm_chemist_capture('9d000000-0000-0000-0000-000000000001',
    '{"product_name":"Dolo 650 mg","brand":"Micro Labs","strength":"650 mg","quantity":"10","back_not_applicable":"true"}'::jsonb, true) = 'recorded');
select t.as_user('00000000-0000-0000-0000-0000000009a1');
select t.ok('owner confirms own product capture',
  public.confirm_chemist_capture('9d000000-0000-0000-0000-000000000002',
    '{"product_name":"Pan 40","quantity":"5","back_not_applicable":"true"}'::jsonb, true) = 'recorded');
reset role;
select t.ok('recorded product captures enter review',
  (select count(*) from public.chemist_capture_drafts where id::text like '9d000000%' and review_state = 'pending_review') = 2);

select t.as_user('00000000-0000-0000-0000-0000000009a2');
select t.ok('staff sees no review queue', t.rows('select * from public.list_capture_reviews()') = 0);
select t.ok('staff cannot review', t.fails($$select public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', true)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000009a3');
select t.ok('other shop owner sees no review queue', t.rows('select * from public.list_capture_reviews()') = 0);
select t.ok('other shop owner cannot review', t.fails($$select public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', true)$$, 'not_allowed'));
select t.ok('other shop owner cannot open review photos', not public.can_review_capture_object('90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg'));

select t.as_user('00000000-0000-0000-0000-0000000009a1');
select t.ok('owner sees both pending captures with stock rows',
  t.rows('select * from public.list_capture_reviews() where stock is not null') = 2);
select t.ok('owner can open review photos', public.can_review_capture_object('90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg'));
select t.ok('owner cannot review own submission', t.fails($$select public.review_chemist_capture('9d000000-0000-0000-0000-000000000002', true)$$, 'own_submission'));
select t.ok('correction needs a note', t.fails($$select public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', false, ' ')$$, 'note_required'));
select t.ok('owner requests a correction',
  public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', false, 'Strength looks wrong, check the strip') = 'correction_requested');
select t.ok('cannot review twice', t.fails($$select public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', true)$$, 'not_pending'));
reset role;
select t.ok('correction puts the stock row back to needs_review',
  (select review_status from public.shop_stock_entries where front_photo_path = '90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg') = 'needs_review');

select t.as_user('00000000-0000-0000-0000-0000000009a2');
select t.ok('submitter sees the correction note on own capture',
  (select review_note from public.chemist_capture_drafts where id = '9d000000-0000-0000-0000-000000000001') = 'Strength looks wrong, check the strip');
update public.shop_stock_entries set product_name = 'Dolo 650', review_status = 'verified'
 where front_photo_path = '90000000-0000-0000-0000-0000000000a1/9d000000-0000-0000-0000-000000000001/front.jpg';
reset role;
select t.ok('re-confirming the stock row sends the capture back to review',
  (select review_state from public.chemist_capture_drafts where id = '9d000000-0000-0000-0000-000000000001') = 'pending_review');

select t.as_user('00000000-0000-0000-0000-0000000009a4');
select t.ok('platform owner sees the queue without shop membership', t.rows('select * from public.list_capture_reviews()') = 2);
select t.ok('platform owner approves the owner''s own submission',
  public.review_chemist_capture('9d000000-0000-0000-0000-000000000002', true) = 'approved');
select t.ok('platform owner approves the corrected capture',
  public.review_chemist_capture('9d000000-0000-0000-0000-000000000001', true, 'Fixed') = 'approved');
reset role;
select t.ok('reviews are audited without the note',
  (select count(*) from public.audit_logs where entity_type = 'chemist_capture' and action like 'review_%'
     and entity_id::text like '9d000000%' and details = '{}'::jsonb) = 3);
select t.ok('bad state is refused', t.fails($$select * from public.list_capture_reviews('everything')$$));
select t.ok('anon cannot list or review',
  not has_function_privilege('anon', 'public.list_capture_reviews(text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.review_chemist_capture(uuid, boolean, text)', 'EXECUTE'));
select t.ok('authenticated cannot write review columns directly',
  not has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'UPDATE'));
