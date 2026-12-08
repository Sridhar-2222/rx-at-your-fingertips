-- 🟩 BX Business Executive (owner "build it", 7 Dec 2026): businesses run from the APP, without the WhatsApp bot.
--  * per-business live voice switch + daily call limit (replaces the list of words in the code)
--  * business owners sign in to the app (bz_app_owners) and train their own business (AI Training Centre)
--  * private facts (escalation contact, limits) kept apart from bz_kb, which biz_talk_read shows to the public
--  * four more business kinds for the job card's industries
-- LIVE 7 Dec 2026 on owner "apply" (ledger 20261207112123) after a rolled-back live dry run 12/12.
-- Additive: new columns with safe defaults, two new tables (RLS on, no client grants), new functions; biz_talk_read gains
-- one field ('live'); bz_live_claim also checks the per-business switch and limit. The bot's bz_* functions are unchanged.
-- Rollback:
--   drop function if exists public.bz_my_businesses(), public.bz_owner_save(text,text,text,text), public.bz_owner_remove(text,text),
--     public.bz_owner_live_off(text), public.bz_admin_list(), public.bz_admin_create(text,text,text),
--     public.bz_admin_add_owner(text,text), public.bz_admin_set_live(text,boolean,integer), public.bz_app_owner_of(text);
--   drop table if exists public.bz_private, public.bz_app_owners;
--   -- then re-run 20261206091000 (biz_talk_read) and 20261207062444 (bz_live_claim), and:
--   alter table public.bz_businesses drop column live_voice, drop column live_cap;

alter table public.bz_businesses drop constraint if exists bz_businesses_kind_check;
alter table public.bz_businesses add constraint bz_businesses_kind_check check (kind in
  ('hospital','clinic','pharmacy','hotel','shop','general','diagnostic','education','realestate','automobile'));

alter table public.bz_businesses
  add column if not exists live_voice boolean not null default false,
  add column if not exists live_cap integer not null default 20 check (live_cap between 1 and 2000);

-- The four demo pages that already take live calls keep working.
update public.bz_businesses set live_voice = true where word in ('demo', 'hoteldemo', 'shopdemo', 'rxdemo');

create table if not exists public.bz_app_owners (
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (biz_id, user_id)
);
alter table public.bz_app_owners enable row level security;
revoke all on public.bz_app_owners from anon, authenticated;

create table if not exists public.bz_private (
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9_]{2,40}$'),
  body text not null check (char_length(body) between 1 and 600),
  updated_at timestamptz not null default now(),
  primary key (biz_id, key)
);
alter table public.bz_private enable row level security;
revoke all on public.bz_private from anon, authenticated;

-- Public read for the talk page: unchanged, plus 'live' (does this business take live calls?).
create or replace function public.biz_talk_read(p_word text) returns jsonb
language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'name', b.name, 'kind', b.kind, 'live', b.live_voice,
    'kb', coalesce((select jsonb_agg(jsonb_build_object('topic', k.topic, 'title', k.title, 'body', k.body, 'keywords', k.keywords) order by k.id)
                    from bz_kb k where k.biz_id = b.id and k.active), '[]'::jsonb))
  from bz_businesses b
  where b.word = lower(btrim(p_word)) and b.active and lower(btrim(p_word)) ~ '^[a-z0-9]{3,20}$'
  limit 1;
$$;

