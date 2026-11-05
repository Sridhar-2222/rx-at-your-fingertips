begin;
-- BON only: apply to an independent project. No Rx tables or buckets are referenced.
create schema bon_private;
revoke all on schema bon_private from public;
grant usage on schema bon_private to authenticated;

create table public.bon_businesses (
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 2 and 120),
 industry text not null check(industry in ('Healthcare','Hotels','Furniture & interiors','Construction materials','Manufacturing','Trading','Supermarkets','Restaurants','Automobile dealerships','Education','Logistics','Professional services')),
 gstin text not null default '' check(gstin = '' or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
 created_at timestamptz not null default now()
);
create table public.bon_departments (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120), created_at timestamptz not null default now(),
 unique(business_id,id), unique(business_id,name)
);
create table public.bon_members (
 business_id uuid not null references public.bon_businesses, user_id uuid not null references auth.users,
 role text not null check(role in ('owner','admin','manager','accountant','staff','viewer')),
 department_id uuid, created_at timestamptz not null default now(), primary key(business_id,user_id),
 foreign key(business_id,department_id) references public.bon_departments(business_id,id)
);
create index bon_member_user on public.bon_members(user_id,business_id);
create table public.bon_contacts (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120), kind text not null check(kind in ('customer','supplier','both')),
 email text not null default '' check(length(email)<=254), phone text not null default '' check(length(phone)<=25),
 notes text not null default '' check(length(notes)<=300), created_at timestamptz not null default now(), unique(business_id,id)
);
create table public.bon_products (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120), sku text not null check(length(trim(sku)) between 1 and 60),
 unit text not null check(length(trim(unit)) between 1 and 20), price_paise bigint not null check(price_paise between 0 and 1000000000),
 created_at timestamptz not null default now(), unique(business_id,id), unique(business_id,sku)
);
create table public.bon_warehouses (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 name text not null check(length(trim(name)) between 2 and 120), address text not null default '' check(length(address)<=300),
 created_at timestamptz not null default now(), unique(business_id,id), unique(business_id,name)
);
create table public.bon_stock_balances (
 business_id uuid not null, product_id uuid not null, warehouse_id uuid not null,
 quantity numeric(18,3) not null default 0 check(quantity>=0),
 primary key(business_id,product_id,warehouse_id),
 foreign key(business_id,product_id) references public.bon_products(business_id,id),
 foreign key(business_id,warehouse_id) references public.bon_warehouses(business_id,id)
);
create table public.bon_stock_movements (
 id uuid primary key default gen_random_uuid(), business_id uuid not null,
 product_id uuid not null, warehouse_id uuid not null, quantity numeric(18,3) not null check(quantity<>0 and abs(quantity)<=1000000),
 reason text not null check(length(trim(reason)) between 3 and 300), request_id uuid not null,
 created_by uuid not null references auth.users, created_at timestamptz not null default now(),
 unique(business_id,request_id),
 foreign key(business_id,product_id) references public.bon_products(business_id,id),
 foreign key(business_id,warehouse_id) references public.bon_warehouses(business_id,id)
);
create table public.bon_orders (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 contact_id uuid not null, kind text not null check(kind in ('quotation','sale','purchase')),
 reference text not null check(length(trim(reference)) between 1 and 80),
 total_paise bigint not null check(total_paise between 0 and 1000000000),
 status text not null default 'draft' check(status='draft'), notes text not null default '' check(length(notes)<=300),
 created_at timestamptz not null default now(), unique(business_id,reference),
 foreign key(business_id,contact_id) references public.bon_contacts(business_id,id)
);
create table public.bon_expenses (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 description text not null check(length(trim(description)) between 2 and 120), category text not null check(length(trim(category)) between 1 and 60),
 amount_paise bigint not null check(amount_paise between 1 and 1000000000), incurred_on date not null,
 created_at timestamptz not null default now()
);
create table public.bon_documents (
 id uuid primary key, business_id uuid not null references public.bon_businesses, contact_id uuid,
 name text not null check(length(name) between 1 and 180), kind text not null check(kind in ('invoice','receipt','warranty','other')),
 object_path text not null unique, mime_type text not null check(mime_type in ('application/pdf','image/jpeg','image/png')),
 size_bytes integer not null check(size_bytes between 1 and 10485760),
 created_at timestamptz not null default now(),
 foreign key(business_id,contact_id) references public.bon_contacts(business_id,id),
 check(object_path = business_id::text || '/' || id::text)
);
create table public.bon_audit_events (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.bon_businesses,
 actor_id uuid not null references auth.users, action text not null, entity_id text not null,
 created_at timestamptz not null default now()
);

