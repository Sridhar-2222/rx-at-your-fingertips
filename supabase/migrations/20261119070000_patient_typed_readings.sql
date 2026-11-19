-- Typed / spoken sugar and BP readings (owner, 19 Nov 2026: Patient Fingertip step 3 "Record sugar and BP by
-- typing or voice, with read-back before saving"). Additive: adds one optional column and ONE new allowed path to
-- the existing vital_readings check; every existing path is copied unchanged from 20261103023937.
-- Existing protections stay: owner-only RLS, Vital Check consent required (policy + trigger), reading time within
-- the last 2 days. The patient typed the number from their own meter; the app never judges it against a target.

alter table public.vital_readings add column if not exists meal_context text;
alter table public.vital_readings drop constraint if exists vital_readings_meal_context_check;
alter table public.vital_readings add constraint vital_readings_meal_context_check
  check (meal_context is null or (metric = 'glucose' and meal_context in ('fasting','before_meal','after_meal','bedtime','random')));

alter table public.vital_readings drop constraint if exists vital_readings_check;
alter table public.vital_readings add constraint vital_readings_check check (coalesce(
  (metric='steps' and source in ('health_connect','healthkit') and method='measured' and unit='steps' and value between 0 and 200000 and value=trunc(value)) or
  (metric='pulse' and source='camera' and method='estimated' and unit='bpm' and value between 40 and 200) or
  (metric='breathing' and source='breath_taps' and method='estimated' and unit='breaths/min' and value between 1 and 80) or
  (metric='temperature' and source='thermometer_entry' and method='manual' and unit='C' and value between 30 and 45) or
  (metric='sleep' and source='sleep_log' and method='manual' and origin='manual' and channel='typed' and unit='min' and value between 30 and 1080 and value=trunc(value)) or
  (channel='photo_ocr' and origin='device' and method='measured' and review_status='confirmed' and original_value is not null and (
     (metric='temperature' and source='thermometer_display' and unit='C' and value between 30 and 45 and original_unit in ('C','F')) or
     (metric='spo2' and source='oximeter_display' and unit='%' and value between 50 and 100 and original_unit='%') or
     (metric='pulse' and source='oximeter_display' and unit='bpm' and value between 30 and 250 and original_unit='bpm') or
     (metric='bp' and source='bp_monitor_display' and unit='mmHg' and original_unit='mmHg' and value between 50 and 300 and value_secondary between 30 and 200 and value > value_secondary) or
     (metric='glucose' and source='glucometer_display' and original_unit=unit and (
        (unit='mg/dL' and value between 10 and 1000) or (unit='mmol/L' and value between 0.5 and 55)))
  )) or
  -- New (step 3): the patient typed or spoke the number shown on their own meter, then confirmed the read-back.
  (source='meter_entry' and channel='typed' and origin='manual' and method='manual' and review_status='confirmed'
     and original_value = value and original_unit = unit and (
     (metric='glucose' and ((unit='mg/dL' and value between 10 and 1000) or (unit='mmol/L' and value between 0.5 and 55))) or
     (metric='bp' and unit='mmHg' and value between 50 and 300 and value = trunc(value)
        and value_secondary between 30 and 200 and value_secondary = trunc(value_secondary) and value > value_secondary)
  ))
, false));