-- Live call counter: the business must have live voice ON; limit = the lower of its own limit and the server ceiling.
create or replace function public.bz_live_claim(p_word text, p_cap integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_word text := lower(btrim(coalesce(p_word, '')));
  v_biz uuid; v_on boolean; v_own integer; v integer; d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if p_cap is null or p_cap < 1 or p_cap > 2000 then return jsonb_build_object('ok', false, 'why', 'bad_cap'); end if;
  if v_word !~ '^[a-z0-9]{3,20}$' then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  select id, live_voice, live_cap into v_biz, v_on, v_own from bz_businesses where word = v_word and active;
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  if not v_on then return jsonb_build_object('ok', false, 'why', 'off'); end if;
  insert into bz_live_usage (biz_id, day) values (v_biz, d) on conflict (biz_id, day) do nothing;
  update bz_live_usage set sessions = sessions + 1
    where biz_id = v_biz and day = d and sessions < least(p_cap, v_own) returning sessions into v;
  if v is null then return jsonb_build_object('ok', false, 'why', 'cap'); end if;
  return jsonb_build_object('ok', true, 'used', v);
end $$;
revoke all on function public.bz_live_claim(text, integer) from public, anon, authenticated;
grant execute on function public.bz_live_claim(text, integer) to service_role;

-- Internal: the business id for a word if the caller is one of its app owners (or the platform owner).
create or replace function public.bz_app_owner_of(p_word text) returns uuid
language sql stable security definer set search_path = public as $$
  select b.id from bz_businesses b
  where b.word = lower(btrim(coalesce(p_word, ''))) and auth.uid() is not null
    and (exists (select 1 from bz_app_owners o where o.biz_id = b.id and o.user_id = auth.uid()) or public.is_platform_owner())
  limit 1;
$$;
revoke all on function public.bz_app_owner_of(text) from public, anon, authenticated;

-- Owner: my businesses with their saved facts (public ones and the names of private ones; private text is shown too,
-- to the owner only).
create or replace function public.bz_my_businesses() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'word', b.word, 'name', b.name, 'kind', b.kind, 'live', b.live_voice, 'cap', b.live_cap,
    'facts', coalesce((select jsonb_agg(jsonb_build_object('key', k.title, 'topic', k.topic, 'body', k.body) order by k.id)
                       from bz_kb k where k.biz_id = b.id and k.active), '[]'::jsonb),
    'private', coalesce((select jsonb_agg(jsonb_build_object('key', p.key, 'body', p.body) order by p.key)
                         from bz_private p where p.biz_id = b.id), '[]'::jsonb)
  ) order by b.name), '[]'::jsonb)
  from bz_businesses b
  where auth.uid() is not null and b.active
    and exists (select 1 from bz_app_owners o where o.biz_id = b.id and o.user_id = auth.uid());
$$;

-- Owner: save one answer. p_topic null = private (never shown to customers); else a public fact under that topic.
-- The key is the Training Centre question id; saving the same key again replaces the earlier answer.
create or replace function public.bz_owner_save(p_word text, p_key text, p_topic text, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_biz uuid := public.bz_app_owner_of(p_word);
  v_key text := lower(btrim(coalesce(p_key, '')));
  v_body text := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g'));
  v_id bigint;
begin
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'not_owner'); end if;
  if v_key !~ '^[a-z0-9_]{2,40}$' then return jsonb_build_object('ok', false, 'why', 'bad_key'); end if;
  if char_length(v_body) < 1 or char_length(v_body) > 600 then return jsonb_build_object('ok', false, 'why', 'bad_body'); end if;
  if p_topic is null then
    insert into bz_private (biz_id, key, body) values (v_biz, v_key, v_body)
      on conflict (biz_id, key) do update set body = excluded.body, updated_at = now();
    return jsonb_build_object('ok', true, 'private', true);
  end if;
  if p_topic not in ('hours','location','price','contact','service','policy','faq') then
    return jsonb_build_object('ok', false, 'why', 'bad_topic');
  end if;
  select id into v_id from bz_kb where biz_id = v_biz and title = v_key order by id desc limit 1;
  if v_id is not null then
    update bz_kb set topic = p_topic, body = v_body, active = true where id = v_id;
  else
    if (select count(*) from bz_kb where biz_id = v_biz and active) >= 200 then
      return jsonb_build_object('ok', false, 'why', 'too_many');
    end if;
    insert into bz_kb (biz_id, topic, title, body) values (v_biz, p_topic, v_key, v_body) returning id into v_id;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- Owner: remove one answer (public facts are switched off, private ones deleted).
create or replace function public.bz_owner_remove(p_word text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.bz_app_owner_of(p_word); v_key text := lower(btrim(coalesce(p_key, '')));
begin
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'not_owner'); end if;
  update bz_kb set active = false where biz_id = v_biz and title = v_key;
  delete from bz_private where biz_id = v_biz and key = v_key;
  return jsonb_build_object('ok', true);
