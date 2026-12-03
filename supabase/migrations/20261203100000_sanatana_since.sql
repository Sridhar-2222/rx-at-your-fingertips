-- Sanatana AI membership count (issue #537): the screen shows "day N of 100" from the devotee's registration.
-- Read-only and additive: returns only the signed-in devotee's own registration time (temple_bot_users.created_at).
-- Same device-key sign-in as temple_space_do (temple_phone checks the key; only hashes are stored).
create or replace function public.temple_space_since(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); t timestamptz;
begin
  select created_at into t from public.temple_bot_users where phone_e164 = v;
  if t is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('since', t);
end $$;

revoke all on function public.temple_space_since(text) from public;
grant execute on function public.temple_space_since(text) to anon, authenticated, service_role;
