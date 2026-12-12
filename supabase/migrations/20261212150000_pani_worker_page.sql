-- నాకు పని కావాలి, step 2 (owner, 12 Dec 2026): after the work type is chosen in WhatsApp, the worker opens /work/me
-- (signed in by the bot's one-time /go link) and gives contact number, name, area and live location there.
-- Additive. NOT applied until the owner says so. The page reaches ONLY the row of the WhatsApp number linked to the
-- signed-in account (wa_links); the table stays closed to clients. No phone number is shown to anyone else.

alter table public.pn_workers add column if not exists contact text
  check (contact is null or contact ~ '^[0-9+ -]{6,20}$');

create or replace function public.pn_mine()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when l.wa_number is null then jsonb_build_object('linked', false) else
    coalesce((select jsonb_build_object('linked', true, 'wa', l.wa_number, 'name', w.name, 'work', w.work,
        'contact', w.contact, 'village', w.village, 'has_loc', w.lat is not null, 'avail', w.avail)
      from public.pn_workers w where w.phone = l.wa_number),
      jsonb_build_object('linked', true, 'wa', l.wa_number)) end
  from (select (select wa_number from public.wa_links where user_id = auth.uid()) as wa_number) l;
$$;

create or replace function public.pn_save_mine(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_phone text;
begin
  select wa_number into v_phone from public.wa_links where user_id = auth.uid();
  if v_phone is null then return jsonb_build_object('ok', false, 'reason', 'not_linked'); end if;
  insert into public.pn_workers(phone) values (v_phone) on conflict (phone) do nothing;
  update public.pn_workers set
    name    = case when p ? 'name'    then nullif(btrim(p->>'name'), '')    else name end,
    contact = case when p ? 'contact' then nullif(btrim(p->>'contact'), '') else contact end,
    village = case when p ? 'village' then nullif(btrim(p->>'village'), '') else village end,
    lat     = case when p ? 'lat' then (p->>'lat')::double precision else lat end,
    lng     = case when p ? 'lng' then (p->>'lng')::double precision else lng end,
    avail   = case when p ? 'avail' then p->>'avail' else avail end,
    step = null, step_until = null, updated_at = now()
  where phone = v_phone;
  return jsonb_build_object('ok', true);
exception when check_violation or invalid_text_representation then
  return jsonb_build_object('ok', false, 'reason', 'bad_value');
end $$;

revoke all on function public.pn_mine() from public, anon;
revoke all on function public.pn_save_mine(jsonb) from public, anon;
grant execute on function public.pn_mine() to authenticated;
grant execute on function public.pn_save_mine(jsonb) to authenticated;
