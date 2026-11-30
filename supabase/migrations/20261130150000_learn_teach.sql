-- Learn & Teach (owner, 30 Nov 2026: "one page, those who involve. Someone who wants to learn music, someone who wants
-- to upload videos, and the school teachers and various others … both of them would have an interface"; chose
-- "New page + new tables"; teaching side: music & dance, school teachers & tutors, video makers, crafts / sports /
-- elders, and "can add and announce").
-- Two doors on one page (/learn-teach): LEARNERS browse announcements, ask to join, or post what they want to learn;
-- TEACHERS & SHARERS keep one card (their own subjects can be added), announce classes / batches / videos / events,
-- and answer requests. Phone numbers are never public: a phone a person chooses to give is shown only to the other
-- side of an ACCEPTED request. Text never carries phone numbers or "pay a fee" words (gr_text_problem), video links
-- only from known video sites (gr_link_ok). 3 reports hide an announcement. Clients get NO table access: every read
-- and change goes through the lt_* functions below. Uploaded photos / clips sit in the private bucket learn-media
-- (20 MB) and are watched by signed-in people only. Additive: new tables, functions, one bucket, three storage
-- policies; nothing existing changes.

CREATE TABLE IF NOT EXISTS public.lt_teachers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 40),
  kind text NOT NULL CHECK (kind IN ('music', 'dance', 'school', 'video', 'craft', 'sports', 'elders', 'other')),
  subjects text[] NOT NULL DEFAULT '{}' CHECK (cardinality(subjects) <= 8),
  town text CHECK (town IS NULL OR char_length(town) <= 40),
  modes text[] NOT NULL DEFAULT '{}' CHECK (modes <@ ARRAY['my_place', 'your_home', 'online', 'group']::text[]),
  about text CHECK (about IS NULL OR char_length(about) <= 400),
  phone text CHECK (phone IS NULL OR phone ~ '^[0-9+ -]{6,20}$'),
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lt_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.lt_teachers(user_id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('class', 'batch', 'video', 'event', 'free')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 80),
  body text CHECK (body IS NULL OR char_length(body) <= 600),
  subject text CHECK (subject IS NULL OR char_length(subject) <= 30),
  town text CHECK (town IS NULL OR char_length(town) <= 40),
  when_text text CHECK (when_text IS NULL OR char_length(when_text) <= 60),
  link_url text CHECK (link_url IS NULL OR char_length(link_url) <= 500),
  media_path text,
  media_type text,
  seats integer CHECK (seats IS NULL OR seats BETWEEN 1 AND 500),
  is_free boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  reports integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '60 days',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lt_posts_new_idx ON public.lt_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS lt_posts_teacher_idx ON public.lt_posts (teacher_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.lt_wants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 40),
  subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 2 AND 40),
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('music', 'dance', 'school', 'video', 'craft', 'sports', 'elders', 'other')),
  town text CHECK (town IS NULL OR char_length(town) <= 40),
  for_child boolean NOT NULL DEFAULT false,
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  hidden boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 days',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lt_wants_new_idx ON public.lt_wants (created_at DESC);

