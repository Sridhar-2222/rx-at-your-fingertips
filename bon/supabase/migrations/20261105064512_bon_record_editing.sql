begin;
alter table public.bon_contacts add column version integer not null default 1 check(version>0);
alter table public.bon_products add column version integer not null default 1 check(version>0);
-- Grant only editable fields; business identity and record IDs remain immutable.
grant update(name,kind,email,phone,notes,version) on public.bon_contacts to authenticated;
grant update(name,sku,unit,price_paise,version) on public.bon_products to authenticated;
create policy tenant_update on public.bon_contacts for update to authenticated
 using(bon_private.allowed(business_id,'crm')) with check(bon_private.allowed(business_id,'crm'));
create policy tenant_update on public.bon_products for update to authenticated
 using(bon_private.allowed(business_id,'inventory')) with check(bon_private.allowed(business_id,'inventory'));
create function bon_private.check_record_version() returns trigger language plpgsql security invoker set search_path='' as $$
 begin
 if new.version<>old.version+1 then raise exception 'Reload the record before editing' using errcode='40001'; end if;
 return new;
 end $$;
revoke all on function bon_private.check_record_version() from public;
create trigger version_update before update on public.bon_contacts for each row execute function bon_private.check_record_version();
create trigger version_update before update on public.bon_products for each row execute function bon_private.check_record_version();
create trigger audit_update after update on public.bon_contacts for each row execute function bon_private.audit();
create trigger audit_update after update on public.bon_products for each row execute function bon_private.audit();
commit;
