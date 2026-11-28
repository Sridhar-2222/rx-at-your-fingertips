-- Owner screen for the WhatsApp bot (owner, 28 Nov 2026: "provide me a screen from where I can watch activity of the entire
-- activity on the bot"). bot_admin_activity() = platform owner only, read only. Shows counts and the latest bot events:
-- who (number), what kind of message, which part of the bot understood it (intent), what the bot sent back and whether it
-- was delivered. Message TEXT is never stored by the bot, so it is never shown. No fares, no PINs, no codes, no files.
-- Additive: 1 function, no table changes.
create or replace function public.bot_admin_activity()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  select jsonb_build_object(
    'at', now(),
    'in_24h',  (select count(*) from wa_events   where received_at > now() - interval '24 hours'),
    'out_24h', (select count(*) from wa_outbound where created_at  > now() - interval '24 hours'),
    'people_24h', (select count(distinct from_number) from wa_events where received_at > now() - interval '24 hours'),
    'people_total', (select count(*) from wa_contacts),
    'new_people_24h', (select count(*) from wa_contacts where created_at > now() - interval '24 hours'),
    'out_by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from wa_outbound
        where created_at > now() - interval '24 hours' group by status) s), '{}'::jsonb),
    'by_intent', coalesce((select jsonb_agg(jsonb_build_object('intent', intent, 'n', n) order by n desc) from (
        select coalesce(intent, kind) as intent, count(*) n from wa_events where received_at > now() - interval '24 hours'
        group by 1 order by 2 desc limit 15) i), '[]'::jsonb),
    'errors_24h', (select count(*) from wa_events where processing_error is not null and received_at > now() - interval '24 hours'),
    'autos', jsonb_build_object(
      'rides_24h', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from ride_requests
          where created_at > now() - interval '24 hours' group by status) a), '{}'::jsonb),
      'drivers_available', (select count(*) from drivers where active and status = 'AVAILABLE'),
      'drivers_busy', (select count(*) from drivers where active and status = 'BUSY')),
    'shops', jsonb_build_object(
      'requests_24h', (select count(*) from bs_requests where created_at > now() - interval '24 hours'),
      'new_requests', (select count(*) from bs_requests where status = 'new')),
    'recent', coalesce((select jsonb_agg(t.x order by (t.x->>'at') desc) from (
        select e.x from (select jsonb_build_object('dir', 'in', 'who', from_number, 'kind', kind, 'intent', intent, 'status',
                 case when processing_error is not null then 'error' when processed_at is null then 'waiting' else 'ok' end,
                 'at', received_at) x from wa_events order by received_at desc limit 60) e
        union all
        select o.x from (select jsonb_build_object('dir', 'out', 'who', to_number, 'kind', kind, 'intent', null, 'status', status,
                 'at', created_at) x from wa_outbound order by created_at desc limit 60) o) t), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.bot_admin_activity() from public, anon;
grant execute on function public.bot_admin_activity() to authenticated;
