-- Medicine reminders without GitHub (owner, 24 Nov 2026: GitHub Actions stopped for billing; chose the free Supabase
-- timer). Every 15 minutes the database asks the published app to send due reminders, as the GitHub workflow did.
-- The password lives only in Supabase Vault under the name 'push_cron_secret' (the owner types it in the dashboard).
-- Until that secret exists, the job does nothing.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.rxf_push_reminders_tick() returns void
language plpgsql security definer set search_path = public as $$
declare s text;
begin
  select decrypted_secret into s from vault.decrypted_secrets where lower(name) = 'push_cron_secret' order by created_at desc limit 1;
  if s is null or s = '' then return; end if;
  perform net.http_post(
    url := 'https://rx-fingertip.lovable.app/api/push-send',
    headers := jsonb_build_object('Authorization', 'Bearer ' || s, 'content-type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end $$;
revoke all on function public.rxf_push_reminders_tick() from public, anon, authenticated;

select cron.unschedule('rxf-push-reminders') where exists (select 1 from cron.job where jobname = 'rxf-push-reminders');
select cron.schedule('rxf-push-reminders', '*/15 * * * *', 'select public.rxf_push_reminders_tick()');
