begin;
-- Private drafts only. Publication needs a separate reviewed release.
create table public.bon_profiles (
 id uuid primary key, business_id uuid not null unique references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120),
 description text not null default '' check(length(description)<=600),
 location text not null default '' check(length(location)<=300),
 phone text not null default '' check(phone ~ '^[+0-9 ()-]{0,25}$'),
 opening_hours text not null default '' check(length(opening_hours)<=200),
 check(id=business_id)
);
create table public.bon_catalogue (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120),
 kind text not null check(kind in ('product','service')),
 description text not null default '' check(length(description)<=300),
 price_paise bigint not null check(price_paise between 0 and 1000000000),
 created_at timestamptz not null default now()
);
create index bon_catalogue_tenant_idx on public.bon_catalogue(business_id,id);
do $$ declare t text; begin
 foreach t in array array['bon_profiles','bon_catalogue'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert on public.%I to authenticated',t);
 execute format('create policy tenant_read on public.%I for select to authenticated using(bon_private.allowed(business_id,''read''))',t);
 execute format('create policy owner_admin_insert on public.%I for insert to authenticated with check(bon_private.allowed(business_id,''staff''))',t);
 execute format('create trigger audit_insert after insert on public.%I for each row execute function bon_private.audit()',t);
 end loop;
end $$;
grant update(name,description,location,phone,opening_hours) on public.bon_profiles to authenticated;
create policy owner_admin_update on public.bon_profiles for update to authenticated
 using(bon_private.allowed(business_id,'staff')) with check(bon_private.allowed(business_id,'staff'));
create trigger audit_update after update on public.bon_profiles for each row execute function bon_private.audit();
commit;
