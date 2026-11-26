-- Handover codes (owner, 26 Nov 2026: "Rapido keeps the OTP on the screen. The customer just informs it to the driver
-- or someone with whom he has to do the transaction … no one pays anything"; "use it across app for every role").
-- The CUSTOMER's screen shows a 4-digit code; the other party types it to confirm the handover. Nothing is sent by
-- SMS / WhatsApp / email. The other party can never read the code, only check it; 5 wrong tries lock it for 15 minutes.
-- Step 1 kind: 'trade_order' (chemist shows, distributor's delivery person types on delivery). Other kinds are added
-- to handover_party() later (biz_order, bs_request, preorder, hospital). Additive only; no existing table changes.

create table if not exists public.handover_codes (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('trade_order', 'biz_order', 'bs_request', 'preorder', 'hospital')),
  ref_id        uuid not null,
  code          text not null check (code ~ '^[0-9]{4}$'),
  attempts      integer not null default 0 check (attempts >= 0),
  locked_until  timestamptz,
  confirmed_at  timestamptz,
  confirmed_by  uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (kind, ref_id)
);
alter table public.handover_codes enable row level security;
-- No policies and no grants: only the functions below read or change it.
revoke all on public.handover_codes from public, anon, authenticated;

-- Who may do what for one thing being handed over: 'customer' (sees the code), 'provider' (checks it), or null.
-- 'ready' = the thing is in a state where a handover makes sense (e.g. the order was accepted, not cancelled).
create or replace function public.handover_party(p_kind text, p_ref uuid)
returns table (role text, ready boolean)
language plpgsql stable security definer set search_path = public as $$
declare o public.orders;
begin
  if p_kind = 'trade_order' then
    select * into o from public.orders where id = p_ref;
    if o.id is null then return; end if;
    if public.is_business_member(o.chemist_id) then
      return query select 'customer'::text, o.status in ('accepted', 'part_fulfilled', 'billed');
    elsif public.is_business_member(o.distributor_id) then
      return query select 'provider'::text, o.status in ('accepted', 'part_fulfilled', 'billed');
    end if;
    return;
  end if;
  raise exception 'kind_not_ready';
end $$;

-- Customer: the code to show (made on first look), or that it is already confirmed.
create or replace function public.my_handover_code(p_kind text, p_ref uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare pr record; h public.handover_codes;
begin
  select * into pr from public.handover_party(p_kind, p_ref);
  if pr.role is distinct from 'customer' then raise exception 'not_allowed'; end if;
  select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref;
  if h.id is null then
    if not pr.ready then return jsonb_build_object('ready', false); end if;
    insert into public.handover_codes (kind, ref_id, code)
    values (p_kind, p_ref, lpad((floor(random() * 10000))::int::text, 4, '0'))
    on conflict (kind, ref_id) do nothing;
    select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref;
  end if;
  if h.confirmed_at is not null then
    return jsonb_build_object('ready', true, 'confirmed_at', h.confirmed_at);
  end if;
  return jsonb_build_object('ready', true, 'code', h.code);
end $$;

-- Provider: type the code the customer tells you. Returns {ok, reason}. Wrong tries are counted; 5 lock it 15 minutes.
create or replace function public.confirm_handover(p_kind text, p_ref uuid, p_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare pr record; h public.handover_codes; c text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
begin
  select * into pr from public.handover_party(p_kind, p_ref);
  if pr.role is distinct from 'provider' then raise exception 'not_allowed'; end if;
  if not pr.ready then return jsonb_build_object('ok', false, 'reason', 'not_ready'); end if;
  select * into h from public.handover_codes where kind = p_kind and ref_id = p_ref for update;
  if h.id is null then return jsonb_build_object('ok', false, 'reason', 'no_code_yet'); end if;
  if h.confirmed_at is not null then return jsonb_build_object('ok', true, 'already', true, 'confirmed_at', h.confirmed_at); end if;
  if h.locked_until is not null and h.locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked', 'until', h.locked_until);
  end if;
  if c <> h.code then
    update public.handover_codes
       set attempts = attempts + 1,
           locked_until = case when attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end
     where id = h.id
    returning * into h;
    return jsonb_build_object('ok', false, 'reason', case when h.attempts >= 5 then 'locked' else 'wrong' end,
                              'left', greatest(0, 5 - h.attempts));
  end if;
  update public.handover_codes set confirmed_at = now(), confirmed_by = auth.uid(), attempts = 0, locked_until = null
   where id = h.id returning * into h;
  return jsonb_build_object('ok', true, 'confirmed_at', h.confirmed_at);
end $$;

-- Either side: which of these are confirmed (never the code).
create or replace function public.handover_done(p_kind text, p_refs uuid[])
returns table (ref_id uuid, confirmed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select h.ref_id, h.confirmed_at
  from public.handover_codes h
  where h.kind = p_kind and h.ref_id = any ((coalesce(p_refs, '{}'::uuid[]))[1:200])
    and h.confirmed_at is not null
    and exists (select 1 from public.handover_party(p_kind, h.ref_id) x where x.role is not null);
$$;

revoke execute on function public.handover_party(text, uuid) from public, anon, authenticated;
revoke execute on function public.my_handover_code(text, uuid) from public, anon;
revoke execute on function public.confirm_handover(text, uuid, text) from public, anon;
revoke execute on function public.handover_done(text, uuid[]) from public, anon;
grant execute on function public.my_handover_code(text, uuid) to authenticated;
grant execute on function public.confirm_handover(text, uuid, text) to authenticated;
grant execute on function public.handover_done(text, uuid[]) to authenticated;
