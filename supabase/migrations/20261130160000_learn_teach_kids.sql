-- Teachers for Kids' Corner (owner, 30 Nov 2026: "I have asked for the teachers for sake of kids app so that they can
-- log in and provide themselves for various kids activities"). Builds on Learn & Teach (20261130094117):
-- * a teacher may say "I teach children" only after agreeing to the child-safety promise (kids_pledge_at);
-- * an announcement can be marked for children with an age range (3–17); only a teacher with the promise may do so;
-- * a request to a children's class is always a parent's request for a child (for_child forced true);
-- * lt_browse gains p_kids (true = children's classes only) and returns for_kids / ages / kids_ok.
-- Additive columns; the three functions are replaced (old signatures dropped, nothing else depends on them yet).

ALTER TABLE public.lt_teachers ADD COLUMN IF NOT EXISTS kids_ok boolean NOT NULL DEFAULT false;
ALTER TABLE public.lt_teachers ADD COLUMN IF NOT EXISTS kids_pledge_at timestamptz;
ALTER TABLE public.lt_posts ADD COLUMN IF NOT EXISTS for_kids boolean NOT NULL DEFAULT false;
ALTER TABLE public.lt_posts ADD COLUMN IF NOT EXISTS age_from smallint CHECK (age_from IS NULL OR age_from BETWEEN 3 AND 17);
ALTER TABLE public.lt_posts ADD COLUMN IF NOT EXISTS age_to smallint CHECK (age_to IS NULL OR age_to BETWEEN 3 AND 17);
ALTER TABLE public.lt_posts DROP CONSTRAINT IF EXISTS lt_posts_ages_ok;
ALTER TABLE public.lt_posts ADD CONSTRAINT lt_posts_ages_ok CHECK (age_from IS NULL OR age_to IS NULL OR age_from <= age_to);
CREATE INDEX IF NOT EXISTS lt_posts_kids_idx ON public.lt_posts (created_at DESC) WHERE for_kids;

DROP FUNCTION IF EXISTS public.lt_browse(text, text, integer);
DROP FUNCTION IF EXISTS public.lt_save_teacher(text, text, text[], text, text[], text, text, text);
DROP FUNCTION IF EXISTS public.lt_announce(text, text, text, text, text, text, text, text, text, integer, boolean, integer);

-- Announcements, newest first. p_kids = true shows only children's classes.
CREATE OR REPLACE FUNCTION public.lt_browse(p_kind text DEFAULT '', p_q text DEFAULT '', p_limit integer DEFAULT 60, p_kids boolean DEFAULT false)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY x->>'created_at' DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object(
      'id', p.id, 'kind', p.kind, 'title', p.title, 'body', p.body, 'subject', p.subject,
      'town', coalesce(p.town, t.town), 'when_text', p.when_text, 'link_url', p.link_url,
      'media_path', p.media_path, 'media_type', p.media_type, 'seats', p.seats, 'is_free', p.is_free,
      'for_kids', p.for_kids, 'age_from', p.age_from, 'age_to', p.age_to,
      'created_at', p.created_at, 'expires_at', p.expires_at,
      'teacher', jsonb_build_object('id', t.user_id, 'name', t.display_name, 'kind', t.kind, 'subjects', t.subjects,
        'modes', t.modes, 'town', t.town, 'about', t.about, 'photo_path', t.photo_path, 'kids_ok', t.kids_ok),
      'mine', p.teacher_id = auth.uid()) AS x
    FROM public.lt_posts p JOIN public.lt_teachers t ON t.user_id = p.teacher_id
    WHERE NOT p.hidden AND p.expires_at > now()
      AND (NOT coalesce(p_kids, false) OR p.for_kids)
      AND (coalesce(p_kind, '') = '' OR t.kind = p_kind)
      AND NOT EXISTS (
        SELECT 1 FROM unnest(regexp_split_to_array(lower(btrim(coalesce(p_q, ''))), '\s+')) w
        WHERE w <> '' AND position(w IN lower(concat_ws(' ', p.title, p.body, p.subject, p.town, t.town, t.display_name,
          array_to_string(t.subjects, ' ')))) = 0)
    ORDER BY p.created_at DESC
    LIMIT least(greatest(coalesce(p_limit, 60), 1), 200)
  ) s;