-- A connection between a learner and a teacher. 'ask' = the learner asked (the teacher answers);
-- 'offer' = a teacher offered on a learner's want (the learner answers).
CREATE TABLE IF NOT EXISTS public.lt_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  direction text NOT NULL CHECK (direction IN ('ask', 'offer')),
  post_id uuid REFERENCES public.lt_posts(id) ON DELETE SET NULL,
  want_id uuid REFERENCES public.lt_wants(id) ON DELETE SET NULL,
  teacher_id uuid NOT NULL REFERENCES public.lt_teachers(user_id) ON DELETE CASCADE,
  learner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  learner_name text NOT NULL CHECK (char_length(btrim(learner_name)) BETWEEN 2 AND 40),
  for_child boolean NOT NULL DEFAULT false,
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  learner_phone text CHECK (learner_phone IS NULL OR learner_phone ~ '^[0-9+ -]{6,20}$'),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  CHECK (teacher_id <> learner_id)
);
CREATE INDEX IF NOT EXISTS lt_requests_teacher_idx ON public.lt_requests (teacher_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lt_requests_learner_idx ON public.lt_requests (learner_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS lt_requests_one_open_post ON public.lt_requests (post_id, learner_id)
  WHERE post_id IS NOT NULL AND status = 'waiting';
CREATE UNIQUE INDEX IF NOT EXISTS lt_requests_one_open_want ON public.lt_requests (want_id, teacher_id)
  WHERE want_id IS NOT NULL AND status = 'waiting';

CREATE TABLE IF NOT EXISTS public.lt_reports (
  post_id uuid NOT NULL REFERENCES public.lt_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('abuse', 'vulgar', 'scam', 'spam', 'other')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, reporter_id)
);

ALTER TABLE public.lt_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_wants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lt_teachers, public.lt_posts, public.lt_wants, public.lt_requests, public.lt_reports FROM anon, authenticated;

-- ---- helpers ----
CREATE OR REPLACE FUNCTION public.lt_kind(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p IN ('music', 'dance', 'school', 'video', 'craft', 'sports', 'elders', 'other') THEN p ELSE 'other' END;
$$;
CREATE OR REPLACE FUNCTION public.lt_clean(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT nullif(btrim(coalesce(p, '')), '');
$$;
-- Raises the shared text problem (no_phone / no_fee) for any of the given texts.
CREATE OR REPLACE FUNCTION public.lt_check_text(VARIADIC p text[]) RETURNS void LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE x text; prob text;
BEGIN
  FOREACH x IN ARRAY p LOOP
    prob := public.gr_text_problem(x);
    IF prob IS NOT NULL THEN RAISE EXCEPTION '%', prob; END IF;
  END LOOP;
END $$;
-- Storage path <user uuid>/<uuid>.<ext> → the owner.
CREATE OR REPLACE FUNCTION public.lt_media_owner(p_name text) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p_name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|webm|mov|3gp)$'
    THEN split_part(p_name, '/', 1)::uuid END;
$$;
CREATE OR REPLACE FUNCTION public.lt_is_teacher() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.lt_teachers WHERE user_id = auth.uid());
$$;

-- ---- reads (public: no phones, no learner names) ----
-- Announcements, newest first. Filter by kind ('' = all) and words (every word must appear somewhere).
CREATE OR REPLACE FUNCTION public.lt_browse(p_kind text DEFAULT '', p_q text DEFAULT '', p_limit integer DEFAULT 60)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY x->>'created_at' DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object(
      'id', p.id, 'kind', p.kind, 'title', p.title, 'body', p.body, 'subject', p.subject,
      'town', coalesce(p.town, t.town), 'when_text', p.when_text, 'link_url', p.link_url,
      'media_path', p.media_path, 'media_type', p.media_type, 'seats', p.seats, 'is_free', p.is_free,
      'created_at', p.created_at, 'expires_at', p.expires_at,
      'teacher', jsonb_build_object('id', t.user_id, 'name', t.display_name, 'kind', t.kind, 'subjects', t.subjects,
        'modes', t.modes, 'town', t.town, 'about', t.about, 'photo_path', t.photo_path),
      'mine', p.teacher_id = auth.uid()) AS x
    FROM public.lt_posts p JOIN public.lt_teachers t ON t.user_id = p.teacher_id
    WHERE NOT p.hidden AND p.expires_at > now()
      AND (coalesce(p_kind, '') = '' OR t.kind = p_kind)
      AND NOT EXISTS (
        SELECT 1 FROM unnest(regexp_split_to_array(lower(btrim(coalesce(p_q, ''))), '\s+')) w
        WHERE w <> '' AND position(w IN lower(concat_ws(' ', p.title, p.body, p.subject, p.town, t.town, t.display_name,
          array_to_string(t.subjects, ' ')))) = 0)
    ORDER BY p.created_at DESC
    LIMIT least(greatest(coalesce(p_limit, 60), 1), 200)
  ) s;
$$;

-- What learners are looking for (teachers use it to offer). Signed-in only; first names only, no phones.
CREATE OR REPLACE FUNCTION public.lt_wants_list(p_kind text DEFAULT '', p_q text DEFAULT '')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN '[]'::jsonb ELSE coalesce((
    SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
      SELECT jsonb_build_object('id', w.id, 'name', w.display_name, 'subject', w.subject, 'kind', w.kind, 'town', w.town,
        'for_child', w.for_child, 'note', w.note, 'created_at', w.created_at, 'mine', w.user_id = auth.uid(),
        'offered', EXISTS (SELECT 1 FROM public.lt_requests r WHERE r.want_id = w.id AND r.teacher_id = auth.uid() AND r.status = 'waiting')) AS x
      FROM public.lt_wants w
      WHERE NOT w.hidden AND w.expires_at > now()
        AND (coalesce(p_kind, '') = '' OR w.kind = p_kind)
        AND NOT EXISTS (SELECT 1 FROM unnest(regexp_split_to_array(lower(btrim(coalesce(p_q, ''))), '\s+')) q
          WHERE q <> '' AND position(q IN lower(concat_ws(' ', w.subject, w.town, w.note))) = 0)
      ORDER BY w.created_at DESC LIMIT 100) s), '[]'::jsonb) END;
