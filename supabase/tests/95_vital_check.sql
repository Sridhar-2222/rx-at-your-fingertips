begin;
-- Run in a rollback transaction after the migration. Synthetic accounts only.
insert into auth.users(id,email) values ('de320002-0000-4000-8000-000000000001','vital-test-1@example.invalid'),('de320002-0000-4000-8000-000000000002','vital-test-2@example.invalid');
set local role authenticated;
set local request.jwt.claims='{"sub":"de320002-0000-4000-8000-000000000001","role":"authenticated"}';
insert into public.vital_preferences(user_id,enabled,consented_at) values ('de320002-0000-4000-8000-000000000001',true,'2000-01-01');
do $$begin
 if not exists(select 1 from public.vital_preferences where consented_at>now()-interval '1 minute') then raise exception 'Consent time spoof';end if;
 begin
 insert into public.vital_readings(user_id,metric,value,method,source,unit,observed_at) values('de320002-0000-4000-8000-000000000002','temperature',37,'manual','thermometer_entry','C',now());
 raise exception 'FAIL cross-owner insert';exception when insufficient_privilege then null; when raise_exception then if sqlerrm <> 'Vital Check consent required' then raise; end if;end;
 begin
 insert into public.vital_readings(user_id,metric,value,method,source,unit,observed_at) values('de320002-0000-4000-8000-000000000001','temperature',37,'measured','camera','C',now());
 raise exception 'FAIL phone temperature accepted';exception when check_violation then null;end;
 begin
 insert into public.vital_readings(user_id,metric,value,method,source,unit,observed_at) values('de320002-0000-4000-8000-000000000001','spo2',99,'measured','camera','%',now());
 raise exception 'FAIL phone oxygen accepted';exception when check_violation then null;end;
end $$;
insert into public.vital_readings(user_id,metric,value,method,source,unit,observed_at) values
 ('de320002-0000-4000-8000-000000000001','steps',100,'measured','health_connect','steps',now()-interval '10 seconds'),
 ('de320002-0000-4000-8000-000000000001','steps',150,'measured','health_connect','steps',now()),
 ('de320002-0000-4000-8000-000000000001','pulse',75,'estimated','camera','bpm',now()),
 ('de320002-0000-4000-8000-000000000001','temperature',37.1,'manual','thermometer_entry','C',now());
do $$begin
 if not exists(select 1 from public.vital_daily_reports where metric='steps' and latest=150 and maximum=150 and minimum=150 and reading_count=2) then raise exception 'FAIL overlapping steps';end if;
 if exists(select 1 from public.vital_daily_reports where day<>(now() at time zone 'Asia/Kolkata')::date) then raise exception 'FAIL IST day';end if;
end $$;
set local request.jwt.claims='{"sub":"de320002-0000-4000-8000-000000000002","role":"authenticated"}';
do $$begin
 if exists(select 1 from public.vital_readings) or exists(select 1 from public.vital_daily_reports) or exists(select 1 from public.vital_preferences) then raise exception 'FAIL owner isolation';end if;
 begin perform public.claim_vital_delivery('de320002-0000-4000-8000-000000000001',current_date);raise exception 'FAIL client claim';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"de320002-0000-4000-8000-000000000001","role":"authenticated"}';
update public.vital_preferences set enabled=false,share_workflow=true,whatsapp_daily=true;
do $$begin
 if exists(select 1 from public.vital_preferences where share_workflow or whatsapp_daily or withdrawn_at is null) then raise exception 'FAIL withdrawal';end if;
 begin
 insert into public.vital_readings(user_id,metric,value,method,source,unit,observed_at) values('de320002-0000-4000-8000-000000000001','temperature',37,'manual','thermometer_entry','C',now());raise exception 'FAIL save after withdrawal';exception when raise_exception then if sqlerrm='FAIL save after withdrawal' then raise;end if;end;
end $$;
delete from public.vital_readings;
delete from public.vital_preferences;
do $$begin if exists(select 1 from public.vital_readings) then raise exception 'FAIL deletion';end if;end $$;
reset role;

rollback;