$$;

-- Make or change my card. p_kids_ok = true means "I teach children" and records the child-safety promise
-- (kept from the first time); false clears both.
CREATE OR REPLACE FUNCTION public.lt_save_teacher(p_name text, p_kind text, p_subjects text[], p_town text,
  p_modes text[], p_about text, p_phone text, p_photo_path text, p_kids_ok boolean DEFAULT false)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE subj text[]; ph text := public.lt_clean(p_phone); photo text := public.lt_clean(p_photo_path);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(coalesce(public.lt_clean(p_name), '')) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'bad_name'; END IF;
  SELECT coalesce(array_agg(s ORDER BY o), '{}') INTO subj FROM (
    SELECT DISTINCT ON (lower(btrim(x))) btrim(x) AS s, o FROM unnest(coalesce(p_subjects, '{}')) WITH ORDINALITY u(x, o)
    WHERE char_length(btrim(x)) BETWEEN 2 AND 30 ORDER BY lower(btrim(x)), o) d;
  IF cardinality(subj) > 8 THEN RAISE EXCEPTION 'too_many_subjects'; END IF;
  PERFORM public.lt_check_text(p_name, array_to_string(subj, ' '), p_town, p_about);
  IF ph IS NOT NULL AND ph !~ '^[0-9+ -]{6,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF photo IS NOT NULL AND public.lt_media_owner(photo) IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'bad_media'; END IF;
  INSERT INTO public.lt_teachers(user_id, display_name, kind, subjects, town, modes, about, phone, photo_path, kids_ok, kids_pledge_at)
  VALUES (auth.uid(), public.lt_clean(p_name), public.lt_kind(p_kind), subj, left(public.lt_clean(p_town), 40),
    coalesce((SELECT array_agg(DISTINCT m) FROM unnest(coalesce(p_modes, '{}')) m WHERE m IN ('my_place', 'your_home', 'online', 'group')), '{}'),
    left(public.lt_clean(p_about), 400), ph, photo, coalesce(p_kids_ok, false), CASE WHEN p_kids_ok THEN now() END)
  ON CONFLICT (user_id) DO UPDATE SET display_name = excluded.display_name, kind = excluded.kind, subjects = excluded.subjects,
    town = excluded.town, modes = excluded.modes, about = excluded.about, phone = excluded.phone,
    photo_path = excluded.photo_path, kids_ok = excluded.kids_ok,
    kids_pledge_at = CASE WHEN excluded.kids_ok THEN coalesce(lt_teachers.kids_pledge_at, now()) END,
    updated_at = now();
  RETURN true;
END $$;

