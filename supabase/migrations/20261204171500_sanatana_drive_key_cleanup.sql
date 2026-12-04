-- The token key is now derived inside the Edge Function, so the Vault helper from 20261204160000 is not needed.
-- (PostgREST answered 404 for that helper on the live project; the function never obtained a key from it.)
-- NOT LIVE yet: Supabase asks the owner to confirm this one because it deletes a row.
drop function if exists public.sanatana_drive_token_key();
do $$
begin
  if to_regclass('vault.secrets') is not null then
    execute 'delete from vault.secrets where name = ''sanatana_drive_token_key''';
  end if;
end $$;
