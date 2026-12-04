-- Match skeleton (owner, 27 Nov 2026: "Start building 1"): one generic two-sided page that an operator runs.
-- Side A posts needs (employers), side B keeps a profile and applies (workers). The same skeleton serves Health Jobs,
-- daily labour, driver jobs and skilled workers; a page's labels, categories and rules are data, not code.
-- Privacy: a worker's phone reaches an employer only after the worker applies; an employer's phone reaches a worker
-- only after the worker is shortlisted or hired. Operators see their own page's members. Nothing medicine-related is
-- traded here (jobs and services only). Fees: the operator marks a member paid (UPI outside the app); no card data.
-- Tables have RLS on and no client grants; every read and write goes through the functions below.

create table if not exists public.mx_pages (
  id          uuid primary key default gen_random_uuid(),
  word        text not null unique check (word ~ '^[A-Z0-9]{3,12}$' and word !~ '^[0-9]+$'),
  name        text not null check (char_length(name) between 2 and 60),
  name_te     text check (name_te is null or char_length(name_te) between 2 and 60),
  frame       text not null default 'jobs' check (frame in ('jobs', 'skills', 'labour', 'service', 'rent', 'sell')),
  a_label     text not null default 'Employers' check (char_length(a_label) between 2 and 30),
  a_label_te  text check (a_label_te is null or char_length(a_label_te) between 2 and 30),
  b_label     text not null default 'Workers' check (char_length(b_label) between 2 and 30),
  b_label_te  text check (b_label_te is null or char_length(b_label_te) between 2 and 30),
  categories  text[] not null default '{}' check (cardinality(categories) <= 30),
  area        text check (area is null or char_length(area) <= 60),
  approve_a   boolean not null default true,
  approve_b   boolean not null default false,
  fee_side    text check (fee_side is null or fee_side in ('a', 'b')),
  fee_note    text check (fee_note is null or char_length(fee_note) <= 200),
  upi_id      text check (upi_id is null or upi_id ~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z]{2,32}$'),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.mx_staff (
  page_id  uuid not null references public.mx_pages(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  role     text not null default 'operator' check (role in ('operator', 'helper')),
  added_at timestamptz not null default now(),
  primary key (page_id, user_id)
);

create table if not exists public.mx_members (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references public.mx_pages(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  side        text not null check (side in ('a', 'b')),
  name        text not null check (char_length(name) between 2 and 60),
  about       text check (about is null or char_length(about) <= 500),
  category    text check (category is null or char_length(category) <= 40),
  area        text check (area is null or char_length(area) <= 60),
  phone       text not null check (phone ~ '^[0-9+ -]{6,20}$'),
  status      text not null default 'approved' check (status in ('waiting', 'approved', 'blocked')),
  free_until  timestamptz,
  paid_until  date,
  created_at  timestamptz not null default now(),
  unique (page_id, user_id)
);
create index if not exists mx_members_page_idx on public.mx_members(page_id, side, status);

create table if not exists public.mx_posts (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references public.mx_pages(id) on delete cascade,
  member_id   uuid not null references public.mx_members(id) on delete cascade,
  title       text not null check (char_length(title) between 3 and 120),
  details     text check (details is null or char_length(details) <= 1000),
  category    text check (category is null or char_length(category) <= 40),
  area        text check (area is null or char_length(area) <= 60),
  pay         text check (pay is null or char_length(pay) <= 60),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now(),
  closes_at   timestamptz not null default now() + interval '30 days'
);
create index if not exists mx_posts_page_idx on public.mx_posts(page_id, status, created_at desc);

create table if not exists public.mx_applications (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.mx_posts(id) on delete cascade,
  member_id   uuid not null references public.mx_members(id) on delete cascade,
  note        text check (note is null or char_length(note) <= 300),
  status      text not null default 'applied' check (status in ('applied', 'shortlisted', 'rejected', 'hired', 'withdrawn')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (post_id, member_id)
);

alter table public.mx_pages enable row level security;
alter table public.mx_staff enable row level security;
alter table public.mx_members enable row level security;
alter table public.mx_posts enable row level security;
alter table public.mx_applications enable row level security;
revoke all on public.mx_pages, public.mx_staff, public.mx_members, public.mx_posts, public.mx_applications from public, anon, authenticated;

-- ---- helpers ----------------------------------------------------------------------------------------------------
create or replace function public.mx_is_staff(p_page uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.is_platform_owner(), false)
      or exists (select 1 from mx_staff where page_id = p_page and user_id = auth.uid())
$$;

create or replace function public.mx_me(p_page uuid) returns public.mx_members
language sql stable security definer set search_path = public as $$
  select * from mx_members where page_id = p_page and user_id = auth.uid()
$$;

create or replace function public.mx_words_match(p_hay text, p_q text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(bool_and(lower(coalesce(p_hay, '')) like '%' || w || '%'), true)
  from unnest(regexp_split_to_array(lower(btrim(coalesce(p_q, ''))), '\s+')) w
  where w <> '' and w not in ('job', 'jobs', 'need', 'want', 'kavali', 'కావాలి', 'ఉందా', 'for', 'the', 'a', 'in')
$$;

-- ---- platform owner: create a page and hand it to an operator ----------------------------------------------------
create or replace function public.mx_create_page(p_word text, p_name text, p_frame text, p_a_label text, p_b_label text,
  p_categories text[], p_area text)
returns uuid language plpgsql security definer set search_path = public as $$
declare w text := upper(btrim(coalesce(p_word, ''))); new_id uuid;
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  if w !~ '^[A-Z0-9]{3,12}$' or w ~ '^[0-9]+$' then raise exception 'bad_word'; end if;
  if public.bs_reserved_word(w) or exists (select 1 from bs_shops where word = w) then raise exception 'word_taken'; end if;
  insert into mx_pages (word, name, frame, a_label, b_label, categories, area)
    values (w, btrim(p_name), coalesce(p_frame, 'jobs'), coalesce(nullif(btrim(p_a_label), ''), 'Employers'),
            coalesce(nullif(btrim(p_b_label), ''), 'Workers'), coalesce(p_categories, '{}'), nullif(btrim(coalesce(p_area, '')), ''))
    returning mx_pages.id into new_id;
  return new_id;
exception when unique_violation then raise exception 'word_taken';
end $$;

-- Operator or helper by sign-in email (they must have signed in once). Platform owner, or an operator adding a helper.
create or replace function public.mx_add_staff(p_page uuid, p_email text, p_role text)
returns text language plpgsql security definer set search_path = public as $$
declare u uuid; r text := coalesce(p_role, 'helper');
begin
  if r not in ('operator', 'helper') then raise exception 'bad_role'; end if;
  if not (coalesce(public.is_platform_owner(), false)
          or (r = 'helper' and exists (select 1 from mx_staff where page_id = p_page and user_id = auth.uid() and role = 'operator')))
    then raise exception 'not_allowed'; end if;
  select id into u from auth.users where lower(email) = lower(btrim(coalesce(p_email, ''))) limit 1;
  if u is null then raise exception 'no_such_user'; end if;
  insert into mx_staff (page_id, user_id, role) values (p_page, u, r)
    on conflict (page_id, user_id) do update set role = excluded.role;
  return r;
end $$;

-- ---- operator settings ------------------------------------------------------------------------------------------
create or replace function public.mx_page_settings(p_page uuid, p_settings jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare s jsonb := coalesce(p_settings, '{}'::jsonb);
begin
  if not public.mx_is_staff(p_page) then raise exception 'not_allowed'; end if;
  update mx_pages set
    name       = coalesce(nullif(btrim(s->>'name'), ''), name),
    name_te    = case when s ? 'name_te' then nullif(btrim(s->>'name_te'), '') else name_te end,
    a_label    = coalesce(nullif(btrim(s->>'a_label'), ''), a_label),
    a_label_te = case when s ? 'a_label_te' then nullif(btrim(s->>'a_label_te'), '') else a_label_te end,
    b_label    = coalesce(nullif(btrim(s->>'b_label'), ''), b_label),
    b_label_te = case when s ? 'b_label_te' then nullif(btrim(s->>'b_label_te'), '') else b_label_te end,
    categories = case when s ? 'categories' then array(select btrim(x) from jsonb_array_elements_text(s->'categories') x where btrim(x) <> '') else categories end,
    area       = case when s ? 'area' then nullif(btrim(s->>'area'), '') else area end,
    approve_a  = coalesce((s->>'approve_a')::boolean, approve_a),
    approve_b  = coalesce((s->>'approve_b')::boolean, approve_b),
    fee_side   = case when s ? 'fee_side' then nullif(s->>'fee_side', '') else fee_side end,
    fee_note   = case when s ? 'fee_note' then nullif(btrim(s->>'fee_note'), '') else fee_note end,
    upi_id     = case when s ? 'upi_id' then nullif(btrim(s->>'upi_id'), '') else upi_id end,
    active     = coalesce((s->>'active')::boolean, active)
  where id = p_page;
end $$;

-- ---- public page card (visitors too) -----------------------------------------------------------------------------
create or replace function public.mx_page(p_word text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'word', p.word, 'name', p.name, 'name_te', p.name_te, 'frame', p.frame,
    'a_label', p.a_label, 'a_label_te', p.a_label_te, 'b_label', p.b_label, 'b_label_te', p.b_label_te,
    'categories', p.categories, 'area', p.area, 'fee_side', p.fee_side, 'fee_note', p.fee_note, 'upi_id', p.upi_id,
    'approve_a', p.approve_a, 'approve_b', p.approve_b,
    'open_posts', (select count(*) from mx_posts x where x.page_id = p.id and x.status = 'open' and x.closes_at > now()),
    'members_b', (select count(*) from mx_members m where m.page_id = p.id and m.side = 'b' and m.status = 'approved'))
  from mx_pages p where p.word = upper(btrim(coalesce(p_word, ''))) and p.active
$$;

-- ---- members ----------------------------------------------------------------------------------------------------
create or replace function public.mx_join(p_word text, p_side text, p_name text, p_about text, p_category text, p_area text, p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare pg mx_pages; m mx_members; st text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into pg from mx_pages where word = upper(btrim(coalesce(p_word, ''))) and active;
  if pg.id is null then raise exception 'no_page'; end if;
  if p_side not in ('a', 'b') then raise exception 'bad_side'; end if;
  select * into m from mx_members where page_id = pg.id and user_id = auth.uid();
  if m.status = 'blocked' then raise exception 'blocked'; end if;
  st := case when (p_side = 'a' and pg.approve_a) or (p_side = 'b' and pg.approve_b) then 'waiting' else 'approved' end;
  insert into mx_members (page_id, user_id, side, name, about, category, area, phone, status)
    values (pg.id, auth.uid(), p_side, btrim(p_name), nullif(btrim(coalesce(p_about, '')), ''), nullif(btrim(coalesce(p_category, '')), ''),
            nullif(btrim(coalesce(p_area, '')), ''), btrim(p_phone), st)
  on conflict (page_id, user_id) do update set name = excluded.name, about = excluded.about, category = excluded.category,
    area = excluded.area, phone = excluded.phone,
    -- changing side starts the approval again for that side
    side = excluded.side, status = case when mx_members.side = excluded.side then mx_members.status else excluded.status end
  returning * into m;
  return jsonb_build_object('id', m.id, 'side', m.side, 'status', m.status);
end $$;

create or replace function public.mx_free_today(p_page uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update mx_members set free_until = case when p_on then (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata' else null end
  where page_id = p_page and user_id = auth.uid() and side = 'b' and status = 'approved';
  if not found then raise exception 'not_member'; end if;
end $$;

-- ---- posts (side A) ---------------------------------------------------------------------------------------------
create or replace function public.mx_post(p_page uuid, p_title text, p_details text, p_category text, p_area text, p_pay text)
returns uuid language plpgsql security definer set search_path = public as $$
declare m mx_members; pg mx_pages; new_id uuid;
begin
  select * into pg from mx_pages where id = p_page and active;
  m := public.mx_me(p_page);
  if pg.id is null or m.id is null or m.side <> 'a' then raise exception 'not_member'; end if;
  if m.status <> 'approved' then raise exception 'waiting_approval'; end if;
  if pg.fee_side = 'a' and (m.paid_until is null or m.paid_until < (now() at time zone 'Asia/Kolkata')::date) then raise exception 'fee_due'; end if;
  if (select count(*) from mx_posts where member_id = m.id and status = 'open' and closes_at > now()) >= 20 then raise exception 'too_many_posts'; end if;
  insert into mx_posts (page_id, member_id, title, details, category, area, pay)
    values (p_page, m.id, btrim(p_title), nullif(btrim(coalesce(p_details, '')), ''), nullif(btrim(coalesce(p_category, '')), ''),
            nullif(btrim(coalesce(p_area, '')), ''), nullif(btrim(coalesce(p_pay, '')), ''))
    returning mx_posts.id into new_id;
  return new_id;
end $$;

create or replace function public.mx_close_post(p_post uuid, p_open boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update mx_posts x set status = case when p_open then 'open' else 'closed' end,
    closes_at = case when p_open then now() + interval '30 days' else x.closes_at end
  where x.id = p_post and (exists (select 1 from mx_members m where m.id = x.member_id and m.user_id = auth.uid()) or public.mx_is_staff(x.page_id));
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Open posts on a page, newest first; every word must match. No phone numbers here. Visitors may read (shareable).
create or replace function public.mx_posts_open(p_page uuid, p_q text, p_category text)
returns table (id uuid, title text, details text, category text, area text, pay text, created_at timestamptz, by_name text, applied text)
language sql stable security definer set search_path = public as $$
  select x.id, x.title, x.details, x.category, x.area, x.pay, x.created_at, m.name,
    (select a.status from mx_applications a join mx_members me on me.id = a.member_id where a.post_id = x.id and me.user_id = auth.uid())
  from mx_posts x join mx_members m on m.id = x.member_id and m.status = 'approved'
  join mx_pages pg on pg.id = x.page_id and pg.active
  where x.page_id = p_page and x.status = 'open' and x.closes_at > now()
    and (p_category is null or p_category = '' or x.category = p_category)
    and public.mx_words_match(concat_ws(' ', x.title, x.details, x.category, x.area, x.pay, m.name), p_q)
  order by x.created_at desc limit 100
$$;

-- ---- applications (side B) --------------------------------------------------------------------------------------
create or replace function public.mx_apply(p_post uuid, p_note text)
returns text language plpgsql security definer set search_path = public as $$
declare x mx_posts; m mx_members; pg mx_pages;
begin
  select * into x from mx_posts where id = p_post and status = 'open' and closes_at > now();
  if x.id is null then raise exception 'post_closed'; end if;
  select * into pg from mx_pages where id = x.page_id;
  m := public.mx_me(x.page_id);
  if m.id is null or m.side <> 'b' then raise exception 'not_member'; end if;
  if m.status <> 'approved' then raise exception 'waiting_approval'; end if;
  if pg.fee_side = 'b' and (m.paid_until is null or m.paid_until < (now() at time zone 'Asia/Kolkata')::date) then raise exception 'fee_due'; end if;
  if (select count(*) from mx_applications a where a.member_id = m.id and a.created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  insert into mx_applications (post_id, member_id, note) values (p_post, m.id, nullif(btrim(coalesce(p_note, '')), ''))
    on conflict (post_id, member_id) do update set status = 'applied', note = excluded.note, updated_at = now()
    where mx_applications.status = 'withdrawn';
  return (select a.status from mx_applications a where a.post_id = p_post and a.member_id = m.id);
end $$;

-- Post owner moves an application; the applicant may only withdraw their own.
create or replace function public.mx_set_application(p_app uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare a mx_applications; owner_ok boolean; self_ok boolean;
begin
  select * into a from mx_applications where id = p_app;
  if a.id is null then raise exception 'not_found'; end if;
  owner_ok := exists (select 1 from mx_posts x join mx_members m on m.id = x.member_id where x.id = a.post_id and m.user_id = auth.uid());
  self_ok := exists (select 1 from mx_members m where m.id = a.member_id and m.user_id = auth.uid());
  if p_status in ('shortlisted', 'rejected', 'hired') and owner_ok then null;
  elsif p_status = 'withdrawn' and self_ok then null;
  else raise exception 'not_allowed'; end if;
  update mx_applications set status = p_status, updated_at = now() where id = p_app;
  return p_status;
end $$;

-- Applicants for one of my posts: phone shown because they applied.
create or replace function public.mx_applicants(p_post uuid)
returns table (id uuid, status text, note text, name text, about text, category text, area text, phone text, free_today boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.status, a.note, m.name, m.about, m.category, m.area, m.phone, coalesce(m.free_until > now(), false), a.created_at
  from mx_applications a join mx_members m on m.id = a.member_id
  join mx_posts x on x.id = a.post_id
  join mx_members owner on owner.id = x.member_id and owner.user_id = auth.uid()
  where a.post_id = p_post and a.status <> 'withdrawn'
  order by (a.status = 'hired') desc, (a.status = 'shortlisted') desc, a.created_at
$$;

-- Everything about me on a page: my card, my posts (with applicant counts), my applications (employer phone once shortlisted).
create or replace function public.mx_my(p_page uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'me', (select to_jsonb(m) - 'user_id' - 'page_id' || jsonb_build_object('free_today', coalesce(m.free_until > now(), false))
           from mx_members m where m.page_id = p_page and m.user_id = auth.uid()),
    'staff', public.mx_is_staff(p_page),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'details', x.details, 'category', x.category,
        'area', x.area, 'pay', x.pay, 'status', x.status, 'created_at', x.created_at,
        'applicants', (select count(*) from mx_applications a where a.post_id = x.id and a.status <> 'withdrawn')) order by x.created_at desc)
      from mx_posts x join mx_members m on m.id = x.member_id where x.page_id = p_page and m.user_id = auth.uid()), '[]'::jsonb),
    'applications', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'title', x.title, 'pay', x.pay, 'area', x.area,
        'by_name', o.name, 'phone', case when a.status in ('shortlisted', 'hired') then o.phone end, 'created_at', a.created_at) order by a.created_at desc)
      from mx_applications a join mx_members m on m.id = a.member_id and m.user_id = auth.uid()
      join mx_posts x on x.id = a.post_id and x.page_id = p_page join mx_members o on o.id = x.member_id), '[]'::jsonb))
$$;

-- Side B profiles that side A members (approved) may browse: no phone numbers.
create or replace function public.mx_people(p_page uuid, p_q text, p_category text)
returns table (id uuid, name text, about text, category text, area text, free_today boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.name, m.about, m.category, m.area, coalesce(m.free_until > now(), false)
  from mx_members m
  where m.page_id = p_page and m.side = 'b' and m.status = 'approved'
    and (public.mx_is_staff(p_page) or exists (select 1 from mx_members me where me.page_id = p_page and me.user_id = auth.uid() and me.side = 'a' and me.status = 'approved'))
    and (p_category is null or p_category = '' or m.category = p_category)
    and public.mx_words_match(concat_ws(' ', m.name, m.about, m.category, m.area), p_q)
  order by coalesce(m.free_until > now(), false) desc, m.created_at desc limit 100
$$;

-- ---- operator screen -------------------------------------------------------------------------------------------
create or replace function public.mx_admin(p_page uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.mx_is_staff(p_page) then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'counts', jsonb_build_object(
      'waiting', (select count(*) from mx_members where page_id = p_page and status = 'waiting'),
      'a', (select count(*) from mx_members where page_id = p_page and side = 'a' and status = 'approved'),
      'b', (select count(*) from mx_members where page_id = p_page and side = 'b' and status = 'approved'),
      'open_posts', (select count(*) from mx_posts where page_id = p_page and status = 'open' and closes_at > now()),
      'applications', (select count(*) from mx_applications a join mx_posts x on x.id = a.post_id where x.page_id = p_page and a.status <> 'withdrawn'),
      'hired', (select count(*) from mx_applications a join mx_posts x on x.id = a.post_id where x.page_id = p_page and a.status = 'hired')),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'side', m.side, 'name', m.name, 'about', m.about, 'category', m.category,
        'area', m.area, 'phone', m.phone, 'status', m.status, 'paid_until', m.paid_until, 'created_at', m.created_at)
        order by (m.status = 'waiting') desc, m.created_at desc)
      from (select * from mx_members where page_id = p_page order by (status = 'waiting') desc, created_at desc limit 500) m), '[]'::jsonb),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('role', s.role, 'email', u.email)) from mx_staff s join auth.users u on u.id = s.user_id where s.page_id = p_page), '[]'::jsonb));
