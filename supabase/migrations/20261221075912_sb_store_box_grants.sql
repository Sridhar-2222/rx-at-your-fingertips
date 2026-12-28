-- Store Box (sb_) tables: signed-in users get only the commands their RLS policies allow (21 Dec 2026).
-- Found by the repo's security audit (supabase/tests/security-audit.sql, 50_core_grants.sql) when the live sb_
-- migrations were recorded: 20261220101021 revoked anon but left Supabase's default grants for authenticated,
-- which include TRUNCATE (RLS does not stop TRUNCATE), REFERENCES and TRIGGER. No data, table or policy changes;
-- the sb_ functions are SECURITY DEFINER and keep working. LIVE 21 Dec 2026 (ledger 20261221075912), owner "Launch it".
-- Rollback (only if something needed a wider grant): grant select, insert, update, delete on <table> to authenticated;
revoke all on public.sb_person_prefs, public.sb_member_scope, public.sb_agents, public.sb_work_demands,
  public.sb_assignments, public.sb_files, public.sb_demand_files, public.sb_results, public.sb_job_events,
  public.sb_saved_items, public.sb_user_requests, public.sb_help_articles, public.sb_data_releases,
  public.store_box_requests from authenticated;

-- Tables with a FOR ALL policy (own preferences, owner-managed scope and helpers, own saved items)
grant select, insert, update, delete on public.sb_person_prefs, public.sb_member_scope, public.sb_agents,
  public.sb_saved_items to authenticated;
-- Files: read, add and edit the note/name (policies: select, insert, update)
grant select, insert, update on public.sb_files to authenticated;
-- Unanswered-question log: read and add (policies: select, insert)
grant select, insert on public.sb_user_requests to authenticated;
-- Read only; every change goes through the sb_ functions
grant select on public.sb_work_demands, public.sb_assignments, public.sb_demand_files, public.sb_results,
  public.sb_job_events, public.sb_help_articles, public.sb_data_releases, public.store_box_requests to authenticated;
