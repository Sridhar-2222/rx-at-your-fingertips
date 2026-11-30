-- v44 — Circles live inside the Bharose AI Store and have no jobs (owner, 30 Nov 2026: "jobs is a page, circles is a vault").
-- Jobs stay on the bot's main menu (9). Circle names lose the word "jobs"; the v41 evening jobs message stops.
update public.ic_circles set name_en = 'Nurses & Health', name_te = 'నర్సులు & ఆరోగ్యం' where code = 'nurses';
update public.ic_circles set name_en = 'Office & Computer', name_te = 'ఆఫీస్ & కంప్యూటర్' where code = 'office';
update public.ic_circles set name_en = 'Shop & Sales', name_te = 'షాప్ & సేల్స్' where code = 'shop';
do $$ begin
  if exists (select 1 from cron.job where jobname = 'rxf-ic-daily-jobs') then perform cron.unschedule('rxf-ic-daily-jobs'); end if;
end $$;
