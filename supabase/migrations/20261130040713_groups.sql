-- Groups (owner, 30 Nov 2026: "Build Groups this way"): chat threads by interest/town for youth, inside Bharose AI
-- Store. One thread holds messages, voice notes, photos, short clips, fun/skill video LINKS and reactions.
-- Phone-first: text stays online (never lost); photos, clips and voice notes pass through the private bucket
-- group-media for 3 days only (each member's phone keeps its own copy), then any member's app removes the file.
-- Low-watch safety: phone numbers and "pay a fee" words are refused, video links only from YouTube/Instagram/
-- Facebook/ShareChat/Moj, 3 reports hide a post at once, group admins (and the platform owner) can hide.
-- Clients only READ tables; every change goes through the SECURITY DEFINER functions below.
-- Additive: new tables, functions, one bucket, three storage policies; nothing existing changes.

CREATE TABLE IF NOT EXISTS public.gr_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 60),
  about text CHECK (about IS NULL OR char_length(about) <= 300),
  topic text NOT NULL DEFAULT 'other' CHECK (topic IN ('jobs', 'skills', 'fun', 'study', 'health', 'town', 'other')),
  town text CHECK (town IS NULL OR char_length(town) <= 40),
  is_open boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gr_members (
  group_id uuid NOT NULL REFERENCES public.gr_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 30),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS gr_members_user_idx ON public.gr_members (user_id);

CREATE TABLE IF NOT EXISTS public.gr_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.gr_groups(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('text', 'link', 'photo', 'clip', 'voice')),
  body text CHECK (body IS NULL OR char_length(body) <= 1000),
  link_url text CHECK (link_url IS NULL OR (char_length(link_url) <= 500 AND link_url ~* '^https://[^[:space:]]+$')),
  media_path text,
  media_type text,
  media_bytes integer CHECK (media_bytes IS NULL OR media_bytes BETWEEN 1 AND 8388608),
  media_until timestamptz,
  reply_to uuid REFERENCES public.gr_posts(id) ON DELETE SET NULL,
  hidden boolean NOT NULL DEFAULT false,
  hidden_reason text CHECK (hidden_reason IS NULL OR hidden_reason IN ('reports', 'admin', 'author')),
  reports integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gr_posts_group_idx ON public.gr_posts (group_id, created_at DESC);
CREATE INDEX IF NOT EXISTS gr_posts_author_idx ON public.gr_posts (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.gr_reactions (
  post_id uuid NOT NULL REFERENCES public.gr_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('👍', '❤️', '😂', '👏', '🔥')),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.gr_reports (
  post_id uuid NOT NULL REFERENCES public.gr_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('abuse', 'vulgar', 'scam', 'spam', 'other')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, reporter_id)
);

-- Who is in / runs a group.
CREATE OR REPLACE FUNCTION public.gr_is_member(p_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.gr_members WHERE group_id = p_group AND user_id = auth.uid());
$$;
CREATE OR REPLACE FUNCTION public.gr_is_admin(p_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (public.is_platform_owner()
    OR EXISTS (SELECT 1 FROM public.gr_members WHERE group_id = p_group AND user_id = auth.uid() AND role = 'admin'));
$$;

-- Text rules shared by names and posts: no phone numbers, no "pay a fee for the job".
CREATE OR REPLACE FUNCTION public.gr_text_problem(p_text text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p_text IS NULL THEN NULL
    WHEN regexp_replace(p_text, '[^0-9]', '', 'g') ~ '[6-9][0-9]{9}' THEN 'no_phone'
    WHEN p_text ~* '(registration|joining|security|processing|training)[[:space:]]*(fee|fees|charge|charges|deposit|amount)' THEN 'no_fee'
    ELSE NULL END;
$$;

-- Video links: only well-known video sites (no unknown links, which is where scams hide).
CREATE OR REPLACE FUNCTION public.gr_link_ok(p_url text) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT p_url ~* '^https://((www|m)\.)?(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.watch|sharechat\.com|mojapp\.in)/[^[:space:]]*$';
$$;

ALTER TABLE public.gr_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gr_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gr_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gr_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gr_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gr_groups, public.gr_members, public.gr_posts, public.gr_reactions, public.gr_reports FROM anon, authenticated;
GRANT SELECT ON public.gr_groups, public.gr_members, public.gr_posts, public.gr_reactions TO authenticated;
CREATE POLICY gr_groups_read ON public.gr_groups FOR SELECT TO authenticated USING (is_open OR public.gr_is_member(id));
CREATE POLICY gr_members_read ON public.gr_members FOR SELECT TO authenticated USING (public.gr_is_member(group_id));
CREATE POLICY gr_posts_read ON public.gr_posts FOR SELECT TO authenticated
  USING (public.gr_is_member(group_id) AND (NOT hidden OR author_id = auth.uid() OR public.gr_is_admin(group_id)));
CREATE POLICY gr_reactions_read ON public.gr_reactions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.gr_posts p WHERE p.id = post_id AND public.gr_is_member(p.group_id)));