end $$;

create or replace function public.mx_admin_member(p_member uuid, p_status text, p_paid_until date)
returns void language plpgsql security definer set search_path = public as $$
declare pg uuid;
begin
  select page_id into pg from mx_members where id = p_member;
  if pg is null or not public.mx_is_staff(pg) then raise exception 'not_allowed'; end if;
  if p_status is not null and p_status not in ('waiting', 'approved', 'blocked') then raise exception 'bad_status'; end if;
  update mx_members set status = coalesce(p_status, status), paid_until = coalesce(p_paid_until, paid_until) where id = p_member;
  if p_status = 'blocked' then update mx_posts set status = 'closed' where member_id = p_member; end if;
end $$;

-- Pages I run (platform owner sees all).
create or replace function public.mx_my_pages()
returns table (id uuid, word text, name text, frame text, active boolean, role text)
language sql stable security definer set search_path = public as $$
  select p.id, p.word, p.name, p.frame, p.active, coalesce(s.role, 'owner')
  from mx_pages p left join mx_staff s on s.page_id = p.id and s.user_id = auth.uid()
  where s.user_id is not null or coalesce(public.is_platform_owner(), false)
  order by p.created_at desc
$$;

-- ---- grants -----------------------------------------------------------------------------------------------------
revoke all on function public.mx_is_staff(uuid), public.mx_me(uuid), public.mx_words_match(text, text) from public, anon, authenticated;
revoke all on function public.mx_create_page(text, text, text, text, text, text[], text), public.mx_add_staff(uuid, text, text),
  public.mx_page_settings(uuid, jsonb), public.mx_join(text, text, text, text, text, text, text), public.mx_free_today(uuid, boolean),
  public.mx_post(uuid, text, text, text, text, text), public.mx_close_post(uuid, boolean), public.mx_apply(uuid, text),
  public.mx_set_application(uuid, text), public.mx_applicants(uuid), public.mx_my(uuid), public.mx_people(uuid, text, text),
  public.mx_admin(uuid), public.mx_admin_member(uuid, text, date), public.mx_my_pages() from public, anon;
grant execute on function public.mx_create_page(text, text, text, text, text, text[], text), public.mx_add_staff(uuid, text, text),
  public.mx_page_settings(uuid, jsonb), public.mx_join(text, text, text, text, text, text, text), public.mx_free_today(uuid, boolean),
  public.mx_post(uuid, text, text, text, text, text), public.mx_close_post(uuid, boolean), public.mx_apply(uuid, text),
  public.mx_set_application(uuid, text), public.mx_applicants(uuid), public.mx_my(uuid), public.mx_people(uuid, text, text),
  public.mx_admin(uuid), public.mx_admin_member(uuid, text, date), public.mx_my_pages() to authenticated;
revoke all on function public.mx_page(text), public.mx_posts_open(uuid, text, text) from public;
grant execute on function public.mx_page(text), public.mx_posts_open(uuid, text, text) to anon, authenticated;
