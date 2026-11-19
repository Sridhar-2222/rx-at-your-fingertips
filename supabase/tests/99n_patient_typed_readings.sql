-- Typed / spoken sugar and BP readings (20261119070000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fe71', 'tr-p1@example.test'),
  ('00000000-0000-0000-0000-00000000fe72', 'tr-p2@example.test');

select t.as_user('00000000-0000-0000-0000-00000000fe71');
select t.ok('without Vital Check consent nothing saves', t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 142, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 142, 'mg/dL', now())$$));
insert into public.vital_preferences(user_id, enabled) values ('00000000-0000-0000-0000-00000000fe71', true);

select t.ok('typed sugar with meal context saves', not t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, meal_context, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 142, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 142, 'mg/dL', 'after_meal', now())$$));
select t.ok('typed sugar in mmol/L saves', not t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 7.8, 'mmol/L', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 7.8, 'mmol/L', now() - interval '3 hours')$$));
select t.ok('typed BP saves', not t.fails($$insert into public.vital_readings(user_id, metric, value, value_secondary, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'bp', 138, 88, 'mmHg', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 138, 'mmHg', now())$$));
select t.ok('impossible sugar refused', t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 5000, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 5000, 'mg/dL', now())$$));
select t.ok('BP with lower top number refused', t.fails($$insert into public.vital_readings(user_id, metric, value, value_secondary, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'bp', 80, 120, 'mmHg', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 80, 'mmHg', now())$$));
select t.ok('unconfirmed (no read-back) refused', t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 120, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'not_required', 120, 'mg/dL', now())$$));
select t.ok('meal context only on sugar', t.fails($$insert into public.vital_readings(user_id, metric, value, value_secondary, unit, method, source, origin, channel, review_status, original_value, original_unit, meal_context, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'bp', 130, 80, 'mmHg', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 130, 'mmHg', 'fasting', now())$$));
select t.ok('older than 2 days refused', t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 120, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 120, 'mg/dL', now() - interval '3 days')$$));
select t.ok('existing photo-read sugar path still works', not t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe71', 'glucose', 110, 'mg/dL', 'measured', 'glucometer_display', 'device', 'photo_ocr', 'confirmed', 110, 'mg/dL', now())$$));
select t.ok('cannot save for another patient', t.fails($$insert into public.vital_readings(user_id, metric, value, unit, method, source, origin, channel, review_status, original_value, original_unit, observed_at)
  values ('00000000-0000-0000-0000-00000000fe72', 'glucose', 120, 'mg/dL', 'manual', 'meter_entry', 'manual', 'typed', 'confirmed', 120, 'mg/dL', now())$$));

select t.as_user('00000000-0000-0000-0000-00000000fe72');
select t.ok('another patient sees none of it', (select count(*) = 0 from public.vital_readings));