-- Start a group (the starter is its admin). At most 3 new groups per person per day.
CREATE OR REPLACE FUNCTION public.gr_create_group(p_name text, p_about text, p_topic text, p_town text, p_display text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 60 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_name || ' ' || coalesce(p_about, '') || ' ' || p_display) IS NOT NULL THEN
    RAISE EXCEPTION '%', public.gr_text_problem(p_name || ' ' || coalesce(p_about, '') || ' ' || p_display); END IF;
  IF (SELECT count(*) FROM public.gr_groups WHERE created_by = auth.uid() AND created_at > now() - interval '1 day') >= 3 THEN
    RAISE EXCEPTION 'too_many_groups'; END IF;
  INSERT INTO public.gr_groups(name, about, topic, town, created_by)
  VALUES (btrim(p_name), nullif(btrim(coalesce(p_about, '')), ''),
          CASE WHEN p_topic IN ('jobs', 'skills', 'fun', 'study', 'health', 'town', 'other') THEN p_topic ELSE 'other' END,
          nullif(btrim(coalesce(p_town, '')), ''), auth.uid())
  RETURNING id INTO g;
  INSERT INTO public.gr_members(group_id, user_id, role, display_name) VALUES (g, auth.uid(), 'admin', btrim(p_display));
  RETURN g;
END $$;

