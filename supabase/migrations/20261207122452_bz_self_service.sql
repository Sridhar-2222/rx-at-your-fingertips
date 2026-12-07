-- 🟩 BX self-service (owner "build self-service", 7 Dec 2026): a business owner registers, trains and switches on their
-- own AI front desk from the app; the platform owner only watches the list and can hold, rename or remove.
-- Safety: at most 2 businesses per account; self-registered businesses start at 10 calls a day; live calls go on only
-- when the core facts and the private escalation contact are saved; a business the platform owner switched off is HELD
-- and its owner cannot switch it back on.
-- Additive: three columns with safe defaults, new functions; bz_my_businesses / bz_admin_list / bz_admin_create /
-- bz_admin_set_live are replaced with the same arguments (the platform owner now sees every business in the Training
-- Centre; admin create makes the link word when it is left empty).
-- Rollback:
--   drop function if exists public.bz_register(text,text,text), public.bz_owner_go_live(text), public.bz_owner_rename(text,text),
--     public.bz_admin_remove(text), public.bz_make_word(text,text);
--   -- then re-run 20261207112123 (bz_my_businesses, bz_admin_list, bz_admin_create, bz_admin_set_live), and:
--   alter table public.bz_businesses drop column created_by, drop column self_registered, drop column held;

alter table public.bz_businesses
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists self_registered boolean not null default false,
  add column if not exists held boolean not null default false;

-- Internal: a free link word from what was typed, else from the name, else 'biz' + digits; always 3-20 [a-z0-9].
create or replace function public.bz_make_word(p_word text, p_name text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  base text := left(regexp_replace(lower(coalesce(nullif(btrim(p_word), ''), p_name, '')), '[^a-z0-9]', '', 'g'), 16);
  w text; i int := 0;
begin
  if char_length(base) < 3 then base := 'biz' || base; end if;
  w := base;
  while exists (select 1 from bz_businesses where word = w) loop
    i := i + 1;
    if i > 50 then return null; end if;
    w := left(base, 16) || (100 + floor(random() * 900))::int::text;
  end loop;
  return w;
end $$;
revoke all on function public.bz_make_word(text, text) from public, anon, authenticated;

-- Owner: register my business (becomes its owner at once). Live calls start OFF, limit 10 a day.
create or replace function public.bz_register(p_name text, p_kind text, p_word text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_name text := btrim(coalesce(p_name, '')); v_word text; v_id uuid;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'sign_in'); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then return jsonb_build_object('ok', false, 'why', 'bad_name'); end if;
  if p_kind not in ('hospital','clinic','pharmacy','hotel','shop','general','diagnostic','education','realestate','automobile') then
    return jsonb_build_object('ok', false, 'why', 'bad_kind');
  end if;
  if not public.is_platform_owner() and (select count(*) from bz_businesses where created_by = v_uid and active) >= 2 then
    return jsonb_build_object('ok', false, 'why', 'limit');
  end if;
  v_word := public.bz_make_word(p_word, v_name);
  if v_word is null then return jsonb_build_object('ok', false, 'why', 'bad_word'); end if;
  insert into bz_businesses (word, name, kind, live_cap, created_by, self_registered)
    values (v_word, v_name, p_kind, 10, v_uid, not public.is_platform_owner()) returning id into v_id;
  insert into bz_app_owners (biz_id, user_id) values (v_id, v_uid) on conflict do nothing;
  return jsonb_build_object('ok', true, 'word', v_word);
end $$;

-- Owner: switch live calls ON once the core facts and the private escalation contact are saved, unless held.
create or replace function public.bz_owner_go_live(p_word text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.bz_app_owner_of(p_word); v_held boolean; v_have int;
begin
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'not_owner'); end if;
  select held into v_held from bz_businesses where id = v_biz;
  if v_held then return jsonb_build_object('ok', false, 'why', 'held'); end if;
  select count(distinct title) into v_have from bz_kb
    where biz_id = v_biz and active and title in ('profile', 'address', 'hours', 'contact', 'services', 'prices');
  if v_have < 6 or not exists (select 1 from bz_private where biz_id = v_biz and key = 'escalation') then
    return jsonb_build_object('ok', false, 'why', 'not_ready');
  end if;
  update bz_businesses set live_voice = true where id = v_biz;
  return jsonb_build_object('ok', true);
end $$;

-- Owner (or platform owner): change the business name customers see.
create or replace function public.bz_owner_rename(p_word text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.bz_app_owner_of(p_word); v_name text := btrim(coalesce(p_name, ''));
begin
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'not_owner'); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then return jsonb_build_object('ok', false, 'why', 'bad_name'); end if;
  update bz_businesses set name = v_name where id = v_biz;
  return jsonb_build_object('ok', true);
end $$;

-- Training Centre list: my businesses; the platform owner sees every active business.
create or replace function public.bz_my_businesses() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'word', b.word, 'name', b.name, 'kind', b.kind, 'live', b.live_voice, 'cap', b.live_cap, 'held', b.held,
    'facts', coalesce((select jsonb_agg(jsonb_build_object('key', k.title, 'topic', k.topic, 'body', k.body) order by k.id)
                       from bz_kb k where k.biz_id = b.id and k.active), '[]'::jsonb),
    'private', coalesce((select jsonb_agg(jsonb_build_object('key', p.key, 'body', p.body) order by p.key)
                         from bz_private p where p.biz_id = b.id), '[]'::jsonb)
  ) order by b.name), '[]'::jsonb)
  from bz_businesses b
  where auth.uid() is not null and b.active
    and (exists (select 1 from bz_app_owners o where o.biz_id = b.id and o.user_id = auth.uid()) or public.is_platform_owner());
