-- Rollback for supabase/migrations/20261213190000_hj_login_links.sql (one-tap sign-in links).
-- Removes only what that migration added. Existing login (hj_claim_login) is untouched and keeps working.
drop function if exists public.hj_claim_link(text);
drop function if exists public.hj_login_link(text, text, text);
drop table if exists public.hj_login_links;
