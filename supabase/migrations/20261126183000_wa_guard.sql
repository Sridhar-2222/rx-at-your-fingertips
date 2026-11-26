-- Scam guard for the WhatsApp bot (owner decision 26 Nov 2026, docs/handover/decisions.md, commit 52617f4).
-- One shared list (wa_guard) used by the bot and the owner's page in the app (/auto-live, platform owner only).
-- The bot (smooth-responder v18) sends signal words it found in a message (link / otp / money / bank); the database
-- decides. A number is FLAGGED when it is new (first message under 7 days ago), not linked to an app account and not
-- on the owner's reply list, and it sends a link or OTP / money / bank words; or when ANY untrusted number sends more
-- than 30 messages in 10 minutes. Nothing is sent to a flagged or blocked number until the owner clears it.
-- The message text is never stored here: only the reason words, counts and times.
-- Tables have no client grants; the bot reaches them through service-role functions, the owner through checked functions.
create table if not exists public.wa_guard (
  wa_number   text primary key check (wa_number ~ '^[0-9]{6,15}$'),
  status      text not null default 'flagged' check (status in ('flagged', 'blocked', 'cleared')),
  reasons     text[] not null default '{}' check (reasons <@ array['link', 'otp', 'money', 'bank', 'flood', 'owner']::text[]),
  source      text not null default 'bot' check (source in ('bot', 'owner')),
  hits        integer not null default 1 check (hits >= 0),
  first_at    timestamptz not null default now(),
  last_at     timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  note        text check (note is null or char_length(note) <= 200)
);
alter table public.wa_guard enable row level security;
revoke all on public.wa_guard from public, anon, authenticated;
grant all on public.wa_guard to service_role;

-- Bot: called once per incoming message with the signal words it found. Returns 'ok', 'flagged', 'blocked' or 'cleared'.
create or replace function public.wa_guard_check(p_number text, p_signals text[])
returns text language plpgsql security definer set search_path = public as $$
declare
  sig text[];
  trusted boolean;
  is_new boolean;
  flood boolean;
  why text[];
  st text;
begin
  if coalesce(p_number, '') !~ '^[0-9]{6,15}$' then raise exception 'bad_number'; end if;
  select coalesce(array_agg(distinct s order by s), '{}') into sig
    from unnest(coalesce(p_signals, '{}'::text[])) s where s in ('link', 'otp', 'money', 'bank');
  -- Owner-added (reply list) and app-linked numbers are trusted: never flagged by the bot.
  trusted := exists (select 1 from wa_links where wa_number = p_number)
          or exists (select 1 from wa_reply_allow where wa_number = p_number);
  if trusted then
    return coalesce((select status from wa_guard where wa_number = p_number), 'ok');
  end if;
  is_new := not exists (select 1 from wa_contacts where wa_number = p_number and created_at < now() - interval '7 days');
  flood := (select count(*) from wa_events where from_number = p_number and received_at > now() - interval '10 minutes') > 30;
  why := case when is_new then sig else '{}' end || case when flood then array['flood'] else '{}' end;
  if cardinality(why) = 0 then
    return coalesce((select status from wa_guard where wa_number = p_number), 'ok');
  end if;
  insert into wa_guard as g (wa_number, reasons) values (p_number, why)
    on conflict (wa_number) do update
      set reasons = (select array_agg(distinct r order by r) from unnest(g.reasons || excluded.reasons) r),
          hits = g.hits + 1,
          last_at = now()
  returning status into st;
  return st;
end $$;

-- Bot: may this number be sent anything? (false = flagged or blocked: hold every reply and alert.)
create or replace function public.wa_guard_held(p_number text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from wa_guard where wa_number = p_number and status in ('flagged', 'blocked'))
$$;

-- Owner: the list, newest first (waiting for review first).
create or replace function public.wa_admin_guard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'number', g.wa_number, 'status', g.status, 'reasons', g.reasons, 'source', g.source, 'hits', g.hits,
      'first_at', g.first_at, 'last_at', g.last_at, 'reviewed_at', g.reviewed_at, 'note', g.note,
      'last_message_at', c.last_inbound_at)
    order by (g.status = 'flagged') desc, g.last_at desc)
    from (select * from wa_guard order by (status = 'flagged') desc, last_at desc limit 300) g
    left join wa_contacts c on c.wa_number = g.wa_number), '[]'::jsonb);
end $$;

-- Owner: clear (send again), block (never send), or flag a number by hand. 10-digit numbers get 91 in front.
create or replace function public.wa_admin_guard_set(p_number text, p_status text, p_note text)
returns text language plpgsql security definer set search_path = public as $$
declare d text := regexp_replace(coalesce(p_number, ''), '\D', '', 'g'); nt text := nullif(btrim(left(coalesce(p_note, ''), 200)), '');
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  if length(d) = 10 then d := '91' || d; end if;
  if d !~ '^[0-9]{6,15}$' then raise exception 'bad_phone'; end if;
  if p_status not in ('flagged', 'blocked', 'cleared') then raise exception 'bad_status'; end if;
  insert into wa_guard as g (wa_number, status, reasons, source, hits, reviewed_at, reviewed_by, note)
    values (d, p_status, array['owner'], 'owner', 0, now(), auth.uid(), nt)
    on conflict (wa_number) do update
      set status = excluded.status, reviewed_at = now(), reviewed_by = auth.uid(), note = coalesce(excluded.note, g.note);
  return d;
end $$;

revoke all on function public.wa_guard_check(text, text[]) from public, anon, authenticated;
revoke all on function public.wa_guard_held(text) from public, anon, authenticated;
grant execute on function public.wa_guard_check(text, text[]) to service_role;
grant execute on function public.wa_guard_held(text) to service_role;
revoke all on function public.wa_admin_guard() from public, anon;
revoke all on function public.wa_admin_guard_set(text, text, text) from public, anon;
grant execute on function public.wa_admin_guard() to authenticated;
grant execute on function public.wa_admin_guard_set(text, text, text) to authenticated;
