-- WhatsApp business menu logins (prototype, NOT applied to live).
-- One login code per owner/worker of a business. Server-only: RLS on, no policies,
-- so only the service role (bot) can read or write. Codes are stored as SHA-256 hashes.
-- Five wrong tries lock that business name for 15 minutes.

create table if not exists public.wa_business_logins (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('owner', 'worker')),
  worker_n int check (worker_n is null or worker_n between 1 and 50),
  code_hash text not null check (length(code_hash) = 64),
  created_at timestamptz not null default now(),
  unique (business_id, kind, worker_n),
  check ((kind = 'owner' and worker_n is null) or (kind = 'worker' and worker_n is not null))
);

create table if not exists public.wa_business_login_fails (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  failed int not null default 0,
  locked_until timestamptz
);

alter table public.wa_business_logins enable row level security;
alter table public.wa_business_login_fails enable row level security;
revoke all on public.wa_business_logins from anon, authenticated;
revoke all on public.wa_business_login_fails from anon, authenticated;

-- Bot login: name (case and spaces ignored) + code. Returns one row when it matches, else none.
create or replace function public.wa_biz_login(p_name text, p_code text)
returns table (business_id uuid, legal_name text, kind text, worker_n int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_norm text := lower(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_biz public.businesses%rowtype;
  v_fail public.wa_business_login_fails%rowtype;
  v_hash text := encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex');
  v_hit record;
  v_count int;
begin
  if p_code is null or p_code !~ '^[0-9]{2,}(-[0-9]+)?$' or trim(v_norm) = '' then
    return;
  end if;
  -- Name must match exactly one business; a duplicate name never picks one.
  select count(*) into v_count from public.businesses b
    where lower(regexp_replace(b.legal_name, '\s+', ' ', 'g')) = trim(v_norm);
  if v_count <> 1 then
    return;
  end if;
  select * into v_biz from public.businesses b
    where lower(regexp_replace(b.legal_name, '\s+', ' ', 'g')) = trim(v_norm);

  insert into public.wa_business_login_fails (business_id) values (v_biz.id) on conflict do nothing;
  select * into v_fail from public.wa_business_login_fails f where f.business_id = v_biz.id for update;
  if v_fail.locked_until is not null and v_fail.locked_until > now() then
    return;
  end if;

  select l.kind, l.worker_n into v_hit from public.wa_business_logins l
    where l.business_id = v_biz.id and l.code_hash = v_hash
    limit 1;
  if not found then
    update public.wa_business_login_fails f
      set failed = case when f.failed + 1 >= 5 then 0 else f.failed + 1 end,
          locked_until = case when f.failed + 1 >= 5 then now() + interval '15 minutes' else f.locked_until end
      where f.business_id = v_biz.id;
    return;
  end if;

  update public.wa_business_login_fails f set failed = 0, locked_until = null where f.business_id = v_biz.id;
  return query select v_biz.id, v_biz.legal_name::text, v_hit.kind::text, v_hit.worker_n;
end;
$$;

revoke all on function public.wa_biz_login(text, text) from public, anon, authenticated;
grant execute on function public.wa_biz_login(text, text) to service_role;
