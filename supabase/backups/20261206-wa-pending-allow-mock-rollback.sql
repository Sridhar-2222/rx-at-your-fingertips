-- Rollback for wa_pending_allow_mock: MOCK stops working (bot silently shows the Hi menu). Delete 'mock' rows first.
delete from public.wa_pending where action = 'mock';
alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check
  check (action = any (array['order','pick_shop','save_media','item_category','seva','shop','vault_hold','vault_pick','find','hj_resume','hj_jobs','chem']::text[]));
