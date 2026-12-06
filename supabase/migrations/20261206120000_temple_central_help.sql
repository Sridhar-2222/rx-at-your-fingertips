-- Sanatani launch gap (#537 "central complaint queue", #593): a Help message sent from a screen with no temple chosen
-- (temple_id null) had no reader; temple admins only list their own temple. Central editors (temple_space_editors)
-- now see and close every complaint here: no-temple ones first, then any temple's. Additive; temple_space_do unchanged.
-- The phone number is shown to central editors only, so they can reply on WhatsApp (same rule as temple admins).
-- Rollback: drop function if exists public.temple_central_help(text, text, jsonb);
create or replace function public.temple_central_help(p_token text, p_op text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); n int;
begin
  if v is null or not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.temple_space_editors e where e.phone_e164 = v) then raise exception 'not_editor'; end if;
  if p_op = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'topic', h.topic, 'body', h.body, 'status', h.status, 'at', h.created_at,
        'temple', h.temple_id, 'temple_name', t.name, 'name', coalesce(u.display_name, '—'), 'phone', h.by_phone)
        order by (h.status = 'open') desc, (h.temple_id is null) desc, h.created_at desc)
      from (select * from public.temple_space_help
            where coalesce((a->>'all')::boolean, false) or temple_id is null
            order by created_at desc limit 80) h
      left join public.temple_temples t on t.id = h.temple_id
      left join public.temple_bot_users u on u.phone_e164 = h.by_phone), '[]'::jsonb);
  end if;
  if p_op = 'set' then
    update public.temple_space_help set status = case when a->>'status' = 'open' then 'open' else 'done' end
      where id = (a->>'id')::uuid;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'not_found'; end if;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;
revoke all on function public.temple_central_help(text, text, jsonb) from public;
grant execute on function public.temple_central_help(text, text, jsonb) to anon, authenticated, service_role;