-- Announce. p_for_kids needs the teacher's child-safety promise; ages 3–17 (both optional, from ≤ to).
CREATE OR REPLACE FUNCTION public.lt_announce(p_kind text, p_title text, p_body text, p_subject text, p_town text,
  p_when text, p_link text, p_media_path text, p_media_type text, p_seats integer, p_free boolean, p_days integer,
  p_for_kids boolean DEFAULT false, p_age_from integer DEFAULT NULL, p_age_to integer DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i uuid; l text := public.lt_clean(p_link); m text := public.lt_clean(p_media_path); kids boolean := coalesce(p_for_kids, false);
BEGIN
  IF NOT public.lt_is_teacher() THEN RAISE EXCEPTION 'not_teacher'; END IF;
  IF p_kind NOT IN ('class', 'batch', 'video', 'event', 'free') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF char_length(coalesce(public.lt_clean(p_title), '')) NOT BETWEEN 3 AND 80 THEN RAISE EXCEPTION 'bad_title'; END IF;
  IF char_length(coalesce(p_body, '')) > 600 THEN RAISE EXCEPTION 'too_long'; END IF;
  PERFORM public.lt_check_text(p_title, p_body, p_subject, p_town, p_when);
  IF l IS NOT NULL AND NOT public.gr_link_ok(l) THEN RAISE EXCEPTION 'link_not_allowed'; END IF;
  IF m IS NOT NULL AND public.lt_media_owner(m) IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'bad_media'; END IF;
  IF p_kind = 'video' AND l IS NULL AND m IS NULL THEN RAISE EXCEPTION 'video_needed'; END IF;
  IF p_seats IS NOT NULL AND p_seats NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'bad_seats'; END IF;
  IF kids AND NOT EXISTS (SELECT 1 FROM public.lt_teachers WHERE user_id = auth.uid() AND kids_ok AND kids_pledge_at IS NOT NULL) THEN
    RAISE EXCEPTION 'kids_pledge_needed'; END IF;
  IF (p_age_from IS NOT NULL AND p_age_from NOT BETWEEN 3 AND 17) OR (p_age_to IS NOT NULL AND p_age_to NOT BETWEEN 3 AND 17)
     OR (p_age_from IS NOT NULL AND p_age_to IS NOT NULL AND p_age_from > p_age_to) THEN RAISE EXCEPTION 'bad_ages'; END IF;
  IF (SELECT count(*) FROM public.lt_posts WHERE teacher_id = auth.uid() AND created_at > now() - interval '1 day') >= 5 THEN
    RAISE EXCEPTION 'too_many_today'; END IF;
  IF (SELECT count(*) FROM public.lt_posts WHERE teacher_id = auth.uid() AND expires_at > now() AND NOT hidden) >= 30 THEN
    RAISE EXCEPTION 'too_many_open'; END IF;
  INSERT INTO public.lt_posts(teacher_id, kind, title, body, subject, town, when_text, link_url, media_path, media_type,
    seats, is_free, expires_at, for_kids, age_from, age_to)
  VALUES (auth.uid(), p_kind, public.lt_clean(p_title), public.lt_clean(p_body), left(public.lt_clean(p_subject), 30),
    left(public.lt_clean(p_town), 40), left(public.lt_clean(p_when), 60), l, m,
    CASE WHEN m IS NOT NULL THEN left(coalesce(p_media_type, ''), 60) END, p_seats,
    coalesce(p_free, false) OR p_kind = 'free', now() + make_interval(days => least(greatest(coalesce(p_days, 60), 1), 90)),
    kids, CASE WHEN kids THEN p_age_from END, CASE WHEN kids THEN p_age_to END)
  RETURNING id INTO i;
  RETURN i;
END $$;

-- A request to a children's class is always a parent's request for a child.
CREATE OR REPLACE FUNCTION public.lt_ask(p_post uuid, p_name text, p_note text, p_phone text, p_for_child boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.lt_posts; i uuid; ph text := public.lt_clean(p_phone);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  SELECT * INTO p FROM public.lt_posts WHERE id = p_post AND NOT hidden AND expires_at > now();
  IF p.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  IF p.teacher_id = auth.uid() THEN RAISE EXCEPTION 'own'; END IF;
  IF char_length(coalesce(public.lt_clean(p_name), '')) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'bad_name'; END IF;
  PERFORM public.lt_check_text(p_name, p_note);
  IF ph IS NOT NULL AND ph !~ '^[0-9+ -]{6,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF (SELECT count(*) FROM public.lt_requests WHERE learner_id = auth.uid() AND direction = 'ask' AND created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'too_many_today'; END IF;
  INSERT INTO public.lt_requests(direction, post_id, teacher_id, learner_id, learner_name, for_child, note, learner_phone)
  VALUES ('ask', p.id, p.teacher_id, auth.uid(), public.lt_clean(p_name), coalesce(p_for_child, false) OR p.for_kids,
    left(public.lt_clean(p_note), 300), ph)
  ON CONFLICT DO NOTHING RETURNING id INTO i;
  IF i IS NULL THEN RAISE EXCEPTION 'already'; END IF;
  RETURN i;
END $$;

REVOKE ALL ON FUNCTION public.lt_browse(text, text, integer, boolean),
  public.lt_save_teacher(text, text, text[], text, text[], text, text, text, boolean),
  public.lt_announce(text, text, text, text, text, text, text, text, text, integer, boolean, integer, boolean, integer, integer),
  public.lt_ask(uuid, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lt_browse(text, text, integer, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lt_save_teacher(text, text, text[], text, text[], text, text, text, boolean),
  public.lt_announce(text, text, text, text, text, text, text, text, text, integer, boolean, integer, boolean, integer, integer),
  public.lt_ask(uuid, text, text, text, boolean) TO authenticated;
