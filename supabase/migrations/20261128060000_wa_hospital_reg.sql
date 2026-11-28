-- Hospital step 1 (owner, 28 Nov 2026, docs/PLAN-HOSPITAL-WA.md): hospital staff register a patient from WhatsApp
-- with "REG Sridhar 55 Karimnagar 9876543210". Service role only; acts as the linked staff member (wa_act_as),
-- writes to that hospital's patient_register under its normal checks, returns a patient code (PA SRI 1).
alter table public.patient_register add column if not exists wa_code text
  check (wa_code is null or wa_code ~ '^PA [A-Z]{1,3}( [0-9]{1,4})?$');
create unique index if not exists patient_register_wa_code_uq on public.patient_register(business_id, wa_code) where wa_code is not null;

create or replace function public.wa_reg_patient(p_number text, p_name text, p_age int, p_place text, p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid; b record; base text; code text; n int := 1;
begin
  uid := public.wa_act_as(p_number);
  if uid is null then raise exception 'not_linked'; end if;
  select bu.id, bu.legal_name into b from public.business_members m join public.businesses bu on bu.id = m.business_id
   where m.user_id = uid and bu.kind in ('hospital','clinic') order by m.created_at limit 1;
  if b.id is null then raise exception 'not_hospital_staff'; end if;
  if coalesce(btrim(p_name),'') = '' then raise exception 'name_needed'; end if;
  base := 'PA ' || coalesce(nullif(left(upper(regexp_replace(p_name, '[^A-Za-z]', '', 'g')), 3), ''), 'X');
  code := base;
  while exists(select 1 from public.patient_register where business_id = b.id and wa_code = code) loop
    n := n + 1; code := base || ' ' || n;
  end loop;
  insert into public.patient_register(business_id, name, age, phone, note, wa_code, consent_by, created_by)
  values (b.id, btrim(p_name), p_age, nullif(btrim(p_phone),''),
          case when coalesce(btrim(p_place),'') = '' then null else 'Place: ' || btrim(p_place) end, code, uid, uid);
  return jsonb_build_object('code', code, 'hospital', b.legal_name);
end $$;
revoke execute on function public.wa_reg_patient(text, text, int, text, text) from public, anon, authenticated;
grant execute on function public.wa_reg_patient(text, text, int, text, text) to service_role;
