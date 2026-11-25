-- Backup can read the Vault (owner, 25 Nov 2026: "fix vault backup"). scripts/backup/backup.py uses a Supabase secret
-- key (service_role) and could not read 23 customer_vault tables (no grant), so they were missing from backups.
-- READ ONLY: service_role gets SELECT on every customer_vault table, now and for tables created later by postgres.
-- No INSERT/UPDATE/DELETE; anon and authenticated are unchanged; RLS for app users is unchanged.
GRANT SELECT ON ALL TABLES IN SCHEMA customer_vault TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA customer_vault GRANT SELECT ON TABLES TO service_role;
