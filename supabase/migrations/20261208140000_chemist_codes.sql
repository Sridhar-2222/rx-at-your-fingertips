-- Chemist activation codes (owner, 8 Dec 2026: "revoke any right for any chemist with a customer. We will tell him
-- it is just a login source, and we can give him a provision to display his name"; "chemist will generate the PIN
-- through me"; header "Mega Pharmacy @bharosa.com").
-- The platform owner issues ONE code per chemist shop (for example MEGA-4821). The chemist hands it out. A signed-in
-- customer may enter it once (optional): the shop's NAME then shows on the customer's own page. That is all it does.
--   * The code is not a secret and is never a sign-in PIN: every customer keeps their own PIN (wa_pins).
--   * A chemist gets NO list of the customers who used the code, and no right over them: there is no function here
--     that returns customers to a shop, and no row is added to patient_shop_links.
--   * The platform owner can cancel or reissue a code; customers who already activated keep their own accounts.
-- Additive only: two new tables and cc_* functions. Nothing existing is altered.
-- Rollback: drop function public.cc_issue(uuid,text), public.cc_cancel(uuid), public.cc_list(), public.cc_my_code(uuid),
--   public.cc_preview(text), public.cc_activate(text), public.cc_mine(), public.cc_use(uuid), public.cc_remove(uuid),
--   public.cc_norm(text); drop table public.customer_chemists; drop table public.chemist_codes;

create table public.chemist_codes (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z]{3,10}-[0-9]{4}$'),
  status text not null default 'active' check (status in ('active','cancelled')),
  issued_by uuid not null,
  issued_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create table public.customer_chemists (
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  activated_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  primary key (user_id, business_id)
);
create index customer_chemists_business_idx on public.customer_chemists (business_id);

alter table public.chemist_codes enable row level security;
alter table public.customer_chemists enable row level security;
revoke all on public.chemist_codes, public.customer_chemists from public, anon, authenticated;

/** What a person typed -> the stored shape: "mega 4821", "MEGA4821", "mega-4821" all become MEGA-4821. */
create function public.cc_norm(p_code text)
returns text language sql immutable set search_path to 'public' as $$
  select case when c ~ '^[A-Z]{3,10}[0-9]{4}$' then left(c, length(c) - 4) || '-' || right(c, 4) end
  from (select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) as c) s;
$$;

-- ---------- platform owner ----------
create function public.cc_issue(p_business uuid, p_word text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare w text := upper(regexp_replace(coalesce(p_word, ''), '[^A-Za-z]', '', 'g')); c text; tries int := 0;
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if (select kind from public.businesses where id = p_business) is distinct from 'chemist' then raise exception 'not_chemist'; end if;
  if char_length(w) < 3 or char_length(w) > 10 then raise exception 'bad_word'; end if;
  loop
    c := w || '-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists(select 1 from public.chemist_codes where code = c);
    tries := tries + 1;
    if tries > 50 then raise exception 'try_again'; end if;
  end loop;
  insert into public.chemist_codes(business_id, code, status, issued_by) values (p_business, c, 'active', auth.uid())
  on conflict (business_id) do update set code = excluded.code, status = 'active', issued_by = excluded.issued_by, issued_at = now(), cancelled_at = null;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'chemist_code', p_business, 'issue', '{}'::jsonb);
  return c;
end $$;

create function public.cc_cancel(p_business uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  update public.chemist_codes set status = 'cancelled', cancelled_at = now() where business_id = p_business and status = 'active';
  if not found then raise exception 'not_found'; end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'chemist_code', p_business, 'cancel', '{}'::jsonb);
  return 'ok';
end $$;

/** Every chemist shop with its code and how many customers used it (a number only). Platform owner only. */
create function public.cc_list()
returns table(business_id uuid, business_name text, code text, status text, issued_at timestamptz, customers bigint)
language sql stable security definer set search_path to 'public' as $$
  select b.id, b.legal_name, c.code, c.status, c.issued_at,
    (select count(*) from public.customer_chemists m where m.business_id = b.id)
  from public.businesses b left join public.chemist_codes c on c.business_id = b.id
  where public.is_platform_owner() and b.kind = 'chemist'
  order by (c.code is null), b.legal_name;
$$;

-- ---------- chemist: sees only their own code, never a customer ----------
create function public.cc_my_code(p_business uuid)
returns table(code text, status text)
language sql stable security definer set search_path to 'public' as $$
  select c.code, c.status from public.chemist_codes c
  where public.is_business_member(p_business) and c.business_id = p_business;
$$;

-- ---------- customer ----------
/** Whose code is this? Shop name only, and only for a code that is active. */
create function public.cc_preview(p_code text)
returns table(business_id uuid, business_name text)
language sql stable security definer set search_path to 'public' as $$
  select b.id, b.legal_name from public.chemist_codes c join public.businesses b on b.id = c.business_id
  where auth.uid() is not null and c.status = 'active' and c.code = public.cc_norm(p_code);
$$;

create function public.cc_activate(p_code text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare biz uuid; nm text;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  select b.id, b.legal_name into biz, nm from public.chemist_codes c join public.businesses b on b.id = c.business_id
   where c.status = 'active' and c.code = public.cc_norm(p_code);
  if biz is null then raise exception 'bad_code'; end if;
  if not exists(select 1 from public.customer_chemists where user_id = auth.uid() and business_id = biz)
     and (select count(*) from public.customer_chemists where user_id = auth.uid()) >= 5 then
    raise exception 'too_many';
  end if;
  insert into public.customer_chemists(user_id, business_id) values (auth.uid(), biz)
  on conflict (user_id, business_id) do update set last_used_at = now();
  return nm;
end $$;

/** My chemists, the one used last first. showing = its code is still active (a cancelled code no longer shows a name). */
create function public.cc_mine()
returns table(business_id uuid, business_name text, showing boolean, last_used_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select b.id, b.legal_name, coalesce(c.status = 'active', false), m.last_used_at
  from public.customer_chemists m join public.businesses b on b.id = m.business_id
  left join public.chemist_codes c on c.business_id = m.business_id
  where m.user_id = auth.uid()
  order by m.last_used_at desc;
$$;

create function public.cc_use(p_business uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
begin
  update public.customer_chemists set last_used_at = now() where user_id = auth.uid() and business_id = p_business;
  if not found then raise exception 'not_found'; end if;
  return 'ok';
end $$;

create function public.cc_remove(p_business uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
begin
  delete from public.customer_chemists where user_id = auth.uid() and business_id = p_business;
  if not found then raise exception 'not_found'; end if;
  return 'ok';
end $$;

revoke all on function public.cc_norm(text), public.cc_issue(uuid,text), public.cc_cancel(uuid), public.cc_list(), public.cc_my_code(uuid),
  public.cc_preview(text), public.cc_activate(text), public.cc_mine(), public.cc_use(uuid), public.cc_remove(uuid) from public, anon;
grant execute on function public.cc_norm(text), public.cc_issue(uuid,text), public.cc_cancel(uuid), public.cc_list(), public.cc_my_code(uuid),
  public.cc_preview(text), public.cc_activate(text), public.cc_mine(), public.cc_use(uuid), public.cc_remove(uuid) to authenticated;
