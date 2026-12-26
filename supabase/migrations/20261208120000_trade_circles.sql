-- Trade circles (owner, 8 Dec 2026: "Chemist distributors circle zone, 100 chemists, 100 distributors in one circle,
-- both can operate on the order mechanism"; "enable 1 to 1 out of 1000 participants").
-- A circle is a membership list. Two ACTIVE members of the same circle (one chemist, one distributor) may open the
-- ordinary one-to-one trade link without the request/approve step; everything after that (submit_order, pricing,
-- bills, receiving, dues, returns) is the existing pair-private mechanism and is not changed here.
-- Additive only: two new tables and tc_* functions. No existing table, policy or function is altered.
-- Rollback: drop function public.tc_create(text,text), public.tc_set_status(uuid,text), public.tc_list(),
--   public.tc_request_join(uuid,uuid,text), public.tc_decide(uuid,uuid,boolean), public.tc_remove(uuid,uuid),
--   public.tc_members(uuid), public.tc_my(uuid), public.tc_partners(uuid,uuid), public.tc_connect(uuid,uuid,uuid);
--   drop table public.trade_circle_members; drop table public.trade_circles;
--   (trade links opened through a circle stay: they are ordinary distributor_chemist_links rows.)

create table public.trade_circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 80),
  area text check (area is null or char_length(area) <= 80),
  status text not null default 'active' check (status in ('active','paused')),
  created_by uuid not null,
  created_at timestamptz not null default now()
);
create unique index trade_circles_name_key on public.trade_circles (lower(btrim(name)));

create table public.trade_circle_members (
  circle_id uuid not null references public.trade_circles(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('chemist','distributor')),
  licence_no text not null check (char_length(btrim(licence_no)) between 3 and 60),
  status text not null default 'pending' check (status in ('pending','active','removed')),
  requested_by uuid,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (circle_id, business_id)
);
create index trade_circle_members_business_idx on public.trade_circle_members (business_id);

-- No client reads or writes: everything goes through the functions below.
alter table public.trade_circles enable row level security;
alter table public.trade_circle_members enable row level security;
revoke all on public.trade_circles, public.trade_circle_members from public, anon, authenticated;

-- ---------- circle admin (platform owner only, to start) ----------
create function public.tc_create(p_name text, p_area text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare cid uuid; nm text := btrim(coalesce(p_name, '')); ar text := nullif(btrim(coalesce(p_area, '')), '');
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if char_length(nm) < 3 or char_length(nm) > 80 or char_length(coalesce(ar, '')) > 80 then raise exception 'bad_name'; end if;
  if (select count(*) from public.trade_circles) >= 200 then raise exception 'too_many'; end if;
  if exists(select 1 from public.trade_circles where lower(btrim(name)) = lower(nm)) then raise exception 'name_taken'; end if;
  insert into public.trade_circles(name, area, created_by) values (nm, ar, auth.uid()) returning id into cid;
  return cid;
end $$;

create function public.tc_set_status(p_circle uuid, p_status text)
returns text language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if p_status not in ('active','paused') then raise exception 'bad_status'; end if;
  update public.trade_circles set status = p_status where id = p_circle;
  if not found then raise exception 'circle_not_found'; end if;
  return 'ok';
end $$;

create function public.tc_decide(p_circle uuid, p_business uuid, p_accept boolean)
returns text language plpgsql security definer set search_path to 'public' as $$
declare m public.trade_circle_members;
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  select * into m from public.trade_circle_members where circle_id = p_circle and business_id = p_business for update;
  if m.circle_id is null then raise exception 'not_found'; end if;
  if m.status <> 'pending' then raise exception 'not_pending'; end if;
  if p_accept and (select count(*) from public.trade_circle_members
                   where circle_id = p_circle and kind = m.kind and status = 'active') >= 100 then
    raise exception 'circle_full';
  end if;
  update public.trade_circle_members
     set status = case when p_accept then 'active' else 'removed' end, decided_by = auth.uid(), decided_at = now()
   where circle_id = p_circle and business_id = p_business;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'trade_circle', p_circle, case when p_accept then 'accept' else 'decline' end, '{}'::jsonb);
  return 'ok';
end $$;

