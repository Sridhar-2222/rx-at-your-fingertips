-- DRAFT ONLY (10 Dec 2026). NOT in supabase/migrations, NOT applied anywhere, NOT run against any database (none available here).
-- Purpose: let a Pujari post the three programme types the revised design needs and the database does not allow yet:
--   monthly, bhajan, yajna (existing: mala, bhiksha, annadanam, seva, pooja). "daily" stays in temple_sevas.
-- Also: give public media a timestamp so the screen can say "today" truthfully.
-- Additive and non-destructive: widens a CHECK, adds one key to a JSON view, adds a wrapper. No data is changed or deleted.
-- Pattern copied from 20261203124234 (rename the current temple_space_do, wrap it, pass every other op straight down).

-- 1. Widen the allowed sub values (old rows stay valid).
alter table public.temple_space_posts drop constraint if exists temple_space_posts_sub_check;
alter table public.temple_space_posts add constraint temple_space_posts_sub_check
  check (sub is null or sub in ('mala', 'bhiksha', 'annadanam', 'seva', 'pooja', 'monthly', 'bhajan', 'yajna'));

-- 2. Wrapper: only post_add with a NEW sub is handled here; everything else goes to the existing function unchanged.
alter function public.temple_space_do(text, text, uuid, jsonb) rename to temple_space_do_v2;
revoke all on function public.temple_space_do_v2(text, text, uuid, jsonb) from public, anon, authenticated;

create or replace function public.temple_space_do(p_token text, p_op text, p_temple uuid default null, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb);
  s text := nullif(a->>'sub', ''); t text; b text; pl text; st timestamptz; pid uuid;
begin
  if p_op = 'post_add' and a->>'kind' = 'special' and s in ('monthly', 'bhajan', 'yajna') then
    if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
    if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;   -- same owner/approved-Pujari rule
    t := btrim(coalesce(a->>'title', '')); b := nullif(btrim(coalesce(a->>'body', '')), ''); pl := nullif(btrim(coalesce(a->>'place', '')), '');
    st := nullif(a->>'starts_at', '')::timestamptz;
    if char_length(t) not between 3 and 80 or char_length(coalesce(b, '')) > 400 or char_length(coalesce(pl, '')) > 80
       or not (public.temple_text_ok(t) and public.temple_text_ok(b) and public.temple_text_ok(pl)) then raise exception 'bad_text'; end if;
    if st is not null and (st < now() - interval '1 day' or st > now() + interval '400 days') then raise exception 'bad_time'; end if;
    if (select count(*) from public.temple_space_posts where by_phone = v and created_at > now() - interval '1 day') >= 20 then raise exception 'too_often'; end if;
    insert into public.temple_space_posts(temple_id, kind, sub, title, body, place, starts_at, by_phone) values (p_temple, 'special', s, t, b, pl, st, v) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;
  return public.temple_space_do_v2(p_token, p_op, p_temple, p_args);
end $$;
grant execute on function public.temple_space_do(text, text, uuid, jsonb) to anon, authenticated;

-- 3. Public view: add 'created_at' to each media item (re-run temple_space_public from 20261203124234 with ONE extra key):
--    ... jsonb_build_object('id', m.id, 'kind', m.kind, 'caption', m.caption, 'youtube_id', m.youtube_id, 'temple', m.temple_id,
--        'temple_name', t.name, 'rights', m.rights, 'created_at', m.created_at) ...
--    (full function body to be copied verbatim from that migration when the owner approves; omitted here to avoid drift.)
--    The screen would then compare created_at with the TEMPLE-LOCAL date (Asia/Kolkata) before calling a photo "today's".

-- ROLLBACK (no data loss): 
--   drop function public.temple_space_do(text, text, uuid, jsonb);
--   alter function public.temple_space_do_v2(text, text, uuid, jsonb) rename to temple_space_do;
--   grant execute on function public.temple_space_do(text, text, uuid, jsonb) to anon, authenticated;
--   -- constraint: only restore the old list after deleting or migrating any rows that use monthly/bhajan/yajna.
