-- Security audit fix (owner request 5 Nov 2026). Grants only; no data, columns, policies or functions change.
-- special_watch_items / special_watch_purchases / special_watch_open were created on the live project with
-- Supabase's default table grants: full rights for anon on the view, and TRUNCATE/REFERENCES/TRIGGER for
-- authenticated everywhere. The app reads and writes these only as signed-in shop members through RLS
-- (swi_member / swp_member) and only reads the view. Tighten to exactly that.
-- Guarded with to_regclass so the local test database (which has no special_watch objects) applies it as a no-op.
DO $$
BEGIN
  IF to_regclass('public.special_watch_items') IS NOT NULL THEN
    REVOKE ALL ON public.special_watch_items FROM PUBLIC, anon;
    REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.special_watch_items FROM authenticated;
  END IF;
  IF to_regclass('public.special_watch_purchases') IS NOT NULL THEN
    REVOKE ALL ON public.special_watch_purchases FROM PUBLIC, anon;
    REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.special_watch_purchases FROM authenticated;
  END IF;
  IF to_regclass('public.special_watch_open') IS NOT NULL THEN
    -- security_invoker view: base-table RLS applies; it is read-only for signed-in members.
    REVOKE ALL ON public.special_watch_open FROM PUBLIC, anon;
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.special_watch_open FROM authenticated;
  END IF;
END $$;
