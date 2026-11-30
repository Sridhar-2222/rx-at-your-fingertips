-- Learn & Teach inside WhatsApp (owner, 30 Nov 2026: "None of the app's bot is doing anything. You are only expecting
-- bot to be a screen for everyone, a platform to log in and to platform to see through." → the work happens in chat).
-- Bot v42 (classes.ts) lets parents/learners browse classes, ask to join and get the teacher's number on YES, and lets
-- teachers make their card (with the child-safety promise), announce classes and accept requests — all in the chat.
-- These lt_wa_* functions are for the bot only (service role). Each one acts as the number's own account
-- (wa_act_as → auth.uid()) and then calls the same lt_* functions the page uses, so every rule (no phone numbers or
-- fee words in text, known video sites, the promise for children's classes, phones only after YES, daily limits)
-- stays in one place. A phone number is shared only when the person says so in the chat.
-- Additive: one table (chat step per number, server-only) and functions; nothing existing changes.

CREATE TABLE IF NOT EXISTS public.lt_wa_state (
  wa_number text PRIMARY KEY CHECK (wa_number ~ '^[0-9]{6,15}$'),
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lt_wa_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lt_wa_state FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.lt_wa_state_get(p_number text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT state FROM public.lt_wa_state WHERE wa_number = p_number AND updated_at > now() - interval '30 minutes';
$$;
CREATE OR REPLACE FUNCTION public.lt_wa_state_set(p_number text, p_state jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_state IS NULL OR p_state = '{}'::jsonb THEN DELETE FROM public.lt_wa_state WHERE wa_number = p_number; RETURN; END IF;
  IF octet_length(p_state::text) > 4000 THEN RAISE EXCEPTION 'state_too_big'; END IF;
  INSERT INTO public.lt_wa_state(wa_number, state, updated_at) VALUES (p_number, p_state, now())
  ON CONFLICT (wa_number) DO UPDATE SET state = excluded.state, updated_at = now();
END $$;

-- The newest classes (no account needed to look).
CREATE OR REPLACE FUNCTION public.lt_wa_browse(p_kids boolean, p_q text DEFAULT '') RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.lt_browse('', coalesce(p_q, ''), 9, coalesce(p_kids, false));
$$;

-- Everything that is mine (lt_my) for a number that has an account; NULL when it has none yet.
CREATE OR REPLACE FUNCTION public.lt_wa_my(p_number text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RETURN NULL; END IF;
  RETURN public.lt_my();
END $$;

-- Teacher card from the chat. Keeps what the page set (modes, about, photo); the phone is the WhatsApp number only
-- when the teacher says "share".
CREATE OR REPLACE FUNCTION public.lt_wa_save_teacher(p_number text, p_name text, p_kind text, p_subjects text[],
  p_town text, p_kids_ok boolean, p_share_phone boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid; t public.lt_teachers;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RAISE EXCEPTION 'no_account'; END IF;
  SELECT * INTO t FROM public.lt_teachers WHERE user_id = uid;
  RETURN public.lt_save_teacher(p_name, p_kind, p_subjects, p_town, coalesce(t.modes, '{}'), t.about,
    CASE WHEN p_share_phone THEN '+' || p_number ELSE NULL END, t.photo_path, coalesce(p_kids_ok, false));
END $$;

CREATE OR REPLACE FUNCTION public.lt_wa_announce(p_number text, p_kind text, p_title text, p_when text,
  p_for_kids boolean, p_age_from integer, p_age_to integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'no_account'; END IF;
  RETURN public.lt_announce(p_kind, p_title, NULL, NULL, NULL, p_when, NULL, NULL, NULL, NULL, false, 30,
    coalesce(p_for_kids, false), p_age_from, p_age_to);
END $$;

CREATE OR REPLACE FUNCTION public.lt_wa_remove(p_number text, p_post uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'no_account'; END IF;
  PERFORM public.lt_remove_post(p_post);  -- a WhatsApp announcement never has a file
  RETURN true;
END $$;

-- A learner asks to join. Returns the teacher's WhatsApp number (when the teacher has one linked) so the bot can tell
-- them; it never returns the teacher's phone before YES.
CREATE OR REPLACE FUNCTION public.lt_wa_ask(p_number text, p_post uuid, p_name text, p_share_phone boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid; p public.lt_posts; tw text;
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'no_account'; END IF;
  r := public.lt_ask(p_post, p_name, NULL, CASE WHEN p_share_phone THEN '+' || p_number ELSE NULL END, false);
  SELECT * INTO p FROM public.lt_posts WHERE id = p_post;
  SELECT wa_number INTO tw FROM public.wa_links WHERE user_id = p.teacher_id ORDER BY last_used_at DESC NULLS LAST LIMIT 1;
  RETURN jsonb_build_object('id', r, 'title', p.title, 'for_kids', p.for_kids, 'teacher_wa', tw);
END $$;

-- Teacher answers (or a learner answers a teacher's offer). Returns who to tell and, on YES, the numbers each side shared.
CREATE OR REPLACE FUNCTION public.lt_wa_answer(p_number text, p_request uuid, p_accept boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s text; q public.lt_requests; t public.lt_teachers; lw text; about text;
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'no_account'; END IF;
  s := public.lt_answer(p_request, p_accept, NULL);
  SELECT * INTO q FROM public.lt_requests WHERE id = p_request;
  SELECT * INTO t FROM public.lt_teachers WHERE user_id = q.teacher_id;
  SELECT wa_number INTO lw FROM public.wa_links WHERE user_id = q.learner_id ORDER BY last_used_at DESC NULLS LAST LIMIT 1;
  SELECT coalesce(p.title, w.subject) INTO about FROM public.lt_requests r
    LEFT JOIN public.lt_posts p ON p.id = r.post_id LEFT JOIN public.lt_wants w ON w.id = r.want_id WHERE r.id = p_request;
  RETURN jsonb_build_object('status', s, 'about', about, 'learner_name', q.learner_name, 'learner_wa', lw,
    'learner_phone', CASE WHEN s = 'accepted' THEN q.learner_phone END,
    'teacher_name', t.display_name, 'teacher_phone', CASE WHEN s = 'accepted' THEN t.phone END);
END $$;

REVOKE ALL ON FUNCTION public.lt_wa_state_get(text), public.lt_wa_state_set(text, jsonb), public.lt_wa_browse(boolean, text),
  public.lt_wa_my(text), public.lt_wa_save_teacher(text, text, text, text[], text, boolean, boolean),
  public.lt_wa_announce(text, text, text, text, boolean, integer, integer), public.lt_wa_remove(text, uuid),
  public.lt_wa_ask(text, uuid, text, boolean), public.lt_wa_answer(text, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lt_wa_state_get(text), public.lt_wa_state_set(text, jsonb), public.lt_wa_browse(boolean, text),
  public.lt_wa_my(text), public.lt_wa_save_teacher(text, text, text, text[], text, boolean, boolean),
  public.lt_wa_announce(text, text, text, text, boolean, integer, integer), public.lt_wa_remove(text, uuid),
  public.lt_wa_ask(text, uuid, text, boolean), public.lt_wa_answer(text, uuid, boolean) TO service_role;
