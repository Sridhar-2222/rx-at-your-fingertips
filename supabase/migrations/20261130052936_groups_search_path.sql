-- Groups hardening (Supabase security advisor 0011, 30 Nov 2026): pin search_path on the three pure helper functions.
ALTER FUNCTION public.gr_text_problem(text) SET search_path = pg_catalog, public;
ALTER FUNCTION public.gr_link_ok(text) SET search_path = pg_catalog, public;
ALTER FUNCTION public.gr_media_group(text) SET search_path = pg_catalog, public;
