-- Records the production change already applied as migration `wa_pending_allow_mock` (6 Dec 2026):
-- the MOCK interview keeps its state in wa_pending with action 'mock'.
alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check
  check (action = any (array['order','pick_shop','save_media','item_category','seva','shop','vault_hold','vault_pick','find','hj_resume','hj_jobs','chem','mock']::text[]));
