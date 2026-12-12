-- వ్యాపార అవకాశాలు / Business opportunities (owner, 12 Dec 2026: "build business opportunities next").
-- A WhatsApp trade board: a number posts what it OFFERS or NEEDS in one line; others see the latest posts, tap
-- "Interested"; numbers are swapped only after the poster agrees. Posts last 30 days, 3 open per number.
-- Additive. Bot (service role) only: RLS on, no client grants. No medicines, phone numbers or links in a post.

create table if not exists public.bo_posts (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  kind text not null check (kind in ('offer', 'need')),
  body text check (body is null or char_length(body) between 4 and 200),
  village text check (village is null or char_length(village) between 2 and 40),
  poster_name text check (poster_name is null or char_length(poster_name) between 1 and 60),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  draft_until timestamptz not null default now() + interval '15 minutes',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bo_posts_phone on public.bo_posts (phone, status);
create index if not exists bo_posts_open on public.bo_posts (status, created_at desc);
create table if not exists public.bo_interests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.bo_posts(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  name text check (name is null or char_length(name) between 1 and 60),
  shared boolean not null default false,
  created_at timestamptz not null default now(),
  unique (post_id, phone)
);
alter table public.bo_posts enable row level security;
alter table public.bo_interests enable row level security;
revoke all on public.bo_posts, public.bo_interests from public, anon, authenticated;

-- Same refusals as the bot's postProblem().
create or replace function public.bo_text_problem(p text)
returns text language sql immutable set search_path = public as $$
  select case
    when p is null or char_length(btrim(p)) < 4 then 'short'
    when char_length(btrim(p)) > 200 then 'long'
    when p ~ '([0-9][ -]?){7,}' then 'phone'
    when p ~* '(https?:|www\.|\.com\M|wa\.me)' then 'link'
    when p ~* '(medicine|tablet|capsule|syrup|injection|pharma|drug|మందు|మాత్ర|ఔషధ|టాబ్లెట్|ఇంజెక్షన్)' then 'medicine'
    else null end;
$$;

create or replace function public.bo_start_svc(p_phone text, p_kind text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.bo_posts where phone = p_phone and status = 'open' and expires_at > now()) >= 3 then
    return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;
  delete from public.bo_posts where phone = p_phone and status = 'draft';
  insert into public.bo_posts(phone, kind, poster_name) values (p_phone, p_kind, nullif(left(btrim(coalesce(p_name, '')), 60), ''));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.bo_draft_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('kind', kind) from public.bo_posts
    where phone = p_phone and status = 'draft' and draft_until > now() order by created_at desc limit 1), '{}'::jsonb);
$$;

create or replace function public.bo_publish_svc(p_phone text, p_text text, p_village text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_why text := public.bo_text_problem(p_text);
begin
  if v_why is not null then return jsonb_build_object('ok', false, 'reason', v_why); end if;
  select id into v_id from public.bo_posts where phone = p_phone and status = 'draft' and draft_until > now() order by created_at desc limit 1;
  if v_id is null then return jsonb_build_object('ok', false, 'reason', 'no_draft'); end if;
  update public.bo_posts set body = btrim(p_text), status = 'open', expires_at = now() + interval '30 days',
    village = case when char_length(btrim(coalesce(p_village, ''))) between 2 and 40 then btrim(p_village) end
    where id = v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- Latest 9 open posts by others.
create or replace function public.bo_list_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', id, 'kind', kind, 'text', body, 'village', village, 'name', poster_name, 'at', created_at) x
    from public.bo_posts where status = 'open' and expires_at > now() and phone <> p_phone
    order by created_at desc limit 9) q;
$$;

create or replace function public.bo_mine_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'text', body, 'village', village) order by created_at desc), '[]'::jsonb)
  from public.bo_posts where phone = p_phone and status = 'open' and expires_at > now();
$$;

create or replace function public.bo_view_svc(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'id', id, 'kind', kind, 'text', body, 'village', village, 'name', poster_name)
    from public.bo_posts where id = p_id and status = 'open' and expires_at > now()), jsonb_build_object('ok', false));
$$;

-- "✋ Interested": returns the poster's number for the bot to message (never shown to the interested person).
create or replace function public.bo_interest_svc(p_post uuid, p_phone text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.bo_posts; v_id uuid;
begin
  select * into p from public.bo_posts where id = p_post;
  if p.id is null or p.status <> 'open' or p.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if p.phone = p_phone then return jsonb_build_object('ok', false, 'reason', 'own'); end if;
  insert into public.bo_interests(post_id, phone, name) values (p_post, p_phone, nullif(left(btrim(coalesce(p_name, '')), 60), ''))
    on conflict (post_id, phone) do update set name = coalesce(excluded.name, bo_interests.name) returning id into v_id;
  return jsonb_build_object('ok', true, 'interest', v_id, 'owner', p.phone, 'text', p.body);
end $$;

-- The poster taps "📞 Share numbers": only the poster of that post.
create or replace function public.bo_share_svc(p_interest uuid, p_owner text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.bo_interests; p public.bo_posts;
begin
  select * into i from public.bo_interests where id = p_interest;
  if i.id is null then return jsonb_build_object('ok', false); end if;
  select * into p from public.bo_posts where id = i.post_id;
  if p.phone <> p_owner then return jsonb_build_object('ok', false); end if;
  update public.bo_interests set shared = true where id = i.id;
  return jsonb_build_object('ok', true, 'other', i.phone, 'owner', p.phone, 'text', p.body, 'name', i.name);
end $$;

create or replace function public.bo_close_svc(p_post uuid, p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update public.bo_posts set status = 'closed' where id = p_post and phone = p_phone and status = 'open';
  return jsonb_build_object('ok', found);
end $$;

revoke all on function public.bo_text_problem(text), public.bo_start_svc(text, text, text), public.bo_draft_svc(text),
  public.bo_publish_svc(text, text, text), public.bo_list_svc(text), public.bo_mine_svc(text), public.bo_view_svc(uuid),
  public.bo_interest_svc(uuid, text, text), public.bo_share_svc(uuid, text), public.bo_close_svc(uuid, text) from public, anon, authenticated;
grant execute on function public.bo_text_problem(text), public.bo_start_svc(text, text, text), public.bo_draft_svc(text),
  public.bo_publish_svc(text, text, text), public.bo_list_svc(text), public.bo_mine_svc(text), public.bo_view_svc(uuid),
  public.bo_interest_svc(uuid, text, text), public.bo_share_svc(uuid, text), public.bo_close_svc(uuid, text) to service_role;
