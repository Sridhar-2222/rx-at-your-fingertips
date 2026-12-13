-- Jobs split (owner, 12 Dec 2026): "నాకు పని కావాలి" stays the simple worker list; "ఉద్యోగం కావాలి" / "job కావాలి" open
-- Jobs (Qualified, Professional, Business opportunities) and ask one line about it, all inside WhatsApp. Additive.
-- NOT applied until the owner says so. Service role only, as before.
alter table public.pn_workers add column if not exists category text
  check (category is null or category in ('qualified', 'professional', 'business'));
alter table public.pn_workers add column if not exists detail text
  check (detail is null or char_length(detail) between 2 and 200);
do $$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'public.pn_workers'::regclass and contype = 'c'
    and pg_get_constraintdef(oid) like '%village_say%';
  if c is not null then execute format('alter table public.pn_workers drop constraint %I', c); end if;
end $$;
alter table public.pn_workers add constraint pn_workers_step_check
  check (step is null or step in ('work', 'work2', 'village', 'village_say', 'avail', 'detail'));

create or replace function public.pn_get_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('known', true, 'name', name, 'work', work, 'village', village,
       'has_loc', lat is not null, 'avail', avail, 'category', category, 'detail', detail,
       'step', case when step_until > now() then step end,
       'ready_today', ready_on = (now() at time zone 'Asia/Kolkata')::date,
       'no_work_today', no_work_on = (now() at time zone 'Asia/Kolkata')::date,
       'registered', work is not null and (village is not null or lat is not null) and avail is not null)
     from public.pn_workers where phone = p_phone),
    jsonb_build_object('known', false));
$$;

create or replace function public.pn_save_svc(p_phone text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_phone !~ '^[0-9]{6,15}$' then return jsonb_build_object('ok', false, 'reason', 'bad_phone'); end if;
  insert into public.pn_workers (phone) values (p_phone) on conflict (phone) do nothing;
  update public.pn_workers set
    name = case when p ? 'name' then nullif(left(btrim(p->>'name'), 60), '') else name end,
    work = case when p ? 'work' then p->>'work' else work end,
    village = case when p ? 'village' then p->>'village' else village end,
    lat = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    avail = case when p ? 'avail' then p->>'avail' else avail end,
    category = case when p ? 'category' then p->>'category' else category end,
    detail = case when p ? 'detail' then nullif(left(btrim(p->>'detail'), 200), '') else detail end,
    step = case when p ? 'step' then p->>'step' else step end,
    step_until = case when p ? 'step' then case when p->>'step' is null then null else now() + interval '10 minutes' end else step_until end,
    ready_on = case when p ? 'ready' then (now() at time zone 'Asia/Kolkata')::date else ready_on end,
    no_work_on = case when p ? 'no_work' then (now() at time zone 'Asia/Kolkata')::date else no_work_on end,
    updated_at = now()
  where phone = p_phone;
  return jsonb_build_object('ok', true);
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;
revoke all on function public.pn_get_svc(text), public.pn_save_svc(text, jsonb) from public, anon, authenticated;
grant execute on function public.pn_get_svc(text), public.pn_save_svc(text, jsonb) to service_role;
