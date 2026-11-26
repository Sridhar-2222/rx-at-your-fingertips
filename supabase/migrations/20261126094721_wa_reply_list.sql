-- Bot reply list in the database (owner, 26 Nov 2026: "We have to keep on adding to Supabase every time" → "without you").
-- The bot (smooth-responder) answers a number when WA_LIVE_SEND=true AND (the number is in the WA_TEST_RECIPIENTS secret
-- OR wa_reply_ok(number)). wa_reply_ok = the number is in wa_reply_allow, or the owner turned on "answer everyone".
-- The owner manages both from /auto-live (platform owner only). Tables have no grants; only the functions reach them.
create table if not exists public.wa_reply_allow (
  wa_number  text primary key check (wa_number ~ '^[0-9]{8,15}$'),
  name       text check (name is null or char_length(name) <= 60),
  added_at   timestamptz not null default now(),
  added_by   uuid
);
create table if not exists public.wa_reply_settings (
  id          integer primary key default 1 check (id = 1),
  open_all    boolean not null default false,
  changed_at  timestamptz not null default now(),
  changed_by  uuid
);
insert into public.wa_reply_settings (id) values (1) on conflict (id) do nothing;
alter table public.wa_reply_allow enable row level security;
alter table public.wa_reply_settings enable row level security;
revoke all on public.wa_reply_allow, public.wa_reply_settings from public, anon, authenticated;

create or replace function public.wa_reply_ok(p_number text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select open_all from wa_reply_settings where id = 1), false)
      or exists (select 1 from wa_reply_allow where wa_number = p_number)
$$;

create or replace function public.wa_admin_replies()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'open_all', coalesce((select open_all from wa_reply_settings where id = 1), false),
    'numbers', coalesce((select jsonb_agg(jsonb_build_object('number', a.wa_number, 'name', a.name, 'added_at', a.added_at,
        'last_message_at', c.last_inbound_at) order by a.added_at desc)
      from wa_reply_allow a left join wa_contacts c on c.wa_number = a.wa_number), '[]'::jsonb));
end $$;

-- 10-digit Indian numbers get 91 in front. p_on false removes the number.
create or replace function public.wa_admin_reply_set(p_number text, p_name text, p_on boolean)
returns text language plpgsql security definer set search_path = public as $$
declare d text := regexp_replace(coalesce(p_number, ''), '\D', '', 'g'); nm text := nullif(btrim(left(coalesce(p_name, ''), 60)), '');
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  if length(d) = 10 then d := '91' || d; end if;
  if d !~ '^[0-9]{8,15}$' then raise exception 'bad_phone'; end if;
  if p_on then
    insert into wa_reply_allow (wa_number, name, added_by) values (d, nm, auth.uid())
      on conflict (wa_number) do update set name = coalesce(excluded.name, wa_reply_allow.name);
  else
    delete from wa_reply_allow where wa_number = d;
  end if;
  return d;
end $$;

create or replace function public.wa_admin_open_all(p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  update wa_reply_settings set open_all = coalesce(p_on, false), changed_at = now(), changed_by = auth.uid() where id = 1;
  return coalesce(p_on, false);
end $$;

revoke all on function public.wa_reply_ok(text) from public, anon, authenticated;
grant execute on function public.wa_reply_ok(text) to service_role;
revoke all on function public.wa_admin_replies() from public, anon;
revoke all on function public.wa_admin_reply_set(text, text, boolean) from public, anon;
revoke all on function public.wa_admin_open_all(boolean) from public, anon;
grant execute on function public.wa_admin_replies() to authenticated;
grant execute on function public.wa_admin_reply_set(text, text, boolean) to authenticated;
grant execute on function public.wa_admin_open_all(boolean) to authenticated;
