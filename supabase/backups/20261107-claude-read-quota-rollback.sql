-- Rollback for 20261107114707_claude_read_quota (removes the per-shop Claude share; the app then pauses Claude
-- reading as "not set up" because claim_claude_read is missing). Drops only the objects that migration created.
drop function if exists public.set_claude_read_limit(uuid, integer);
drop function if exists public.list_claude_read_shares();
drop function if exists public.my_claude_read_share(uuid);
drop function if exists public.claim_claude_read(uuid);
drop function if exists public.claude_read_limit_of(uuid);
drop function if exists public.claude_read_month();
drop table if exists public.claude_read_usage;
drop table if exists public.claude_read_limits;
