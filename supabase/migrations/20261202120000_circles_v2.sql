-- Circles v2 (owner job card, 2 Dec 2026: "CIRCLES & CHAT EXPERIENCE"). Builds on the live Groups tables (gr_*); nothing is
-- dropped or renamed. Adds, all through SECURITY DEFINER functions (clients still only SELECT):
--   * more circle topics (job circles: pharmacy, freshers, skilled, interview, alerts; youth: friends, college, talent,
--     music, art, games, live) and 13 starter circles;
--   * PRIVATE, invitation-only circles with an invite code any member can share (admin can change it);
--   * FRIEND INVITATIONS: a one-time link that opens a private 2-person chat only when the other person accepts
--     (no search by phone, no stranger messaging);
--   * mute, block (freezes a 1:1 chat, hides that person's posts for me), unread counts, pinned message (announcement).
-- gr_members now shows other people only id, name, role and join date (read times and mute stay private).
-- Rollback: supabase/backups/20261202-circles-v2-rollback.sql.

ALTER TABLE public.gr_groups DROP CONSTRAINT IF EXISTS gr_groups_topic_check;
ALTER TABLE public.gr_groups ADD CONSTRAINT gr_groups_topic_check CHECK (topic IN (
  'jobs', 'skills', 'fun', 'study', 'health', 'town', 'other',
  'pharmacy', 'freshers', 'skilled', 'interview', 'alerts',
  'friends', 'college', 'talent', 'music', 'art', 'games', 'live'));

ALTER TABLE public.gr_groups ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'circle' CHECK (kind IN ('circle', 'dm'));
ALTER TABLE public.gr_groups ADD COLUMN IF NOT EXISTS invite_code text UNIQUE CHECK (invite_code IS NULL OR invite_code ~ '^[A-Z2-9]{8}$');
ALTER TABLE public.gr_groups ADD COLUMN IF NOT EXISTS pinned_post uuid REFERENCES public.gr_posts(id) ON DELETE SET NULL;
ALTER TABLE public.gr_groups ADD COLUMN IF NOT EXISTS frozen_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.gr_members ADD COLUMN IF NOT EXISTS muted boolean NOT NULL DEFAULT false;
ALTER TABLE public.gr_members ADD COLUMN IF NOT EXISTS last_read_at timestamptz NOT NULL DEFAULT now();

-- Other people's read times / mute stay private: members see id, name, role, join date only.
REVOKE SELECT ON public.gr_members FROM authenticated;
GRANT SELECT (group_id, user_id, role, display_name, joined_at) ON public.gr_members TO authenticated;

CREATE TABLE IF NOT EXISTS public.gr_blocks (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, blocked_id),
  CHECK (user_id <> blocked_id)
);
ALTER TABLE public.gr_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gr_blocks FROM anon, authenticated;
GRANT SELECT ON public.gr_blocks TO authenticated;
CREATE POLICY gr_blocks_own ON public.gr_blocks FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.gr_friend_links (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z2-9]{8}$'),
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at timestamptz
);
ALTER TABLE public.gr_friend_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gr_friend_links FROM anon, authenticated;

-- 8 letters/digits without look-alikes (no 0 O 1 I).
CREATE OR REPLACE FUNCTION public.gr_new_code() RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text := ''; i integer;
BEGIN
  FOR i IN 1..8 LOOP c := c || substr(a, 1 + floor(random() * length(a))::integer, 1); END LOOP;
  RETURN c;
END $$;

