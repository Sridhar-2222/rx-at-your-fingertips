-- Circle kinds (owner, 5 Dec 2026): people start circles named after their workplace, village, community or activity.
-- Builds on 20261202120000_circles_v2.sql (apply that one first). Additive: only widens the allowed topics and lets
-- gr_create_circle accept them; nothing is dropped, renamed or deleted. Rollback: supabase/backups/20261205-circle-kinds-rollback.sql.
ALTER TABLE public.gr_groups DROP CONSTRAINT IF EXISTS gr_groups_topic_check;
ALTER TABLE public.gr_groups ADD CONSTRAINT gr_groups_topic_check CHECK (topic IN (
  'jobs', 'skills', 'fun', 'study', 'health', 'town', 'other',
  'pharmacy', 'freshers', 'skilled', 'interview', 'alerts',
  'friends', 'college', 'talent', 'music', 'art', 'games', 'live',
  'workplace', 'village', 'community', 'activity'));

CREATE OR REPLACE FUNCTION public.gr_create_circle(p_name text, p_about text, p_topic text, p_town text, p_display text, p_private boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid; code text; topics text[] := ARRAY['jobs','skills','fun','study','health','town','other','pharmacy','freshers','skilled','interview','alerts','friends','college','talent','music','art','games','live','workplace','village','community','activity'];
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 60 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_name || ' ' || coalesce(p_about, '') || ' ' || p_display) IS NOT NULL THEN
    RAISE EXCEPTION '%', public.gr_text_problem(p_name || ' ' || coalesce(p_about, '') || ' ' || p_display); END IF;
  IF (SELECT count(*) FROM public.gr_groups WHERE created_by = auth.uid() AND kind = 'circle' AND created_at > now() - interval '1 day') >= 3 THEN
    RAISE EXCEPTION 'too_many_groups'; END IF;
  IF coalesce(p_private, false) THEN
    LOOP code := public.gr_new_code(); EXIT WHEN NOT EXISTS (SELECT 1 FROM public.gr_groups WHERE invite_code = code); END LOOP;
  END IF;
  INSERT INTO public.gr_groups(name, about, topic, town, is_open, created_by, invite_code)
  VALUES (btrim(p_name), nullif(btrim(coalesce(p_about, '')), ''), CASE WHEN p_topic = ANY (topics) THEN p_topic ELSE 'other' END,
          nullif(btrim(coalesce(p_town, '')), ''), NOT coalesce(p_private, false), auth.uid(), code)
  RETURNING id INTO g;
  INSERT INTO public.gr_members(group_id, user_id, role, display_name) VALUES (g, auth.uid(), 'admin', btrim(p_display));
  RETURN g;
END $$;
REVOKE ALL ON FUNCTION public.gr_create_circle(text, text, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gr_create_circle(text, text, text, text, text, boolean) TO authenticated;
