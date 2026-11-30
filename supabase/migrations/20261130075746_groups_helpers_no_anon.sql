-- Groups helpers: close to signed-out visitors (security audit, owner OK 30 Nov 2026).
-- Pure IMMUTABLE checks; signed-in users keep EXECUTE because the group-media storage policies call
-- gr_media_group, and the gr_* SECURITY DEFINER functions call the other two as their owner.
REVOKE ALL ON FUNCTION public.gr_text_problem(text), public.gr_link_ok(text), public.gr_media_group(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gr_text_problem(text), public.gr_link_ok(text), public.gr_media_group(text) TO authenticated, service_role;