$$;

create or replace function public.bz_admin_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.is_platform_owner() then coalesce(jsonb_agg(jsonb_build_object(
    'word', b.word, 'name', b.name, 'kind', b.kind, 'active', b.active, 'live', b.live_voice, 'cap', b.live_cap,
    'held', b.held, 'self', b.self_registered,
    'by', (select u.email from auth.users u where u.id = b.created_by),
    'facts', (select count(*) from bz_kb k where k.biz_id = b.id and k.active),
    'owners', coalesce((select jsonb_agg(u.email order by u.email) from bz_app_owners o join auth.users u on u.id = o.user_id
                        where o.biz_id = b.id), '[]'::jsonb),
    'today', coalesce((select sessions from bz_live_usage l where l.biz_id = b.id
                       and l.day = (now() at time zone 'Asia/Kolkata')::date), 0)
  ) order by b.created_at desc), '[]'::jsonb) else null end
  from bz_businesses b where b.active;
$$;

create or replace function public.bz_admin_create(p_word text, p_name text, p_kind text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_word text; v_name text := btrim(coalesce(p_name, ''));
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then return jsonb_build_object('ok', false, 'why', 'bad_name'); end if;
  if p_kind not in ('hospital','clinic','pharmacy','hotel','shop','general','diagnostic','education','realestate','automobile') then
    return jsonb_build_object('ok', false, 'why', 'bad_kind');
  end if;
  if nullif(btrim(coalesce(p_word, '')), '') is not null then
    v_word := lower(btrim(p_word));
    if v_word !~ '^[a-z0-9]{3,20}$' then return jsonb_build_object('ok', false, 'why', 'bad_word'); end if;
    if exists (select 1 from bz_businesses where word = v_word) then return jsonb_build_object('ok', false, 'why', 'word_taken'); end if;
  else
    v_word := public.bz_make_word(null, v_name);
    if v_word is null then return jsonb_build_object('ok', false, 'why', 'bad_word'); end if;
  end if;
  insert into bz_businesses (word, name, kind, created_by) values (v_word, v_name, p_kind, auth.uid());
  return jsonb_build_object('ok', true, 'word', v_word);
end $$;

-- Platform owner: ON clears the hold; OFF holds the business so its owner cannot switch it back on.
create or replace function public.bz_admin_set_live(p_word text, p_on boolean, p_cap integer) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  if p_cap is null or p_cap < 1 or p_cap > 2000 then return jsonb_build_object('ok', false, 'why', 'bad_cap'); end if;
  update bz_businesses set live_voice = coalesce(p_on, false), held = not coalesce(p_on, false), live_cap = p_cap
    where word = lower(btrim(coalesce(p_word, '')));
  if not found then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Platform owner: take a business off (fake or unwanted). Kept in the table, hidden everywhere, calls off.
create or replace function public.bz_admin_remove(p_word text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then return jsonb_build_object('ok', false, 'why', 'not_allowed'); end if;
  update bz_businesses set active = false, live_voice = false, held = true where word = lower(btrim(coalesce(p_word, '')));
  if not found then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.bz_register(text,text,text) from public, anon;
revoke all on function public.bz_owner_go_live(text) from public, anon;
revoke all on function public.bz_owner_rename(text,text) from public, anon;
revoke all on function public.bz_admin_remove(text) from public, anon;
grant execute on function public.bz_register(text,text,text), public.bz_owner_go_live(text), public.bz_owner_rename(text,text),
  public.bz_admin_remove(text) to authenticated;