-- Start a circle; p_private makes it invitation-only (not listed, joined only with the invite code).
CREATE OR REPLACE FUNCTION public.gr_create_circle(p_name text, p_about text, p_topic text, p_town text, p_display text, p_private boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid; code text; topics text[] := ARRAY['jobs','skills','fun','study','health','town','other','pharmacy','freshers','skilled','interview','alerts','friends','college','talent','music','art','games','live'];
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

-- Join a private circle with its invite code.
CREATE OR REPLACE FUNCTION public.gr_join_code(p_code text, p_display text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_display) IS NOT NULL THEN RAISE EXCEPTION '%', public.gr_text_problem(p_display); END IF;
  SELECT id INTO g FROM public.gr_groups WHERE invite_code = upper(btrim(coalesce(p_code, ''))) AND kind = 'circle';
  IF g IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.gr_members(group_id, user_id, display_name) VALUES (g, auth.uid(), btrim(p_display))
  ON CONFLICT (group_id, user_id) DO UPDATE SET display_name = excluded.display_name;
  RETURN g;
END $$;

-- Admin changes the invite code (the old code stops working at once).
CREATE OR REPLACE FUNCTION public.gr_rotate_invite(p_group uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE code text;
BEGIN
  IF NOT public.gr_is_admin(p_group) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gr_groups WHERE id = p_group AND kind = 'circle' AND NOT is_open) THEN RAISE EXCEPTION 'not_private'; END IF;
  LOOP code := public.gr_new_code(); EXIT WHEN NOT EXISTS (SELECT 1 FROM public.gr_groups WHERE invite_code = code); END LOOP;
  UPDATE public.gr_groups SET invite_code = code WHERE id = p_group;
  RETURN code;
END $$;

-- Friend invitation: a one-time link, valid 7 days. The chat exists only after the other person accepts.
CREATE OR REPLACE FUNCTION public.gr_make_friend_link(p_display text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_display) IS NOT NULL THEN RAISE EXCEPTION '%', public.gr_text_problem(p_display); END IF;
  IF (SELECT count(*) FROM public.gr_friend_links WHERE creator_id = auth.uid() AND used_by IS NULL AND created_at > now() - interval '7 days') >= 5 THEN
    RAISE EXCEPTION 'too_many_links'; END IF;
  LOOP v_code := public.gr_new_code(); EXIT WHEN NOT EXISTS (SELECT 1 FROM public.gr_friend_links f WHERE f.code = v_code); END LOOP;
  INSERT INTO public.gr_friend_links(code, creator_id, display_name) VALUES (v_code, auth.uid(), btrim(p_display));
  RETURN v_code;
END $$;

-- What the person opening a friend link sees before accepting: only the inviter's chosen name.
CREATE OR REPLACE FUNCTION public.gr_friend_link_info(p_code text) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT display_name FROM public.gr_friend_links
  WHERE auth.uid() IS NOT NULL AND code = upper(btrim(coalesce(p_code, ''))) AND used_by IS NULL
    AND created_at > now() - interval '7 days' AND creator_id <> auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.gr_accept_friend_link(p_code text, p_display text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.gr_friend_links; g uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF char_length(btrim(coalesce(p_display, ''))) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'bad_display'; END IF;
  IF public.gr_text_problem(p_display) IS NOT NULL THEN RAISE EXCEPTION '%', public.gr_text_problem(p_display); END IF;
  SELECT * INTO l FROM public.gr_friend_links WHERE code = upper(btrim(coalesce(p_code, ''))) FOR UPDATE;
  IF l.code IS NULL OR l.used_by IS NOT NULL OR l.created_at < now() - interval '7 days' THEN RAISE EXCEPTION 'not_found'; END IF;
  IF l.creator_id = auth.uid() THEN RAISE EXCEPTION 'own_link'; END IF;
  IF EXISTS (SELECT 1 FROM public.gr_blocks WHERE (user_id = l.creator_id AND blocked_id = auth.uid()) OR (user_id = auth.uid() AND blocked_id = l.creator_id)) THEN
    RAISE EXCEPTION 'not_found'; END IF;
  -- already friends? reuse that chat
  SELECT g2.id INTO g FROM public.gr_groups g2
  WHERE g2.kind = 'dm' AND EXISTS (SELECT 1 FROM public.gr_members m WHERE m.group_id = g2.id AND m.user_id = l.creator_id)
    AND EXISTS (SELECT 1 FROM public.gr_members m WHERE m.group_id = g2.id AND m.user_id = auth.uid()) LIMIT 1;
  IF g IS NULL THEN
    INSERT INTO public.gr_groups(name, topic, is_open, kind, created_by) VALUES ('Friends chat', 'friends', false, 'dm', l.creator_id) RETURNING id INTO g;
    INSERT INTO public.gr_members(group_id, user_id, role, display_name) VALUES (g, l.creator_id, 'member', l.display_name), (g, auth.uid(), 'member', btrim(p_display));
  END IF;
  UPDATE public.gr_friend_links SET used_by = auth.uid(), used_at = now() WHERE code = l.code;
  RETURN g;
END $$;

-- Block / unblock a person. A blocked person's 1:1 chat is frozen (nobody can post); in circles their posts are hidden for me.
CREATE OR REPLACE FUNCTION public.gr_block_user(p_user uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  IF p_user IS NULL OR p_user = auth.uid() THEN RAISE EXCEPTION 'bad_user'; END IF;
  INSERT INTO public.gr_blocks(user_id, blocked_id) VALUES (auth.uid(), p_user) ON CONFLICT DO NOTHING;
  UPDATE public.gr_groups g SET frozen_by = auth.uid()
  WHERE g.kind = 'dm' AND g.frozen_by IS NULL
    AND EXISTS (SELECT 1 FROM public.gr_members m WHERE m.group_id = g.id AND m.user_id = p_user)
    AND EXISTS (SELECT 1 FROM public.gr_members m WHERE m.group_id = g.id AND m.user_id = auth.uid());
  RETURN true;
END $$;
CREATE OR REPLACE FUNCTION public.gr_unblock_user(p_user uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'sign_in'; END IF;
  DELETE FROM public.gr_blocks WHERE user_id = auth.uid() AND blocked_id = p_user;
  UPDATE public.gr_groups g SET frozen_by = NULL
  WHERE g.kind = 'dm' AND g.frozen_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.gr_members m WHERE m.group_id = g.id AND m.user_id = p_user);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.gr_set_muted(p_group uuid, p_muted boolean) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH u AS (UPDATE public.gr_members SET muted = coalesce(p_muted, false) WHERE group_id = p_group AND user_id = auth.uid() RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM u);
$$;
CREATE OR REPLACE FUNCTION public.gr_mark_read(p_group uuid) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH u AS (UPDATE public.gr_members SET last_read_at = now() WHERE group_id = p_group AND user_id = auth.uid() RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM u);
$$;

-- My circles and chats with how many new messages (other people's, not hidden) and whether I muted them.
CREATE OR REPLACE FUNCTION public.gr_unread() RETURNS TABLE (group_id uuid, n integer, muted boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.group_id,
         (SELECT count(*)::integer FROM public.gr_posts p
          WHERE p.group_id = m.group_id AND p.created_at > m.last_read_at AND p.author_id <> m.user_id AND NOT p.hidden
            AND NOT EXISTS (SELECT 1 FROM public.gr_blocks b WHERE b.user_id = m.user_id AND b.blocked_id = p.author_id)),
         m.muted
  FROM public.gr_members m WHERE m.user_id = auth.uid();
$$;

-- Pin one message (announcement). Circle: admins. Friends chat: either person. NULL removes the pin.
CREATE OR REPLACE FUNCTION public.gr_pin(p_group uuid, p_post uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text;
BEGIN
  SELECT kind INTO k FROM public.gr_groups WHERE id = p_group;
  IF k IS NULL OR NOT public.gr_is_member(p_group) THEN RAISE EXCEPTION 'not_member'; END IF;
  IF k = 'circle' AND NOT public.gr_is_admin(p_group) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_post IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.gr_posts WHERE id = p_post AND group_id = p_group AND NOT hidden) THEN
    RAISE EXCEPTION 'bad_post'; END IF;
  UPDATE public.gr_groups SET pinned_post = p_post WHERE id = p_group;
  RETURN true;
END $$;

-- gr_post: same rules as before, plus: a frozen (blocked) chat takes no new messages.
CREATE OR REPLACE FUNCTION public.gr_post(p_group uuid, p_kind text, p_body text, p_link text,
  p_media_path text, p_media_type text, p_media_bytes integer, p_reply_to uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i uuid; b text := nullif(btrim(coalesce(p_body, '')), ''); l text := nullif(btrim(coalesce(p_link, '')), '');
  want text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.gr_is_member(p_group) THEN RAISE EXCEPTION 'not_member'; END IF;
  IF EXISTS (SELECT 1 FROM public.gr_groups WHERE id = p_group AND frozen_by IS NOT NULL) THEN RAISE EXCEPTION 'frozen'; END IF;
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

REVOKE ALL ON FUNCTION public.gr_new_code(), public.gr_create_circle(text, text, text, text, text, boolean), public.gr_join_code(text, text),
  public.gr_rotate_invite(uuid), public.gr_make_friend_link(text), public.gr_friend_link_info(text), public.gr_accept_friend_link(text, text),
  public.gr_block_user(uuid), public.gr_unblock_user(uuid), public.gr_set_muted(uuid, boolean), public.gr_mark_read(uuid),
  public.gr_unread(), public.gr_pin(uuid, uuid), public.gr_post(uuid, text, text, text, text, text, integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gr_create_circle(text, text, text, text, text, boolean), public.gr_join_code(text, text),
  public.gr_rotate_invite(uuid), public.gr_make_friend_link(text), public.gr_friend_link_info(text), public.gr_accept_friend_link(text, text),
  public.gr_block_user(uuid), public.gr_unblock_user(uuid), public.gr_set_muted(uuid, boolean), public.gr_mark_read(uuid),
  public.gr_unread(), public.gr_pin(uuid, uuid), public.gr_post(uuid, text, text, text, text, text, integer, uuid) TO authenticated;

-- Starter circles (open; the platform owner acts as admin). Job circles first, then youth circles.
INSERT INTO public.gr_groups(name, about, topic, town)
SELECT v.name, v.about, v.topic, v.town FROM (VALUES
  ('Pharmacy Jobs', 'Pharmacist, assistant and counter jobs. Never pay money for a job.', 'pharmacy', NULL),
  ('Students & Freshers', 'First job, internships, campus questions.', 'freshers', NULL),
  ('Skilled Workers', 'Electrician, plumber, tailor, mechanic, cook and more.', 'skilled', NULL),
  ('Interview Preparation', 'Practise answers, share tips, ask for a mock interview.', 'interview', NULL),
  ('Job Alerts & Referrals', 'Share a job you know about. Names only, no phone numbers.', 'alerts', NULL),
  ('Friends Circle', 'Hang out, chat and share fun with friends.', 'friends', NULL),
  ('College Circle', 'Classes, notes, events and college life.', 'college', NULL),
  ('Talent Circle', 'Singing, dance, mimicry, sports: show what you can do.', 'talent', NULL),
  ('Music & Entertainment', 'Songs, films and shows you love.', 'music', NULL),
  ('Creativity & Painting', 'Drawing, painting, crafts and photos.', 'art', NULL),
  ('Games & Challenges', 'Quizzes, puzzles and friendly challenges. No betting, no money.', 'games', NULL),
  ('Local Interests', 'What is happening near you.', 'town', 'Karimnagar'),
  ('Live Performances', 'Shows, stage programmes and events near you.', 'live', NULL)
) AS v(name, about, topic, town)
WHERE NOT EXISTS (SELECT 1 FROM public.gr_groups g WHERE g.name = v.name AND g.created_by IS NULL);
