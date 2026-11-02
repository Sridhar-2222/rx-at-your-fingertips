-- Additive patient-only wellness module. No existing policies or records change.
create table public.vital_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 consent_version text not null default 'vital-v1' check (consent_version = 'vital-v1'),
 consented_at timestamptz,
 withdrawn_at timestamptz,
 share_workflow boolean not null default false,
 whatsapp_daily boolean not null default false,
 updated_at timestamptz not null default now(),
 check (not enabled or consented_at is not null),
 check (enabled or (not share_workflow and not whatsapp_daily))
);
alter table public.vital_preferences enable row level security;
revoke all on public.vital_preferences from anon, authenticated;
grant select, insert, update, delete on public.vital_preferences to authenticated;
grant all on public.vital_preferences to service_role;
create policy vital_prefs_own on public.vital_preferences for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.vital_stamp_consent() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 new.updated_at := now();
 if tg_op = 'INSERT' then
   new.consented_at := case when new.enabled then now() else null end;
   new.withdrawn_at := null;
 else
   if new.user_id <> old.user_id then raise exception 'Owner cannot change'; end if;
   new.consented_at := case when new.enabled and not old.enabled then now() else old.consented_at end;
   new.withdrawn_at := case when not new.enabled and old.enabled then now() else old.withdrawn_at end;
 end if;
 if not new.enabled then new.share_workflow := false; new.whatsapp_daily := false; end if;
 return new;
end $$;
revoke all on function public.vital_stamp_consent() from public,anon,authenticated;
create trigger vital_consent_stamp before insert or update on public.vital_preferences for each row execute function public.vital_stamp_consent();

create table public.vital_readings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 metric text not null check (metric in ('steps','pulse','breathing','temperature')),
 value numeric not null,
 method text not null check (method in ('measured','estimated','manual')),
 source text not null,
 unit text not null,
 observed_at timestamptz not null,
 created_at timestamptz not null default now(),
 check (
 (metric='steps' and source in ('health_connect','healthkit') and method='measured' and unit='steps' and value between 0 and 200000 and value=trunc(value)) or
 (metric='pulse' and source='camera' and method='estimated' and unit='bpm' and value between 40 and 200) or
 (metric='breathing' and source='breath_taps' and method='estimated' and unit='breaths/min' and value between 1 and 80) or
 (metric='temperature' and source='thermometer_entry' and method='manual' and unit='C' and value between 30 and 45)
 )
);
create index vital_readings_owner_date on public.vital_readings(user_id,observed_at desc,id);
alter table public.vital_readings enable row level security;
revoke all on public.vital_readings from anon,authenticated;
grant select,insert,delete on public.vital_readings to authenticated;
grant all on public.vital_readings to service_role;
create policy vital_read_own on public.vital_readings for select to authenticated using ((select auth.uid())=user_id);
create policy vital_insert_own on public.vital_readings for insert to authenticated with check (
 (select auth.uid())=user_id and exists(select 1 from public.vital_preferences p where p.user_id=(select auth.uid()) and p.enabled)
);
create policy vital_delete_own on public.vital_readings for delete to authenticated using ((select auth.uid())=user_id);
create function public.vital_validate_reading() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 -- Serializes saves against withdrawal; server timestamps prevent backdated consent.
 perform 1 from public.vital_preferences where user_id=new.user_id and enabled for share;
 if not found then raise exception 'Vital Check consent required'; end if;
 if new.observed_at > now() + interval '1 minute' or new.observed_at < now() - interval '2 days' then raise exception 'Reading time outside import window'; end if;
 new.created_at := now();
 return new;
end $$;
revoke all on function public.vital_validate_reading() from public,anon,authenticated;
create trigger vital_validate before insert on public.vital_readings for each row execute function public.vital_validate_reading();

-- Daily totals remain separate by method/source; repeated step imports are daily
-- cumulative snapshots, so take the latest, never sum overlapping totals.
create view public.vital_daily_reports with (security_invoker=true) as
select user_id, (observed_at at time zone 'Asia/Kolkata')::date as day, metric,method,source,unit,
 count(*)::integer as reading_count,
 case when metric='steps' then (array_agg(value order by observed_at desc,created_at desc,id desc))[1] else min(value) end as minimum,
 case when metric='steps' then (array_agg(value order by observed_at desc,created_at desc,id desc))[1] else max(value) end as maximum,
 (array_agg(value order by observed_at desc,created_at desc,id desc))[1] as latest
from public.vital_readings group by user_id,day,metric,method,source,unit;
revoke all on public.vital_daily_reports from anon,authenticated;
grant select on public.vital_daily_reports to authenticated,service_role;

create table public.vital_deliveries (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 status text not null default 'pending' check(status in ('pending','sending','delivered','failed')),
 claimed_at timestamptz,
 delivered_at timestamptz,
 primary key(user_id,day)
);
alter table public.vital_deliveries enable row level security;
revoke all on public.vital_deliveries from anon,authenticated;
grant select on public.vital_deliveries to authenticated;
grant all on public.vital_deliveries to service_role;
create policy vital_delivery_own on public.vital_deliveries for select to authenticated using ((select auth.uid())=user_id);
-- Service-only atomic lease; cron retries use the same remote idempotency key.
create function public.claim_vital_delivery(p_user uuid,p_day date) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.vital_deliveries(user_id,day,status,claimed_at) values(p_user,p_day,'sending',now())
 on conflict(user_id,day) do update set status='sending',claimed_at=now()
 where public.vital_deliveries.status in ('pending','failed') or (public.vital_deliveries.status='sending' and public.vital_deliveries.claimed_at < now()-interval '10 minutes');
 get diagnostics n=row_count; return n=1;
end $$;
revoke all on function public.claim_vital_delivery(uuid,date) from public,anon,authenticated;
grant execute on function public.claim_vital_delivery(uuid,date) to service_role;