/** Every member row with its licence number: the circle admin's view only. */
create function public.tc_members(p_circle uuid)
returns table(business_id uuid, business_name text, kind text, licence_no text, status text, created_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select m.business_id, b.legal_name, m.kind, m.licence_no, m.status, m.created_at
  from public.trade_circle_members m join public.businesses b on b.id = m.business_id
  where public.is_platform_owner() and m.circle_id = p_circle
  order by (m.status = 'pending') desc, m.created_at;
$$;

-- ---------- shops ----------
/** Circles a signed-in person may ask to join: names and counts only. */
create function public.tc_list()
returns table(circle_id uuid, name text, area text, status text, chemists bigint, distributors bigint)
language sql stable security definer set search_path to 'public' as $$
  select c.id, c.name, c.area, c.status,
    (select count(*) from public.trade_circle_members m where m.circle_id = c.id and m.kind = 'chemist' and m.status = 'active'),
    (select count(*) from public.trade_circle_members m where m.circle_id = c.id and m.kind = 'distributor' and m.status = 'active')
  from public.trade_circles c
  where auth.uid() is not null and (c.status = 'active' or public.is_platform_owner())
  order by c.name;
$$;

create function public.tc_request_join(p_circle uuid, p_business uuid, p_licence text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare k text; lic text := btrim(coalesce(p_licence, '')); st text;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  select kind into k from public.businesses where id = p_business;
  if k is null or k not in ('chemist','distributor') then raise exception 'bad_kind'; end if;
  if not exists(select 1 from public.trade_circles where id = p_circle and status = 'active') then raise exception 'circle_not_found'; end if;
  if char_length(lic) < 3 or char_length(lic) > 60 then raise exception 'bad_licence'; end if;
  select status into st from public.trade_circle_members where circle_id = p_circle and business_id = p_business for update;
  if st = 'active' then raise exception 'already_member'; end if;
  if st is null and (select count(*) from public.trade_circle_members
                     where business_id = p_business and status in ('pending','active')) >= 5 then
    raise exception 'too_many';
  end if;
  insert into public.trade_circle_members(circle_id, business_id, kind, licence_no, status, requested_by)
  values (p_circle, p_business, k, lic, 'pending', auth.uid())
  on conflict (circle_id, business_id) do update
    set licence_no = excluded.licence_no, kind = excluded.kind, status = 'pending',
        requested_by = excluded.requested_by, decided_by = null, decided_at = null;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'trade_circle', p_circle, 'request', '{}'::jsonb);
  return 'ok';
end $$;

/** Leave (the shop's own owner/admin) or remove (circle admin). Trade links already opened stay as they are. */
create function public.tc_remove(p_circle uuid, p_business uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
begin
  if not (public.is_platform_owner() or public.is_business_admin(p_business)) then raise exception 'not_allowed'; end if;
  update public.trade_circle_members set status = 'removed', decided_by = auth.uid(), decided_at = now()
   where circle_id = p_circle and business_id = p_business and status <> 'removed';
  if not found then raise exception 'not_found'; end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'trade_circle', p_circle, 'remove', '{}'::jsonb);
  return 'ok';
end $$;

create function public.tc_my(p_business uuid)
returns table(circle_id uuid, name text, area text, circle_status text, status text)
language sql stable security definer set search_path to 'public' as $$
  select c.id, c.name, c.area, c.status, m.status
  from public.trade_circle_members m join public.trade_circles c on c.id = m.circle_id
  where public.is_business_member(p_business) and m.business_id = p_business and m.status <> 'removed'
  order by c.name;
$$;

/** The other side of the circle for an ACTIVE member: shop names and my link with each. No licence, no phone. */
create function public.tc_partners(p_circle uuid, p_business uuid)
returns table(partner_id uuid, partner_name text, link_status text)
language sql stable security definer set search_path to 'public' as $$
  select o.business_id, b.legal_name, coalesce(l.status, 'none')
  from public.trade_circle_members me
  join public.trade_circles c on c.id = me.circle_id and c.status = 'active'
  join public.trade_circle_members o on o.circle_id = me.circle_id and o.status = 'active' and o.kind <> me.kind
  join public.businesses b on b.id = o.business_id
  left join public.distributor_chemist_links l
    on l.chemist_id = case when me.kind = 'chemist' then me.business_id else o.business_id end
   and l.distributor_id = case when me.kind = 'chemist' then o.business_id else me.business_id end
  where public.is_business_member(p_business) and me.circle_id = p_circle and me.business_id = p_business and me.status = 'active'
  order by b.legal_name;
$$;

/** Open the one-to-one trade link between two ACTIVE members of the same circle. A link the distributor side
 *  refused earlier (revoked) is never reopened from here. */
create function public.tc_connect(p_circle uuid, p_business uuid, p_partner uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare k1 text; k2 text; chem uuid; dist uuid; lid uuid; st text;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if not exists(select 1 from public.trade_circles where id = p_circle and status = 'active') then raise exception 'circle_not_found'; end if;
  select kind into k1 from public.trade_circle_members where circle_id = p_circle and business_id = p_business and status = 'active';
  select kind into k2 from public.trade_circle_members where circle_id = p_circle and business_id = p_partner and status = 'active';
  if k1 is null or k2 is null then raise exception 'not_member'; end if;
  if k1 = k2 then raise exception 'same_kind'; end if;
  if k1 = 'chemist' then chem := p_business; dist := p_partner; else chem := p_partner; dist := p_business; end if;
  select id, status into lid, st from public.distributor_chemist_links where distributor_id = dist and chemist_id = chem for update;
  if st = 'revoked' then raise exception 'blocked'; end if;
  if st = 'active' then return 'ok'; end if;
  if lid is null then
    insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values (dist, chem, 'active') returning id into lid;
  else
    update public.distributor_chemist_links set status = 'active' where id = lid;
  end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'trade_link', lid, 'circle_connect', jsonb_build_object('circle', p_circle));
  return 'ok';
end $$;

revoke all on function public.tc_create(text,text), public.tc_set_status(uuid,text), public.tc_list(),
  public.tc_request_join(uuid,uuid,text), public.tc_decide(uuid,uuid,boolean), public.tc_remove(uuid,uuid),
  public.tc_members(uuid), public.tc_my(uuid), public.tc_partners(uuid,uuid), public.tc_connect(uuid,uuid,uuid)
  from public, anon;
grant execute on function public.tc_create(text,text), public.tc_set_status(uuid,text), public.tc_list(),
  public.tc_request_join(uuid,uuid,text), public.tc_decide(uuid,uuid,boolean), public.tc_remove(uuid,uuid),
  public.tc_members(uuid), public.tc_my(uuid), public.tc_partners(uuid,uuid), public.tc_connect(uuid,uuid,uuid)
  to authenticated;
