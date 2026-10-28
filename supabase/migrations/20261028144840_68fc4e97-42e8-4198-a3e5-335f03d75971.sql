ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_type text CHECK (account_type IN ('chemist','distributor','hospital','doctor','patient'));

ALTER TABLE public.businesses DROP CONSTRAINT businesses_kind_check;
ALTER TABLE public.businesses ADD CONSTRAINT businesses_kind_check CHECK (kind IN ('distributor','chemist','hospital','clinic'));
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS created_by uuid;

CREATE OR REPLACE FUNCTION public.create_my_workspace(p_kind text, p_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare me uuid := auth.uid(); nm text := btrim(coalesce(p_name,'')); new_id uuid;
begin
  if me is null then raise exception 'not_allowed'; end if;
  if p_kind not in ('chemist','distributor','hospital','clinic') then raise exception 'bad_kind'; end if;
  if length(nm) < 2 or length(nm) > 120 then raise exception 'bad_name'; end if;
  if exists (select 1 from public.businesses where lower(legal_name) = lower(nm)) then raise exception 'name_taken'; end if;
  if (select count(*) from public.business_members where user_id = me and role = 'owner') >= 3 then raise exception 'too_many'; end if;
  insert into public.businesses(kind, legal_name, created_by) values (p_kind, nm, me) returning id into new_id;
  insert into public.business_members(business_id, user_id, role) values (new_id, me, 'owner');
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (me, new_id, 'business', new_id, 'create_workspace', jsonb_build_object('kind', p_kind, 'name', nm));
  return new_id;
end $$;
REVOKE ALL ON FUNCTION public.create_my_workspace(text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_my_workspace(text,text) TO authenticated;