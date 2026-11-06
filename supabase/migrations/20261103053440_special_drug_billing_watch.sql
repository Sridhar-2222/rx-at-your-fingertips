create table if not exists public.special_watch_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_name text not null check (char_length(product_name) between 2 and 120),
  category text not null check (category in ('schedule_h','schedule_h1','schedule_x','narcotic','other')),
  notes text check (notes is null or char_length(notes) <= 300),
  active boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (business_id, product_name)
);

create table if not exists public.special_watch_purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  item_id uuid not null references public.special_watch_items(id) on delete cascade,
  invoice_no text check (invoice_no is null or char_length(invoice_no) <= 60),
  supplier text check (supplier is null or char_length(supplier) <= 120),
  bought_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  qty_bought numeric not null check (qty_bought > 0 and qty_bought <= 100000),
  qty_billed numeric not null default 0 check (qty_billed >= 0),
  qty_returned numeric not null default 0 check (qty_returned >= 0),
  status text not null default 'open' check (status in ('open','settled')),
  last_reminded_at timestamptz,
  settled_at timestamptz,
  note text check (note is null or char_length(note) <= 300),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (qty_billed + qty_returned <= qty_bought)
);
create index if not exists special_watch_purchases_open on public.special_watch_purchases (business_id, status, bought_on);

alter table public.special_watch_items enable row level security;
alter table public.special_watch_purchases enable row level security;

create policy swi_member on public.special_watch_items for all to authenticated
  using (exists (select 1 from public.business_members m where m.business_id = special_watch_items.business_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.business_members m where m.business_id = special_watch_items.business_id and m.user_id = auth.uid()));
create policy swp_member on public.special_watch_purchases for all to authenticated
  using (exists (select 1 from public.business_members m where m.business_id = special_watch_purchases.business_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.business_members m where m.business_id = special_watch_purchases.business_id and m.user_id = auth.uid())
    and exists (select 1 from public.special_watch_items i where i.id = item_id and i.business_id = special_watch_purchases.business_id));

revoke all on public.special_watch_items, public.special_watch_purchases from anon;

-- open (not yet fully billed) purchases, with what is still unaccounted for
create or replace view public.special_watch_open with (security_invoker = true) as
select p.id, p.business_id, i.product_name, i.category, p.invoice_no, p.supplier, p.bought_on,
       p.qty_bought, p.qty_billed, p.qty_returned,
       p.qty_bought - p.qty_billed - p.qty_returned as qty_unaccounted,
       p.last_reminded_at
from public.special_watch_purchases p
join public.special_watch_items i on i.id = p.item_id
where p.status = 'open' and i.active;
grant select on public.special_watch_open to authenticated;