$$;

-- Everything that is mine: my teacher card, my announcements, requests to me, my requests, my wants.
-- The other side's phone appears only when that request is accepted.
CREATE OR REPLACE FUNCTION public.lt_my() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
    'teacher', (SELECT to_jsonb(t) - 'created_at' FROM public.lt_teachers t WHERE t.user_id = auth.uid()),
    'posts', coalesce((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'kind', p.kind, 'title', p.title, 'when_text', p.when_text,
        'hidden', p.hidden, 'reports', p.reports, 'expires_at', p.expires_at, 'created_at', p.created_at) ORDER BY p.created_at DESC)
      FROM public.lt_posts p WHERE p.teacher_id = auth.uid()), '[]'::jsonb),
    'to_me', coalesce((SELECT jsonb_agg(jsonb_build_object('id', r.id, 'direction', r.direction, 'status', r.status,
        'learner_name', r.learner_name, 'for_child', r.for_child, 'note', r.note, 'created_at', r.created_at,
        'about', coalesce(p.title, w.subject),
        'phone', CASE WHEN r.status = 'accepted' THEN r.learner_phone END) ORDER BY r.created_at DESC)
      FROM public.lt_requests r LEFT JOIN public.lt_posts p ON p.id = r.post_id LEFT JOIN public.lt_wants w ON w.id = r.want_id
      WHERE r.teacher_id = auth.uid()), '[]'::jsonb),
    'mine', coalesce((SELECT jsonb_agg(jsonb_build_object('id', r.id, 'direction', r.direction, 'status', r.status,
        'teacher_name', t.display_name, 'teacher_kind', t.kind, 'note', r.note, 'created_at', r.created_at,
        'about', coalesce(p.title, w.subject),
        'phone', CASE WHEN r.status = 'accepted' THEN t.phone END) ORDER BY r.created_at DESC)
      FROM public.lt_requests r JOIN public.lt_teachers t ON t.user_id = r.teacher_id
        LEFT JOIN public.lt_posts p ON p.id = r.post_id LEFT JOIN public.lt_wants w ON w.id = r.want_id
      WHERE r.learner_id = auth.uid()), '[]'::jsonb),
    'wants', coalesce((SELECT jsonb_agg(jsonb_build_object('id', w.id, 'subject', w.subject, 'kind', w.kind, 'town', w.town,
        'for_child', w.for_child, 'expires_at', w.expires_at, 'hidden', w.hidden) ORDER BY w.created_at DESC)
      FROM public.lt_wants w WHERE w.user_id = auth.uid() AND w.expires_at > now()), '[]'::jsonb)
  ) END;
$$;

-- ---- teacher side ----
-- Make or change my card. Subjects: my own words, up to 8, duplicates (ignoring case) dropped.
CREATE OR REPLACE FUNCTION public.lt_save_teacher(p_name text, p_kind text, p_subjects text[], p_town text,
  p_modes text[], p_about text, p_phone text, p_photo_path text)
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
  INSERT INTO public.lt_teachers(user_id, display_name, kind, subjects, town, modes, about, phone, photo_path)
  VALUES (auth.uid(), public.lt_clean(p_name), public.lt_kind(p_kind), subj, left(public.lt_clean(p_town), 40),
    coalesce((SELECT array_agg(DISTINCT m) FROM unnest(coalesce(p_modes, '{}')) m WHERE m IN ('my_place', 'your_home', 'online', 'group')), '{}'),
    left(public.lt_clean(p_about), 400), ph, photo)
  ON CONFLICT (user_id) DO UPDATE SET display_name = excluded.display_name, kind = excluded.kind, subjects = excluded.subjects,
    town = excluded.town, modes = excluded.modes, about = excluded.about, phone = excluded.phone,
    photo_path = excluded.photo_path, updated_at = now();
  RETURN true;
END $$;

