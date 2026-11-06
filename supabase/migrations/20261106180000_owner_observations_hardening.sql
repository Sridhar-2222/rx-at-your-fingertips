-- Owner-observation integrity hardening.
-- The register may be edited by a platform owner, but authorship is immutable.
create or replace function public.prevent_owner_observation_author_change()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'owner_observations.created_by is immutable';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_owner_observation_author_change() from public, anon, authenticated;

drop trigger if exists owner_observations_author_immutable on public.owner_observations;
create trigger owner_observations_author_immutable
before update on public.owner_observations
for each row execute function public.prevent_owner_observation_author_change();
