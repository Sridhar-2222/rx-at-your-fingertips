-- Keep the WhatsApp bot warm (owner, 13 Dec 2026: "apply keep-warm ping").
-- A cold bot spends ~3 s loading its code before the first reply. Every 30 seconds the database sends one
-- DELETE request to the bot's address (vault secret fingertip_bot_url, the same one the ride-news job uses).
-- The bot answers DELETE with 405 at once: no database work, no log line, no message to anyone.
-- Free: ~86,400 calls a month, inside the plan's included edge function calls.
-- To stop it: select cron.unschedule('wa-bot-keep-warm');

create or replace function public.wa_bot_keep_warm()
returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare url text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'fingertip_bot_url';
  if url is null then return false; end if;
  perform net.http_delete(url := url, timeout_milliseconds := 5000);
  return true;
end $$;
revoke all on function public.wa_bot_keep_warm() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'wa-bot-keep-warm';
select cron.schedule('wa-bot-keep-warm', '30 seconds', 'select public.wa_bot_keep_warm()');
