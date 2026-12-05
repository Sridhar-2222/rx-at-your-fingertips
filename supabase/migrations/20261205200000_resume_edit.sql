-- Resume edit in the app (owner, 5 Dec 2026: "make the resume editable in the app").
-- A job seeker is known only by WhatsApp number, so the bot hands out a one-time-style link (30 minutes, 20-character secret);
-- the page reads and saves the profile through two functions that need that secret. Additive: one new table, three functions.
-- Rollback: supabase/backups/20261205-resume-edit-rollback.sql.
create table if not exists public.hj_edit_links (
  code text primary key check (code ~ '^[A-Z2-9]{20}$'),
  wa_number text not null references public.hj_wa_profiles(wa_number) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes'
);
alter table public.hj_edit_links enable row level security;
revoke all on public.hj_edit_links from public, anon, authenticated;

-- Server only (the bot, service role): a link for this number's saved resume; null when there is no resume yet.
create or replace function public.hj_edit_link(p_number text) returns text
language plpgsql security definer set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text; i integer;
begin
  if not exists (select 1 from public.hj_wa_profiles where wa_number = p_number) then return null; end if;
  delete from public.hj_edit_links where expires_at < now();
  if (select count(*) from public.hj_edit_links where wa_number = p_number) >= 5 then
    delete from public.hj_edit_links where wa_number = p_number;
  end if;
  loop
    c := '';
    for i in 1..20 loop c := c || substr(a, 1 + floor(random() * length(a))::integer, 1); end loop;
    exit when not exists (select 1 from public.hj_edit_links where code = c);
  end loop;
  insert into public.hj_edit_links(code, wa_number) values (c, p_number);
  return c;
end $$;

-- The page: the secret is the key. Returns the resume code, status and the editable fields (never the number or proofs).
create or replace function public.hj_edit_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', p.code, 'status', p.status, 'profile', p.profile)
  from public.hj_edit_links l join public.hj_wa_profiles p on p.wa_number = l.wa_number
  where l.code = upper(btrim(coalesce(p_code, ''))) and l.expires_at > now();
$$;

-- Save: only the ten known fields, short, no web addresses and no phone-number-like digits inside the text.
create or replace function public.hj_edit_save(p_code text, p_profile jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare l public.hj_edit_links; k text; v text; clean jsonb := '{}'::jsonb; yrs integer;
  maxlen jsonb := '{"name":60,"title":80,"qualification":120,"past_work":600,"skills":300,"town":60,"expected_salary":60,"shift":60,"languages":100}';
begin
  select * into l from public.hj_edit_links where code = upper(btrim(coalesce(p_code, ''))) and expires_at > now();
  if l.code is null then raise exception 'link_expired'; end if;
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' then raise exception 'bad_profile'; end if;
  for k in select jsonb_object_keys(maxlen) loop
    if p_profile ? k then
      v := btrim(coalesce(p_profile ->> k, ''));
      if char_length(v) > (maxlen ->> k)::integer then raise exception 'too_long'; end if;
      if v ~* '(https?:|www\.|\.com|\.in/|@)' or regexp_replace(v, '[\s\-]', '', 'g') ~ '\d{10}' then raise exception 'no_links_or_numbers'; end if;
      clean := clean || jsonb_build_object(k, v);
    end if;
  end loop;
  if p_profile ? 'experience_years' then
    if jsonb_typeof(p_profile -> 'experience_years') = 'null' then clean := clean || '{"experience_years":null}'::jsonb;
    else
      yrs := (p_profile ->> 'experience_years')::integer;
      if yrs not between 0 and 60 then raise exception 'bad_years'; end if;
      clean := clean || jsonb_build_object('experience_years', yrs);
    end if;
  end if;
  update public.hj_wa_profiles set profile = profile || clean, updated_at = now() where wa_number = l.wa_number;
  return true;
end $$;

revoke all on function public.hj_edit_link(text), public.hj_edit_get(text), public.hj_edit_save(text, jsonb) from public, anon, authenticated;
grant execute on function public.hj_edit_link(text) to service_role;
grant execute on function public.hj_edit_get(text), public.hj_edit_save(text, jsonb) to anon, authenticated;
