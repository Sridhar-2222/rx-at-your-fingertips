create or replace function public.request_trade_link(p_chemist uuid, p_distributor uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare k text;
begin
  if not public.is_business_admin(p_chemist) then raise exception 'not_allowed'; end if;
  if (select kind from public.businesses where id = p_chemist) <> 'chemist' then raise exception 'not_chemist'; end if;
  select kind into k from public.businesses where id = p_distributor;
  if k is null or k <> 'distributor' then raise exception 'distributor_not_found'; end if;
  if exists(select 1 from public.distributor_chemist_links where distributor_id = p_distributor and chemist_id = p_chemist) then raise exception 'already_linked'; end if;
  insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values (p_distributor, p_chemist, 'pending');
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_chemist, 'trade_link', p_distributor, 'request', '{}'::jsonb);
  return 'ok';
end $$;

create or replace function public.respond_trade_link(p_link uuid, p_accept boolean)
returns text language plpgsql security definer set search_path to 'public' as $$
declare d uuid; st text;
begin
  select distributor_id, status into d, st from public.distributor_chemist_links where id = p_link;
  if d is null or not public.is_business_admin(d) then raise exception 'not_allowed'; end if;
  if st <> 'pending' then raise exception 'not_pending'; end if;
  update public.distributor_chemist_links set status = case when p_accept then 'active' else 'revoked' end where id = p_link;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), d, 'trade_link', p_link, case when p_accept then 'accept' else 'decline' end, '{}'::jsonb);
  return 'ok';
end $$;

create or replace function public.list_trade_links(p_business uuid)
returns table(link_id uuid, partner_id uuid, partner_name text, status text, i_am text, created_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select l.id, case when l.chemist_id = p_business then l.distributor_id else l.chemist_id end,
         b.legal_name, l.status, case when l.chemist_id = p_business then 'chemist' else 'distributor' end, l.created_at
  from public.distributor_chemist_links l
  join public.businesses b on b.id = case when l.chemist_id = p_business then l.distributor_id else l.chemist_id end
  where public.is_business_member(p_business) and (l.chemist_id = p_business or l.distributor_id = p_business)
  order by l.created_at desc;
$$;

create or replace function public.submit_order(p_chemist uuid, p_distributor uuid, p_request uuid, p_note text, p_items jsonb)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare oid uuid; it jsonb; nm text; q numeric; n int;
begin
  if not public.is_business_member(p_chemist) then raise exception 'not_allowed'; end if;
  if not public.is_active_trade_link(p_distributor, p_chemist) then raise exception 'not_linked'; end if;
  select id into oid from public.orders where chemist_id = p_chemist and client_request_id = p_request;
  if oid is not null then return oid; end if;
  n := coalesce(jsonb_array_length(p_items), 0);
  if n < 1 or n > 100 then raise exception 'bad_items'; end if;
  if length(coalesce(p_note,'')) > 500 then raise exception 'text_too_long'; end if;
  insert into public.orders(chemist_id, distributor_id, status, client_request_id, note)
  values (p_chemist, p_distributor, 'submitted', p_request, nullif(btrim(coalesce(p_note,'')),'')) returning id into oid;
  for it in select * from jsonb_array_elements(p_items) loop
    nm := btrim(coalesce(it->>'product_name',''));
    q := (it->>'qty')::numeric;
    if nm = '' or length(nm) > 200 then raise exception 'bad_name'; end if;
    if q is null or q <= 0 or q > 100000 then raise exception 'bad_qty'; end if;
    insert into public.order_items(order_id, product_name, requested_qty) values (oid, nm, q);
  end loop;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_chemist, 'order', oid, 'submit', jsonb_build_object('distributor', p_distributor, 'items', n));
  return oid;
end $$;

create or replace function public.respond_order(p_order uuid, p_reject boolean, p_items jsonb)
returns text language plpgsql security definer set search_path to 'public' as $$
declare d uuid; st text; it jsonb; req numeric; q numeric; tot int; full_n int; zero_n int; newst text;
begin
  select distributor_id, status into d, st from public.orders where id = p_order;
  if d is null or not public.is_business_member(d) then raise exception 'not_allowed'; end if;
  if st <> 'submitted' then raise exception 'already_answered'; end if;
  if p_reject then
    update public.order_items set confirmed_qty = 0 where order_id = p_order;
    newst := 'rejected';
  else
    for it in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
      select requested_qty into req from public.order_items where id = (it->>'id')::uuid and order_id = p_order;
      if req is null then raise exception 'bad_item'; end if;
      q := (it->>'confirmed_qty')::numeric;
      if q is null or q < 0 or q > req then raise exception 'bad_qty'; end if;
      update public.order_items set confirmed_qty = q where id = (it->>'id')::uuid;
    end loop;
    if exists(select 1 from public.order_items where order_id = p_order and confirmed_qty is null) then raise exception 'missing_items'; end if;
    select count(*), count(*) filter (where confirmed_qty = requested_qty), count(*) filter (where confirmed_qty = 0)
      into tot, full_n, zero_n from public.order_items where order_id = p_order;
    newst := case when full_n = tot then 'accepted' when zero_n = tot then 'rejected' else 'part_fulfilled' end;
  end if;
  update public.orders set status = newst, updated_at = now() where id = p_order;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), d, 'order', p_order, 'respond', jsonb_build_object('status', newst));
  return newst;
end $$;

revoke all on function public.request_trade_link(uuid,uuid), public.respond_trade_link(uuid,boolean), public.list_trade_links(uuid),
  public.submit_order(uuid,uuid,uuid,text,jsonb), public.respond_order(uuid,boolean,jsonb) from public, anon;
grant execute on function public.request_trade_link(uuid,uuid), public.respond_trade_link(uuid,boolean), public.list_trade_links(uuid),
  public.submit_order(uuid,uuid,uuid,text,jsonb), public.respond_order(uuid,boolean,jsonb) to authenticated;