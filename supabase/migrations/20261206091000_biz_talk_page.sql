-- Business talk page (owner, 6 Dec 2026: "the bot is only the door, the work happens on the page").
-- A customer opens /talk/<word> from the bot's button. The page reads ONLY what the owner saved for that business
-- (name, kind, active knowledge-base text) and can save a callback request (name, optional address, 10-digit number).
-- No health details are stored: text is length-checked and the page warns the customer. Additive: two functions,
-- no tables changed, nothing existing touched. Rollback:
--   drop function public.biz_talk_read(text); drop function public.biz_talk_callback(text, text, text, text);

create or replace function public.biz_talk_read(p_word text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'name', b.name, 'kind', b.kind,
    'kb', coalesce((select jsonb_agg(jsonb_build_object('topic', k.topic, 'title', k.title, 'body', k.body, 'keywords', k.keywords) order by k.id)
                    from bz_kb k where k.biz_id = b.id and k.active), '[]'::jsonb))
  from bz_businesses b
  where b.word = lower(btrim(p_word)) and b.active and lower(btrim(p_word)) ~ '^[a-z0-9]{3,20}$'
  limit 1;
$$;

create or replace function public.biz_talk_callback(p_word text, p_name text, p_address text, p_phone text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_biz uuid; v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name text := btrim(coalesce(p_name, '')); v_addr text := btrim(coalesce(p_address, ''));
  v_text text; v_key text; v_day date := (now() at time zone 'Asia/Kolkata')::date;
begin
  select id into v_biz from bz_businesses where word = lower(btrim(p_word)) and active;
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  if v_phone like '91%' and length(v_phone) = 12 then v_phone := substr(v_phone, 3); end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then return jsonb_build_object('ok', false, 'why', 'bad_number'); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 60 then return jsonb_build_object('ok', false, 'why', 'bad_name'); end if;
  if char_length(v_addr) > 120 then return jsonb_build_object('ok', false, 'why', 'bad_address'); end if;
  if (select count(*) from bz_leads where biz_id = v_biz and day = v_day) >= 300 then
    return jsonb_build_object('ok', false, 'why', 'busy');
  end if;
  if (select count(*) from bz_leads where biz_id = v_biz and phone = '91' || v_phone and day = v_day) >= 3 then
    return jsonb_build_object('ok', false, 'why', 'too_many');
  end if;
  v_text := left('CALLBACK | ' || v_name || ' | ' || v_addr || ' | call: ' || v_phone || ' | page', 400);
  v_key := encode(sha256(convert_to(lower(v_name || '|' || v_addr || '|' || v_phone), 'utf8')), 'hex');
  insert into bz_leads (biz_id, phone, kind, text, dedupe_key) values (v_biz, '91' || v_phone, 'enquiry', v_text, v_key)
    on conflict (biz_id, dedupe_key, day) do nothing;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.biz_talk_read(text), public.biz_talk_callback(text, text, text, text) from public;
grant execute on function public.biz_talk_read(text), public.biz_talk_callback(text, text, text, text) to anon, authenticated, service_role;
