create or replace function public.add_pilot_codes(p_name text, p_role text, p_logins int default 1)
returns table(code text, label text, workspace text) language plpgsql security invoker set search_path='' as $f$
declare
  letters text := regexp_replace(upper(coalesce(p_name,'')),'[^A-Z]','','g');
  n int; prefix text; i int; clash boolean; kind text;
begin
  if p_role not in ('chemist','distributor','patient','hospital','doctor') then raise exception 'bad_role'; end if;
  if p_logins < 1 or p_logins > 3 then raise exception 'logins_1_to_3'; end if;
  if length(letters) < 1 then raise exception 'name_needs_letters'; end if;
  kind := case p_role when 'doctor' then 'clinic' when 'patient' then null else p_role end;
  for n in least(3,length(letters))..length(letters) loop
    prefix := '';
    for i in 1..n loop prefix := prefix || (ascii(substr(letters,i,1)) - 64)::text; end loop;
    exit when length(prefix) + 1 > 8;
    select exists(select 1 from public.pilot_access_codes c where c.code in (select prefix || g::text from generate_series(1,p_logins) g)) into clash;
    if not clash then
      return query
        with ins as (
          insert into public.pilot_access_codes(code,label,account_type,workspace_kind,workspace_name,active)
          select prefix || g::text, p_name || ' (login ' || g || ')', p_role, kind,
                 case when kind is null then null else p_name || ' (Pilot)' || case when g>1 then ' ' || g else '' end end, true
          from generate_series(1,p_logins) g returning pilot_access_codes.code, pilot_access_codes.label, pilot_access_codes.workspace_name)
        select ins.code, ins.label, ins.workspace_name from ins order by ins.code;
      return;
    end if;
  end loop;
  raise exception 'no_unique_code_within_8_digits';
end $f$;
revoke all on function public.add_pilot_codes(text,text,int) from public,anon,authenticated;
grant execute on function public.add_pilot_codes(text,text,int) to service_role;
