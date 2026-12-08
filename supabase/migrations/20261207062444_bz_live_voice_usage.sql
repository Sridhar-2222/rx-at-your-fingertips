-- BX-2 live voice (owner job card "Bharosa AI — Business Executive", 7 Dec 2026). Daily cap on live voice sessions per
-- business, so a short-lived Gemini Live token is handed out only while the business is under its cap (spending control).
-- Server only: called by /api/live-token with the service key; anon/authenticated cannot read the table or call it.
-- Additive: one table, one function; nothing existing changed. LIVE 7 Dec 2026 on owner "apply" (ledger 20261207062444).
-- Rollback:
--   drop function public.bz_live_claim(text, integer); drop table public.bz_live_usage;

create table if not exists public.bz_live_usage (
  biz_id uuid not null references public.bz_businesses(id) on delete cascade,
  day date not null,
  sessions integer not null default 0 check (sessions >= 0),
  primary key (biz_id, day)
);
alter table public.bz_live_usage enable row level security;
revoke all on public.bz_live_usage from anon, authenticated;

create or replace function public.bz_live_claim(p_word text, p_cap integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_word text := lower(btrim(coalesce(p_word, '')));
  v_biz uuid; v integer; d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if p_cap is null or p_cap < 1 or p_cap > 2000 then return jsonb_build_object('ok', false, 'why', 'bad_cap'); end if;
  if v_word !~ '^[a-z0-9]{3,20}$' then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  select id into v_biz from bz_businesses where word = v_word and active;
  if v_biz is null then return jsonb_build_object('ok', false, 'why', 'no_business'); end if;
  insert into bz_live_usage (biz_id, day) values (v_biz, d) on conflict (biz_id, day) do nothing;
  update bz_live_usage set sessions = sessions + 1
    where biz_id = v_biz and day = d and sessions < p_cap returning sessions into v;
  if v is null then return jsonb_build_object('ok', false, 'why', 'cap'); end if;
  return jsonb_build_object('ok', true, 'used', v);
end $$;

revoke all on function public.bz_live_claim(text, integer) from public, anon, authenticated;
grant execute on function public.bz_live_claim(text, integer) to service_role;
