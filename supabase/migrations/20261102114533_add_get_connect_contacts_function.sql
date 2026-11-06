create or replace function public.get_connect_contacts(p_search text default null, p_limit int default 100)
returns table (contact_group text, contact_id text, name text, district text, phone text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with me as (select auth.uid() as uid),
  c as (
    select 0 as ord, 'shop'::text as contact_group, b.id::text as contact_id, b.legal_name::text as name,
           null::text as district, b.phone_e164::text as phone
    from me
    join public.patient_shop_links s on s.patient_id = me.uid and s.status = 'active' and s.consent_at is not null
    join public.businesses b on b.id = s.business_id
    union all
    select 1, 'distributor', b.id::text, b.legal_name, null, b.phone_e164
    from me
    join public.business_members m on m.user_id = me.uid
    join public.distributor_chemist_links l on l.chemist_id = m.business_id and l.status in ('active','accepted')
    join public.businesses b on b.id = l.distributor_id
    union all
    select 2, 'chemist', b.id::text, b.legal_name, null, b.phone_e164
    from me
    join public.business_members m on m.user_id = me.uid
    join public.distributor_chemist_links l on l.distributor_id = m.business_id and l.status in ('active','accepted')
    join public.businesses b on b.id = l.chemist_id
    union all
    select 3, 'patient', p.user_id::text, coalesce(nullif(p.full_name, ''), 'Patient'), null, p.phone
    from me
    join public.business_members m on m.user_id = me.uid
    join public.patient_shop_links s on s.business_id = m.business_id and s.status = 'active' and s.consent_at is not null
    join public.profiles p on p.user_id = s.patient_id
    union all
    select 4, 'hospital', d.id::text, d.hospital_name, d.district, d.contact_number
    from me, public.telangana_healthcare_directory d
    where me.uid is not null
    union all
    select 5, l.kind, l.id::text, l.name, l.district, l.phone
    from me, public.care_listings l
    where me.uid is not null and l.active
  )
  select contact_group, contact_id, name, district, phone
  from c
  where phone is not null and btrim(phone) <> ''
    and (p_search is null or p_search = ''
         or name ilike '%' || p_search || '%'
         or coalesce(district, '') ilike '%' || p_search || '%')
  order by ord, name
  limit least(greatest(coalesce(p_limit, 100), 1), 300)
$$;

revoke all on function public.get_connect_contacts(text, int) from public, anon;
grant execute on function public.get_connect_contacts(text, int) to authenticated;