-- Live membership, not user-editable JWT metadata. Non-exposed helper avoids recursive RLS.
create function bon_private.allowed(b uuid, p text) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false) and exists(
 select 1 from public.bon_members m where m.business_id=b and m.user_id=auth.uid() and (
 (p='read') or (p='staff' and m.role in ('owner','admin')) or
 (p='finance' and m.role in ('owner','admin','accountant')) or
 (p='inventory' and m.role in ('owner','admin','manager')) or
 (p in ('crm','sales') and m.role in ('owner','admin','manager','staff'))))
$$;
revoke all on function bon_private.allowed(uuid,text) from public;
grant execute on function bon_private.allowed(uuid,text) to authenticated;

create function bon_private.audit() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.bon_audit_events(business_id,actor_id,action,entity_id)
 values(new.business_id,auth.uid(),tg_table_name||':'||tg_op,new.id::text);
 return new;
 end $$;
revoke all on function bon_private.audit() from public;

do $$ declare t text; p text; begin
 foreach t in array array['bon_businesses','bon_members','bon_departments','bon_contacts','bon_products','bon_warehouses','bon_stock_balances','bon_stock_movements','bon_orders','bon_expenses','bon_documents','bon_audit_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 if t='bon_businesses' then
 execute format('create policy tenant_read on public.%I for select to authenticated using (bon_private.allowed(id,''read''))',t);
 else
 execute format('create policy tenant_read on public.%I for select to authenticated using (bon_private.allowed(business_id,%L))',t,case when t='bon_expenses' then 'finance' when t='bon_audit_events' then 'staff' else 'read' end);
 execute format('create index %I on public.%I(business_id)',t||'_tenant_idx',t);
 end if;
 end loop;
 foreach t in array array['bon_departments','bon_contacts','bon_products','bon_warehouses','bon_orders','bon_expenses','bon_documents'] loop
 p:=case t when 'bon_departments' then 'staff' when 'bon_contacts' then 'crm' when 'bon_products' then 'inventory' when 'bon_warehouses' then 'inventory' when 'bon_orders' then 'sales' when 'bon_expenses' then 'finance' else 'crm' end;
 execute format('grant insert on public.%I to authenticated',t);
 execute format('create policy tenant_insert on public.%I for insert to authenticated with check(bon_private.allowed(business_id,%L))',t,p);
 execute format('create trigger audit_insert after insert on public.%I for each row execute function bon_private.audit()',t);
 end loop;
end $$;

create function bon_private.register_business(n text,i text,g text) returns uuid language plpgsql security definer set search_path='' as $$
 declare b uuid; begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Sign in required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 if (select count(*) from public.bon_members where user_id=auth.uid() and role='owner')>=20 then raise exception 'Business limit reached'; end if;
 insert into public.bon_businesses(name,industry,gstin) values(trim(n),i,upper(trim(g))) returning id into b;
 insert into public.bon_members(business_id,user_id,role) values(b,auth.uid(),'owner');
 insert into public.bon_audit_events(business_id,actor_id,action,entity_id) values(b,auth.uid(),'business:created',b::text);
 return b;
 end $$;
create function public.bon_register_business(n text,i text,g text default '') returns uuid language sql security invoker set search_path='' as $$ select bon_private.register_business(n,i,g) $$;

create function bon_private.set_member(b uuid,u uuid,r text,d uuid) returns void language plpgsql security definer set search_path='' as $$
 declare caller_role text; existing_role text; begin
 -- Serialize membership changes and refuse changing/removing the sole owner.
 perform 1 from public.bon_businesses where id=b for update;
 if not bon_private.allowed(b,'staff') then raise exception 'Permission denied' using errcode='42501'; end if;
 select role into caller_role from public.bon_members where business_id=b and user_id=auth.uid();
 select role into existing_role from public.bon_members where business_id=b and user_id=u;
 if existing_role='owner' or r='owner' or (caller_role='admin' and (r='admin' or existing_role='admin')) then raise exception 'Owner required; ownership changes are not supported' using errcode='42501'; end if;
 if r not in ('admin','manager','accountant','staff','viewer') then raise exception 'Invalid role'; end if;
 if not exists(select 1 from auth.users where id=u and coalesce(is_anonymous,false)=false) then raise exception 'Registered BON user required'; end if;
 insert into public.bon_members(business_id,user_id,role,department_id) values(b,u,r,d)
 on conflict(business_id,user_id) do update set role=excluded.role,department_id=excluded.department_id;
 insert into public.bon_audit_events(business_id,actor_id,action,entity_id) values(b,auth.uid(),'member:set',u::text);
 end $$;
create function public.bon_set_member(b uuid,u uuid,r text,d uuid default null) returns void language sql security invoker set search_path='' as $$ select bon_private.set_member(b,u,r,d) $$;

create function bon_private.remove_member(b uuid,u uuid) returns void language plpgsql security definer set search_path='' as $$
 declare target_role text; caller_role text; begin
 perform 1 from public.bon_businesses where id=b for update;
 if not bon_private.allowed(b,'staff') then raise exception 'Permission denied' using errcode='42501'; end if;
 select role into target_role from public.bon_members where business_id=b and user_id=u;
 select role into caller_role from public.bon_members where business_id=b and user_id=auth.uid();
 if target_role='owner' or (target_role='admin' and caller_role<>'owner') then raise exception 'Cannot remove this member' using errcode='42501'; end if;
 delete from public.bon_members where business_id=b and user_id=u;
 insert into public.bon_audit_events(business_id,actor_id,action,entity_id) values(b,auth.uid(),'member:removed',u::text);
 end $$;
create function public.bon_remove_member(b uuid,u uuid) returns void language sql security invoker set search_path='' as $$ select bon_private.remove_member(b,u) $$;

create function bon_private.move_stock(b uuid,p uuid,w uuid,q numeric,n text,k uuid) returns uuid language plpgsql security definer set search_path='' as $$
 declare prior public.bon_stock_movements; result uuid; begin
 if not bon_private.allowed(b,'inventory') then raise exception 'Permission denied' using errcode='42501'; end if;
 if q is null or q=0 or abs(q)>1000000 or q<>round(q,3) or k is null then raise exception 'Invalid quantity or request'; end if;
 -- Request-level lock prevents retries applying twice, even across products.
 perform pg_advisory_xact_lock(hashtextextended(b::text||k::text,2));
 select * into prior from public.bon_stock_movements where business_id=b and request_id=k;
 if found then
 if prior.product_id<>p or prior.warehouse_id<>w or prior.quantity<>q or prior.reason<>n then raise exception 'Request already used for another movement'; end if;
 return prior.id;
 end if;
 insert into public.bon_stock_balances(business_id,product_id,warehouse_id,quantity) values(b,p,w,0) on conflict do nothing;
 update public.bon_stock_balances set quantity=quantity+q where business_id=b and product_id=p and warehouse_id=w;
 insert into public.bon_stock_movements(business_id,product_id,warehouse_id,quantity,reason,request_id,created_by)
 values(b,p,w,q,n,k,auth.uid()) returning id into result;
 insert into public.bon_audit_events(business_id,actor_id,action,entity_id) values(b,auth.uid(),'stock:moved',result::text);
 return result;
 end $$;
create function public.bon_move_stock(b uuid,p uuid,w uuid,q numeric,n text,k uuid) returns uuid language sql security invoker set search_path='' as $$ select bon_private.move_stock(b,p,w,q,n,k) $$;

create function public.bon_dashboard(b uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('contacts',(select count(*) from public.bon_contacts where business_id=b),
 'products',(select count(*) from public.bon_products where business_id=b),
 'orders',(select count(*) from public.bon_orders where business_id=b),
 'expenses_paise',case when bon_private.allowed(b,'finance') then (select coalesce(sum(amount_paise),0) from public.bon_expenses where business_id=b) else null end)
 where bon_private.allowed(b,'read')
$$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='bon_private' and p.proname<>'audit' loop
 execute format('revoke all on function %s from public',f.sig);
 execute format('grant execute on function %s to authenticated',f.sig);
 end loop;
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='public' and p.proname like 'bon_%' loop
 execute format('revoke all on function %s from public,anon',f.sig);
 execute format('grant execute on function %s to authenticated',f.sig);
 end loop;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('bon-vault','bon-vault',false,10485760,array['application/pdf','image/jpeg','image/png']);
create policy bon_vault_read on storage.objects for select to authenticated using (
 bucket_id='bon-vault' and exists(select 1 from public.bon_documents d where d.object_path=storage.objects.name and bon_private.allowed(d.business_id,'read'))
);
-- Safe UUID parsing: invalid names yield false rather than throwing cast errors.
create function bon_private.vault_write(path text) returns boolean language plpgsql stable security invoker set search_path='' as $$
 declare b uuid; d uuid; begin
 if array_length(string_to_array(path,'/'),1)<>2 then return false; end if;
 b:=split_part(path,'/',1)::uuid; d:=split_part(path,'/',2)::uuid;
 return bon_private.allowed(b,'crm') and not exists(select 1 from public.bon_documents where id=d);
 exception when invalid_text_representation then return false;
 end $$;
revoke all on function bon_private.vault_write(text) from public;
grant execute on function bon_private.vault_write(text) to authenticated;
create policy bon_vault_insert on storage.objects for insert to authenticated with check(bucket_id='bon-vault' and bon_private.vault_write(name));
-- No replace/delete grants: records and associated files are immutable in the foundation.
commit;