-- Join an open group (or change my name in it). Names are shown instead of phone numbers.
CREATE OR REPLACE FUNCTION public.gr_join(p_group uuid, p_display text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_display) IS NOT NULL THEN RAISE EXCEPTION '%', public.gr_text_problem(p_display); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gr_groups WHERE id = p_group AND (is_open OR public.gr_is_member(id))) THEN
    RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.gr_members(group_id, user_id, display_name) VALUES (p_group, auth.uid(), btrim(p_display))
  ON CONFLICT (group_id, user_id) DO UPDATE SET display_name = excluded.display_name;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.gr_leave(p_group uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH d AS (DELETE FROM public.gr_members WHERE group_id = p_group AND user_id = auth.uid() RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM d);
$$;

-- Post a message, a video link, or a photo / clip / voice note already uploaded to group-media.
CREATE OR REPLACE FUNCTION public.gr_post(p_group uuid, p_kind text, p_body text, p_link text,
  p_media_path text, p_media_type text, p_media_bytes integer, p_reply_to uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i uuid; b text := nullif(btrim(coalesce(p_body, '')), ''); l text := nullif(btrim(coalesce(p_link, '')), '');
  want text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.gr_is_member(p_group) THEN RAISE EXCEPTION 'not_member'; END IF;
  IF p_kind NOT IN ('text', 'link', 'photo', 'clip', 'voice') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF (SELECT count(*) FROM public.gr_posts WHERE author_id = auth.uid() AND created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'too_fast'; END IF;
  IF b IS NOT NULL AND char_length(b) > 1000 THEN RAISE EXCEPTION 'too_long'; END IF;
  IF public.gr_text_problem(b) IS NOT NULL THEN RAISE EXCEPTION '%', public.gr_text_problem(b); END IF;
  IF p_reply_to IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.gr_posts WHERE id = p_reply_to AND group_id = p_group) THEN
    RAISE EXCEPTION 'bad_reply'; END IF;
  IF p_kind = 'text' THEN
    IF b IS NULL THEN RAISE EXCEPTION 'empty'; END IF;
    l := NULL;
  ELSIF p_kind = 'link' THEN
    IF l IS NULL OR NOT public.gr_link_ok(l) THEN RAISE EXCEPTION 'link_not_allowed'; END IF;
  ELSE
    want := CASE p_kind WHEN 'photo' THEN '(jpg|jpeg|png|webp)' WHEN 'clip' THEN '(mp4|webm|mov|3gp)' ELSE '(webm|ogg|m4a|mp3|aac)' END;
    IF p_media_path IS NULL OR p_media_path !~ ('^' || p_group::text || '/' || auth.uid()::text || '/[0-9a-f-]{36}\.' || want || '$') THEN
      RAISE EXCEPTION 'bad_media'; END IF;
    IF p_media_bytes IS NULL OR p_media_bytes NOT BETWEEN 1 AND 8388608 THEN RAISE EXCEPTION 'too_big'; END IF;
    l := NULL;
  END IF;
  INSERT INTO public.gr_posts(group_id, author_id, kind, body, link_url, media_path, media_type, media_bytes, media_until, reply_to)
  VALUES (p_group, auth.uid(), p_kind, b, l,
          CASE WHEN p_kind IN ('photo', 'clip', 'voice') THEN p_media_path END,
          CASE WHEN p_kind IN ('photo', 'clip', 'voice') THEN left(coalesce(p_media_type, ''), 60) END,
          CASE WHEN p_kind IN ('photo', 'clip', 'voice') THEN p_media_bytes END,
          CASE WHEN p_kind IN ('photo', 'clip', 'voice') THEN now() + interval '3 days' END,
          p_reply_to)
  RETURNING id INTO i;
  RETURN i;
END $$;

-- One reaction per person per post; NULL removes it.
CREATE OR REPLACE FUNCTION public.gr_react(p_post uuid, p_emoji text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid;
BEGIN
  SELECT group_id INTO g FROM public.gr_posts WHERE id = p_post;
  IF g IS NULL OR NOT public.gr_is_member(g) THEN RAISE EXCEPTION 'not_member'; END IF;
  IF p_emoji IS NULL THEN DELETE FROM public.gr_reactions WHERE post_id = p_post AND user_id = auth.uid(); RETURN false; END IF;
  IF p_emoji NOT IN ('👍', '❤️', '😂', '👏', '🔥') THEN RAISE EXCEPTION 'bad_emoji'; END IF;
  INSERT INTO public.gr_reactions(post_id, user_id, emoji) VALUES (p_post, auth.uid(), p_emoji)
  ON CONFLICT (post_id, user_id) DO UPDATE SET emoji = excluded.emoji;
  RETURN true;
END $$;

-- Report: counted once per person; 3 reports hide the post at once (no one needs to be watching).
CREATE OR REPLACE FUNCTION public.gr_report(p_post uuid, p_reason text) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid; n integer;
BEGIN
  SELECT group_id INTO g FROM public.gr_posts WHERE id = p_post;
  IF g IS NULL OR NOT public.gr_is_member(g) THEN RAISE EXCEPTION 'not_member'; END IF;
  INSERT INTO public.gr_reports(post_id, reporter_id, reason)
  VALUES (p_post, auth.uid(), CASE WHEN p_reason IN ('abuse', 'vulgar', 'scam', 'spam', 'other') THEN p_reason ELSE 'other' END)
  ON CONFLICT DO NOTHING;
  SELECT count(*) INTO n FROM public.gr_reports WHERE post_id = p_post;
  UPDATE public.gr_posts SET reports = n,
    hidden = CASE WHEN n >= 3 THEN true ELSE hidden END,
    hidden_reason = CASE WHEN n >= 3 AND NOT hidden THEN 'reports' ELSE hidden_reason END
  WHERE id = p_post;
  RETURN n;
END $$;

-- Hide / show (group admin or platform owner), or the author takes their own post down.
CREATE OR REPLACE FUNCTION public.gr_hide(p_post uuid, p_hidden boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.gr_posts;
BEGIN
  SELECT * INTO r FROM public.gr_posts WHERE id = p_post;
  IF r.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  IF public.gr_is_admin(r.group_id) THEN
    UPDATE public.gr_posts SET hidden = p_hidden, hidden_reason = CASE WHEN p_hidden THEN 'admin' END WHERE id = p_post;
  ELSIF r.author_id = auth.uid() AND p_hidden THEN
    UPDATE public.gr_posts SET hidden = true, hidden_reason = 'author' WHERE id = p_post;
  ELSE RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN p_hidden;
END $$;

-- Media older than 3 days: any member's app removes the file, then clears its path here.
CREATE OR REPLACE FUNCTION public.gr_media_gone(p_posts uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  UPDATE public.gr_posts SET media_path = NULL
  WHERE id = ANY (p_posts) AND media_path IS NOT NULL AND media_until < now() AND public.gr_is_member(group_id);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- Storage: <group uuid>/<author uuid>/<uuid>.<ext>, private, 8 MB, readable by members for 3 days only.
CREATE OR REPLACE FUNCTION public.gr_media_group(p_name text) RETURNS uuid
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p_name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|webm|mov|3gp|ogg|m4a|mp3|aac)$'
    THEN split_part(p_name, '/', 1)::uuid END;
$$;
INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('group-media', 'group-media', false, 8388608,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp',
        'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY gr_media_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'group-media' AND split_part(name, '/', 2) = auth.uid()::text
    AND coalesce(public.gr_is_member(public.gr_media_group(name)), false));
CREATE POLICY gr_media_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'group-media' AND created_at > now() - interval '3 days'
    AND coalesce(public.gr_is_member(public.gr_media_group(name)), false));
CREATE POLICY gr_media_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'group-media' AND (split_part(name, '/', 2) = auth.uid()::text
    OR (created_at < now() - interval '3 days' AND coalesce(public.gr_is_member(public.gr_media_group(name)), false))
    OR coalesce(public.gr_is_admin(public.gr_media_group(name)), false)));

REVOKE ALL ON FUNCTION public.gr_is_member(uuid), public.gr_is_admin(uuid), public.gr_create_group(text, text, text, text, text),
  public.gr_join(uuid, text), public.gr_leave(uuid), public.gr_post(uuid, text, text, text, text, text, integer, uuid),
  public.gr_react(uuid, text), public.gr_report(uuid, text), public.gr_hide(uuid, boolean), public.gr_media_gone(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gr_is_member(uuid), public.gr_is_admin(uuid), public.gr_create_group(text, text, text, text, text),
  public.gr_join(uuid, text), public.gr_leave(uuid), public.gr_post(uuid, text, text, text, text, text, integer, uuid),
  public.gr_react(uuid, text), public.gr_report(uuid, text), public.gr_hide(uuid, boolean), public.gr_media_gone(uuid[]) TO authenticated;

-- Starter groups (open to everyone signed in; the platform owner acts as admin).
INSERT INTO public.gr_groups(name, about, topic, town)
SELECT v.name, v.about, v.topic, v.town FROM (VALUES
  ('Karimnagar Jobs', 'Jobs around Karimnagar. Never pay money for a job.', 'jobs', 'Karimnagar'),
  ('Hospital & Health Jobs', 'Nurses, lab, ward, reception and other hospital work.', 'health', NULL),
  ('Drivers & Delivery', 'Auto, car, bike delivery and driving jobs.', 'jobs', NULL),
  ('Skills Showcase', 'Show your work: a short clip or a YouTube/Instagram link.', 'skills', NULL),
  ('Spoken English', 'Practise English together. Voice notes welcome.', 'study', NULL),
  ('Fun Karimnagar', 'Your fun videos and reels. Keep it friendly.', 'fun', 'Karimnagar')
) AS v(name, about, topic, town)
WHERE NOT EXISTS (SELECT 1 FROM public.gr_groups g WHERE g.name = v.name AND g.created_by IS NULL);