end $$;

-- Owner: stop live calls for my business (turning them ON is the platform owner's step, because calls cost money).
create or replace function public.bz_owner_live_off(p_word text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.bz_app_owner_of(p_word);
begin
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'not_owner'); end if;
  update bz_businesses set live_voice = false where id = v_biz;
  return jsonb_build_object('ok', true);
end $$;

-- Platform owner: every business with its owners (emails), switch and limit.
create or replace function public.bz_admin_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.is_platform_owner() then coalesce(jsonb_agg(jsonb_build_object(
    'word', b.word, 'name', b.name, 'kind', b.kind, 'active', b.active, 'live', b.live_voice, 'cap', b.live_cap,
    'facts', (select count(*) from bz_kb k where k.biz_id = b.id and k.active),
    'owners', coalesce((select jsonb_agg(u.email order by u.email) from bz_app_owners o join auth.users u on u.id = o.user_id
                        where o.biz_id = b.id), '[]'::jsonb),
    'today', coalesce((select sessions from bz_live_usage l where l.biz_id = b.id
                       and l.day = (now() at time zone 'Asia/Kolkata')::date), 0)
  ) order by b.created_at desc), '[]'::jsonb) else null end
  from bz_businesses b;
$$;

create or replace function public.bz_admin_create(p_word text, p_name text, p_kind text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_word text := lower(btrim(coalesce(p_word, ''))); v_name text := btrim(coalesce(p_name, ''));
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  if v_word !~ '^[a-z0-9]{3,20}$' then return jsonb_build_object('ok', false, 'why', 'bad_word'); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then return jsonb_build_object('ok', false, 'why', 'bad_name'); end if;
  if p_kind not in ('hospital','clinic','pharmacy','hotel','shop','general','diagnostic','education','realestate','automobile') then
    return jsonb_build_object('ok', false, 'why', 'bad_kind');
  end if;
  if exists (select 1 from bz_businesses where word = v_word) then return jsonb_build_object('ok', false, 'why', 'word_taken'); end if;
  insert into bz_businesses (word, name, kind) values (v_word, v_name, p_kind);
  return jsonb_build_object('ok', true, 'word', v_word);
end $$;

create or replace function public.bz_admin_add_owner(p_word text, p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_biz uuid; v_user uuid;
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  select id into v_biz from bz_businesses where word = lower(btrim(coalesce(p_word, '')));
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  select id into v_user from auth.users where lower(email) = lower(btrim(coalesce(p_email, ''))) limit 1;
  if v_user is null then return jsonb_build_object('ok', false, 'why', 'no_account'); end if;
  insert into bz_app_owners (biz_id, user_id) values (v_biz, v_user) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.bz_admin_set_live(p_word text, p_on boolean, p_cap integer) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  if p_cap is null or p_cap < 1 or p_cap > 2000 then return jsonb_build_object('ok', false, 'why', 'bad_cap'); end if;
  update bz_businesses set live_voice = coalesce(p_on, false), live_cap = p_cap where word = lower(btrim(coalesce(p_word, '')));
  if not found then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.bz_my_businesses() from public, anon;
revoke all on function public.bz_owner_save(text,text,text,text) from public, anon;
revoke all on function public.bz_owner_remove(text,text) from public, anon;
revoke all on function public.bz_owner_live_off(text) from public, anon;
revoke all on function public.bz_admin_list() from public, anon;
revoke all on function public.bz_admin_create(text,text,text) from public, anon;
revoke all on function public.bz_admin_add_owner(text,text) from public, anon;
revoke all on function public.bz_admin_set_live(text,boolean,integer) from public, anon;
grant execute on function public.bz_my_businesses(), public.bz_owner_save(text,text,text,text), public.bz_owner_remove(text,text),
  public.bz_owner_live_off(text), public.bz_admin_list(), public.bz_admin_create(text,text,text),
  public.bz_admin_add_owner(text,text), public.bz_admin_set_live(text,boolean,integer) to authenticated;
