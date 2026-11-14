-- Voice assistant read-only reports (owner request 14 Nov 2026).
-- SECURITY INVOKER: every read goes through existing RLS (is_business_member).
-- Numbers come only from these SQL functions, never from AI.

create or replace function public.voice_expiry_summary(p_business uuid)
returns table(segment text, sort_order int, products bigint, pcs numeric, mrp_value numeric, unknown_value_rows bigint)
language sql stable security invoker set search_path = public as $$
  with s as (
    select e.product_name, coalesce(e.quantity,0) q, e.mrp,
      case
        when e.expiry_date is null then 'Unknown expiry'
        when e.expiry_date < (now() at time zone 'Asia/Kolkata')::date then 'Expired'
        when e.expiry_date <= ((now() at time zone 'Asia/Kolkata')::date + interval '3 months') then '0-3 months'
        when e.expiry_date <= ((now() at time zone 'Asia/Kolkata')::date + interval '6 months') then '3-6 months'
        when e.expiry_date <= ((now() at time zone 'Asia/Kolkata')::date + interval '12 months') then '6-12 months'
        when e.expiry_date <= ((now() at time zone 'Asia/Kolkata')::date + interval '24 months') then '1-2 years'
        else 'Over 2 years' end seg
    from shop_stock_entries e
    where e.business_id = p_business and coalesce(e.quantity,0) > 0
  )
  select seg,
    case seg when 'Expired' then 1 when '0-3 months' then 2 when '3-6 months' then 3
      when '6-12 months' then 4 when '1-2 years' then 5 when 'Over 2 years' then 6 else 7 end,
    count(distinct lower(product_name)), sum(q),
    round(coalesce(sum(q*mrp) filter (where mrp is not null),0),2),
    count(*) filter (where mrp is null)
  from s group by seg order by 2;
$$;

create or replace function public.voice_expiry_by_month(p_business uuid)
returns table(expiry_month date, products bigint, pcs numeric, mrp_value numeric)
language sql stable security invoker set search_path = public as $$
  select date_trunc('month', e.expiry_date)::date, count(distinct lower(e.product_name)),
    sum(e.quantity), round(coalesce(sum(e.quantity*e.mrp) filter (where e.mrp is not null),0),2)
  from shop_stock_entries e
  where e.business_id = p_business and coalesce(e.quantity,0) > 0 and e.expiry_date is not null
  group by 1 order by 1;
$$;

create or replace function public.voice_product_stock(p_business uuid, p_name text)
returns table(product_name text, pack text, batch text, expiry_date date, quantity numeric, mrp numeric, bin text)
language sql stable security invoker set search_path = public as $$
  select e.product_name, e.pack, e.batch, e.expiry_date, e.quantity, e.mrp, e.bin
  from shop_stock_entries e
  where e.business_id = p_business and length(trim(coalesce(p_name,''))) >= 2
    and e.product_name ilike '%' || replace(replace(trim(p_name),'%',''),'_','') || '%'
  order by e.product_name, e.expiry_date nulls last limit 30;
$$;

create or replace function public.voice_movement_totals(p_business uuid, p_from date, p_to date)
returns table(kind text, lines bigint, pcs numeric, value numeric, unknown_rate_lines bigint)
language sql stable security invoker set search_path = public as $$
  select m.kind, count(*), sum(abs(m.qty)),
    round(coalesce(sum(abs(m.qty)*m.rate) filter (where m.rate is not null),0),2),
    count(*) filter (where m.rate is null)
  from stock_movements m
  where m.business_id = p_business and m.kind in ('purchase','sale')
    and m.moved_on between p_from and p_to
  group by m.kind order by m.kind;
$$;

revoke all on function public.voice_expiry_summary(uuid), public.voice_expiry_by_month(uuid),
  public.voice_product_stock(uuid,text), public.voice_movement_totals(uuid,date,date) from public, anon;
grant execute on function public.voice_expiry_summary(uuid), public.voice_expiry_by_month(uuid),
  public.voice_product_stock(uuid,text), public.voice_movement_totals(uuid,date,date) to authenticated;