-- Announce a class, a new batch, a video, an event or a free class. At most 5 a day and 30 showing at once.
CREATE OR REPLACE FUNCTION public.lt_announce(p_kind text, p_title text, p_body text, p_subject text, p_town text,
  p_when text, p_link text, p_media_path text, p_media_type text, p_seats integer, p_free boolean, p_days integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i uuid; l text := public.lt_clean(p_link); m text := public.lt_clean(p_media_path);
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
  IF (SELECT count(*) FROM public.lt_posts WHERE teacher_id = auth.uid() AND created_at > now() - interval '1 day') >= 5 THEN
    RAISE EXCEPTION 'too_many_today'; END IF;
  IF (SELECT count(*) FROM public.lt_posts WHERE teacher_id = auth.uid() AND expires_at > now() AND NOT hidden) >= 30 THEN
    RAISE EXCEPTION 'too_many_open'; END IF;
  INSERT INTO public.lt_posts(teacher_id, kind, title, body, subject, town, when_text, link_url, media_path, media_type,
    seats, is_free, expires_at)
  VALUES (auth.uid(), p_kind, public.lt_clean(p_title), public.lt_clean(p_body), left(public.lt_clean(p_subject), 30),
    left(public.lt_clean(p_town), 40), left(public.lt_clean(p_when), 60), l, m,
    CASE WHEN m IS NOT NULL THEN left(coalesce(p_media_type, ''), 60) END, p_seats,
    coalesce(p_free, false) OR p_kind = 'free', now() + make_interval(days => least(greatest(coalesce(p_days, 60), 1), 90)))
  RETURNING id INTO i;
  RETURN i;
END $$;

-- Take my announcement down (returns its file path so the page can remove the file too).
CREATE OR REPLACE FUNCTION public.lt_remove_post(p_post uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE path text;
BEGIN
  DELETE FROM public.lt_posts WHERE id = p_post AND teacher_id = auth.uid() RETURNING media_path INTO path;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  RETURN path;
END $$;

-- A teacher offers to teach a learner who posted a want.
CREATE OR REPLACE FUNCTION public.lt_offer(p_want uuid, p_note text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w public.lt_wants; i uuid;
BEGIN
  IF NOT public.lt_is_teacher() THEN RAISE EXCEPTION 'not_teacher'; END IF;
  SELECT * INTO w FROM public.lt_wants WHERE id = p_want AND NOT hidden AND expires_at > now();
  IF w.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  IF w.user_id = auth.uid() THEN RAISE EXCEPTION 'own'; END IF;
  PERFORM public.lt_check_text(p_note);
  IF (SELECT count(*) FROM public.lt_requests WHERE teacher_id = auth.uid() AND direction = 'offer' AND created_at > now() - interval '1 day') >= 20 THEN
    RAISE EXCEPTION 'too_many_today'; END IF;
  INSERT INTO public.lt_requests(direction, want_id, teacher_id, learner_id, learner_name, for_child, note)
  VALUES ('offer', w.id, auth.uid(), w.user_id, w.display_name, w.for_child, left(public.lt_clean(p_note), 300))
  ON CONFLICT DO NOTHING RETURNING id INTO i;
  IF i IS NULL THEN RAISE EXCEPTION 'already'; END IF;
  RETURN i;
END $$;

-- ---- learner side ----
-- Ask to join an announcement. The phone is optional and reaches the teacher only after they accept.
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
  VALUES ('ask', p.id, p.teacher_id, auth.uid(), public.lt_clean(p_name), coalesce(p_for_child, false),
    left(public.lt_clean(p_note), 300), ph)
  ON CONFLICT DO NOTHING RETURNING id INTO i;
  IF i IS NULL THEN RAISE EXCEPTION 'already'; END IF;
  RETURN i;
END $$;

-- Post what I (or my child) want to learn. At most 5 showing at once; shown for 30 days.
CREATE OR REPLACE FUNCTION public.lt_want(p_name text, p_subject text, p_kind text, p_town text, p_for_child boolean, p_note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(coalesce(public.lt_clean(p_name), '')) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF char_length(coalesce(public.lt_clean(p_subject), '')) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'bad_subject'; END IF;
  PERFORM public.lt_check_text(p_name, p_subject, p_town, p_note);
  IF (SELECT count(*) FROM public.lt_wants WHERE user_id = auth.uid() AND expires_at > now() AND NOT hidden) >= 5 THEN
    RAISE EXCEPTION 'too_many_open'; END IF;
  INSERT INTO public.lt_wants(user_id, display_name, subject, kind, town, for_child, note)
  VALUES (auth.uid(), public.lt_clean(p_name), public.lt_clean(p_subject), public.lt_kind(p_kind),
    left(public.lt_clean(p_town), 40), coalesce(p_for_child, false), left(public.lt_clean(p_note), 300))
  RETURNING id INTO i;
  RETURN i;
END $$;

CREATE OR REPLACE FUNCTION public.lt_remove_want(p_want uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.lt_wants WHERE id = p_want AND user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  RETURN true;
END $$;

-- ---- both sides ----
-- Answer a waiting request: the teacher answers an 'ask', the learner answers an 'offer'. When a learner accepts an
-- offer they may add their phone (only that teacher sees it).
CREATE OR REPLACE FUNCTION public.lt_answer(p_request uuid, p_accept boolean, p_phone text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.lt_requests; ph text := public.lt_clean(p_phone); s text := CASE WHEN p_accept THEN 'accepted' ELSE 'declined' END;
BEGIN
  SELECT * INTO r FROM public.lt_requests WHERE id = p_request FOR UPDATE;
  IF r.id IS NULL OR r.status <> 'waiting' THEN RAISE EXCEPTION 'not_found'; END IF;
  IF r.direction = 'ask' AND r.teacher_id = auth.uid() THEN
    UPDATE public.lt_requests SET status = s, answered_at = now() WHERE id = r.id;
  ELSIF r.direction = 'offer' AND r.learner_id = auth.uid() THEN
    IF ph IS NOT NULL AND ph !~ '^[0-9+ -]{6,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
    UPDATE public.lt_requests SET status = s, answered_at = now(),
      learner_phone = CASE WHEN p_accept THEN coalesce(ph, learner_phone) ELSE learner_phone END WHERE id = r.id;
  ELSE RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN s;
END $$;

-- Withdraw a request I started (learner's ask, or teacher's offer) while it waits.
CREATE OR REPLACE FUNCTION public.lt_cancel(p_request uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.lt_requests SET status = 'cancelled', answered_at = now()
  WHERE id = p_request AND status = 'waiting'
    AND ((direction = 'ask' AND learner_id = auth.uid()) OR (direction = 'offer' AND teacher_id = auth.uid()));
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  RETURN true;
END $$;

-- Report an announcement: counted once per person; 3 reports hide it at once. The platform owner hides/shows.
CREATE OR REPLACE FUNCTION public.lt_report(p_post uuid, p_reason text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.lt_posts WHERE id = p_post) THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.lt_reports(post_id, reporter_id, reason)
  VALUES (p_post, auth.uid(), CASE WHEN p_reason IN ('abuse', 'vulgar', 'scam', 'spam', 'other') THEN p_reason ELSE 'other' END)
  ON CONFLICT DO NOTHING;
  SELECT count(*) INTO n FROM public.lt_reports WHERE post_id = p_post;
  UPDATE public.lt_posts SET reports = n, hidden = hidden OR n >= 3 WHERE id = p_post;
  RETURN n;
END $$;
CREATE OR REPLACE FUNCTION public.lt_hide(p_post uuid, p_hidden boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_platform_owner() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  UPDATE public.lt_posts SET hidden = p_hidden WHERE id = p_post;
  RETURN p_hidden;
END $$;

-- ---- storage: learn-media, private, 20 MB, <user uuid>/<uuid>.<ext>; teachers upload, signed-in people watch ----
INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('learn-media', 'learn-media', false, 20971520,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY lt_media_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'learn-media' AND public.lt_media_owner(name) = auth.uid());
CREATE POLICY lt_media_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'learn-media' AND public.lt_media_owner(name) IS NOT NULL);
CREATE POLICY lt_media_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'learn-media' AND public.lt_media_owner(name) = auth.uid());

REVOKE ALL ON FUNCTION public.lt_kind(text), public.lt_clean(text), public.lt_check_text(text[]), public.lt_media_owner(text),
  public.lt_is_teacher(), public.lt_browse(text, text, integer), public.lt_wants_list(text, text), public.lt_my(),
  public.lt_save_teacher(text, text, text[], text, text[], text, text, text),
  public.lt_announce(text, text, text, text, text, text, text, text, text, integer, boolean, integer),
  public.lt_remove_post(uuid), public.lt_offer(uuid, text), public.lt_ask(uuid, text, text, text, boolean),
  public.lt_want(text, text, text, text, boolean, text), public.lt_remove_want(uuid), public.lt_answer(uuid, boolean, text),
  public.lt_cancel(uuid), public.lt_report(uuid, text), public.lt_hide(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lt_browse(text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lt_media_owner(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lt_is_teacher(), public.lt_wants_list(text, text), public.lt_my(),
  public.lt_save_teacher(text, text, text[], text, text[], text, text, text),
  public.lt_announce(text, text, text, text, text, text, text, text, text, integer, boolean, integer),
  public.lt_remove_post(uuid), public.lt_offer(uuid, text), public.lt_ask(uuid, text, text, text, boolean),
  public.lt_want(text, text, text, text, boolean, text), public.lt_remove_want(uuid), public.lt_answer(uuid, boolean, text),
  public.lt_cancel(uuid), public.lt_report(uuid, text), public.lt_hide(uuid, boolean) TO authenticated;
