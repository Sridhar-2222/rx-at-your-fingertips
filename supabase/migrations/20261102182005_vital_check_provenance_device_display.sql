alter table public.vital_readings
  add column origin text check (origin in ('device','phone_camera_estimate','patient_count','manual')),
  add column channel text check (channel in ('native_import','bluetooth','photo_ocr','typed','camera_estimate','tap_count')),
  add column original_value numeric,
  add column original_unit text,
  add column device_label text check (device_label is null or char_length(device_label) <= 80),
  add column external_id text check (external_id is null or char_length(external_id) <= 200),
  add column review_status text check (review_status in ('not_required','confirmed')),
  add column value_secondary numeric;
alter table public.vital_readings drop constraint vital_readings_metric_check;
alter table public.vital_readings add constraint vital_readings_metric_check
  check (metric in ('steps','pulse','breathing','temperature','spo2','bp','glucose'));
alter table public.vital_readings drop constraint vital_readings_check;
alter table public.vital_readings add constraint vital_readings_check check (coalesce(
  (metric='steps' and source in ('health_connect','healthkit') and method='measured' and unit='steps' and value between 0 and 200000 and value=trunc(value)) or
  (metric='pulse' and source='camera' and method='estimated' and unit='bpm' and value between 40 and 200) or
  (metric='breathing' and source='breath_taps' and method='estimated' and unit='breaths/min' and value between 1 and 80) or
  (metric='temperature' and source='thermometer_entry' and method='manual' and unit='C' and value between 30 and 45) or
  (channel='photo_ocr' and origin='device' and method='measured' and review_status='confirmed' and original_value is not null and (
     (metric='temperature' and source='thermometer_display' and unit='C' and value between 30 and 45 and original_unit in ('C','F')) or
     (metric='spo2' and source='oximeter_display' and unit='%' and value between 50 and 100 and original_unit='%') or
     (metric='pulse' and source='oximeter_display' and unit='bpm' and value between 30 and 250 and original_unit='bpm') or
     (metric='bp' and source='bp_monitor_display' and unit='mmHg' and original_unit='mmHg' and value between 50 and 300 and value_secondary between 30 and 200 and value > value_secondary) or
     (metric='glucose' and source='glucometer_display' and original_unit=unit and (
        (unit='mg/dL' and value between 10 and 1000) or (unit='mmol/L' and value between 0.5 and 55)))
  ))
, false));
create unique index vital_readings_external_id on public.vital_readings(user_id, source, external_id) where external_id is not null;
create or replace view public.vital_daily_reports with (security_invoker=true) as
select user_id, (observed_at at time zone 'Asia/Kolkata')::date as day, metric,method,source,unit,
 count(*)::integer as reading_count,
 case when metric='steps' then (array_agg(value order by observed_at desc,created_at desc,id desc))[1] else min(value) end as minimum,
 case when metric='steps' then (array_agg(value order by observed_at desc,created_at desc,id desc))[1] else max(value) end as maximum,
 (array_agg(value order by observed_at desc,created_at desc,id desc))[1] as latest,
 channel, review_status,
 (array_agg(value_secondary order by observed_at desc,created_at desc,id desc))[1] as latest_secondary,
 max(observed_at) as last_observed_at
from public.vital_readings group by user_id,day,metric,method,source,unit,channel,review_status;
