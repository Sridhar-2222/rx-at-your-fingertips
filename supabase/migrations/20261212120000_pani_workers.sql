-- నాకు పని కావాలి: daily-work sign-up for workers without qualifications, all inside WhatsApp (owner, 12 Dec 2026).
-- Additive. NOT applied until the owner says "Apply migration". RLS ON, no client access; only the bot (service role)
-- calls the pn_*_svc functions. One row per WhatsApp number. No phone number is shown to anyone; no medicines, patients
-- or rides are stored here.

create table if not exists public.pn_workers (
  phone text primary key check (phone ~ '^[0-9]{6,15}$'),
  name text check (name is null or char_length(name) between 1 and 60),
  work text check (work is null or work in
    ('build','paint','carpenter','electric','plumb','farm','loading','house','cook','shop','any','other')),
  village text check (village is null or char_length(village) between 2 and 40),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  avail text check (avail is null or avail in ('today','tomorrow','daily')),
  -- the one question waiting for this number (null = none)
  step text check (step is null or step in ('work','work2','village','village_say','avail')),
  step_until timestamptz,
  ready_on date,
  no_work_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.pn_workers enable row level security;
revoke all on public.pn_workers from public, anon, authenticated;

create or replace function public.pn_get_svc(p_phone text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('known', true, 'name', name, 'work', work, 'village', village,
       'has_loc', lat is not null, 'avail', avail,
       'step', case when step_until > now() then step end,
       'ready_today', ready_on = (now() at time zone 'Asia/Kolkata')::date,
       'no_work_today', no_work_on = (now() at time zone 'Asia/Kolkata')::date,
       'registered', work is not null and (village is not null or lat is not null) and avail is not null)
     from public.pn_workers where phone = p_phone),
    jsonb_build_object('known', false));
$$;

-- Save the fields given in p (only known keys), and the waiting step (10 minutes). Bad values are refused by the CHECKs.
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
