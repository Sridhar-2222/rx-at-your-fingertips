-- Read bills saved to the shop's account (owner, 8 Dec 2026: "We will revive decision of 28 November and recreate
-- everything. Because it is all happening in app."; asked for "a provision for chemist to upload his data, purchase
-- data, sales bills data into a computer"). Until now the totals read from sale and purchase bill photos stayed on
-- one phone (localStorage). This keeps each read bill in the shop's account so it can be downloaded on a computer.
-- What is kept: bill number, date, supplier (purchase bills), total and the item lines the reader returned.
-- What is NOT kept: the photo, and any customer name, phone or address (the reader is told to ignore them).
-- Any member of the shop may save a read bill; only the shop's owner/admin can list, download or remove them.
-- Additive only: one new table and two functions. Nothing existing is altered. Stock is not touched.
-- Rollback: drop function public.save_read_bills(uuid,text,jsonb), public.delete_read_bill(uuid);
--   drop table public.read_bills;

create table public.read_bills (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('sale','purchase')),
  bill_no text check (bill_no is null or char_length(bill_no) <= 40),
  bill_date date,
  party text check (party is null or char_length(party) <= 80),
  total numeric(12,2) not null check (total >= 0 and total <= 99999999),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  unsure boolean not null default false,
  photo_taken timestamptz,
  dedupe_key text check (dedupe_key is null or char_length(dedupe_key) <= 120),
  created_by uuid not null,
  created_at timestamptz not null default now()
);
-- The same numbered bill (number + date + total) is kept once per shop and kind; bills with no number are always kept.
create unique index read_bills_dedupe_key on public.read_bills (business_id, kind, dedupe_key) where dedupe_key is not null;
create index read_bills_business_idx on public.read_bills (business_id, kind, bill_date);

alter table public.read_bills enable row level security;
revoke all on public.read_bills from public, anon, authenticated;
grant select on public.read_bills to authenticated;
create policy read_bills_admin_read on public.read_bills for select to authenticated
  using ((select public.is_business_admin(business_id)));

create function public.save_read_bills(p_business uuid, p_kind text, p_bills jsonb)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare b jsonb; it jsonb; clean jsonb; n int; saved int := 0; one int;
  v_no text; v_date date; v_party text; v_total numeric; v_taken timestamptz; v_key text;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if p_kind not in ('sale','purchase') then raise exception 'bad_kind'; end if;
  if p_bills is null or jsonb_typeof(p_bills) <> 'array' then raise exception 'bad_bills'; end if;
  n := jsonb_array_length(p_bills);
  if n < 1 or n > 200 then raise exception 'bad_bills'; end if;
  if (select count(*) from public.read_bills where business_id = p_business) + n > 50000 then raise exception 'too_many'; end if;
  for b in select * from jsonb_array_elements(p_bills) loop
    if jsonb_typeof(b) <> 'object' or jsonb_typeof(b->'total') <> 'number' then raise exception 'bad_bill'; end if;
    v_total := round((b->>'total')::numeric, 2);
    if v_total < 0 or v_total > 99999999 then raise exception 'bad_total'; end if;
    v_no := nullif(left(btrim(coalesce(b->>'bill_no', '')), 40), '');
    v_date := case when coalesce(b->>'bill_date', '') ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' then
      (select d from (select make_date(split_part(b->>'bill_date','-',1)::int, split_part(b->>'bill_date','-',2)::int, 1)
        + (split_part(b->>'bill_date','-',3)::int - 1) as d) s where to_char(d, 'YYYY-MM-DD') = b->>'bill_date') end;
    v_party := case when p_kind = 'purchase' then nullif(left(btrim(coalesce(b->>'party', '')), 80), '') end;
    v_taken := case when coalesce(b->>'photo_taken', '') ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$' then (b->>'photo_taken')::timestamptz end;
    -- keep only the three fields of each item line, at most 80 lines
    clean := '[]'::jsonb;
    if jsonb_typeof(b->'items') = 'array' then
      for it in select e from jsonb_array_elements(b->'items') with ordinality as x(e, i) where i <= 80 loop
        if jsonb_typeof(it) = 'object' then
          clean := clean || jsonb_build_array(jsonb_build_object(
            'name', nullif(left(btrim(coalesce(it->>'name', '')), 120), ''),
            'qty', case when jsonb_typeof(it->'qty') = 'number' then it->'qty' else 'null'::jsonb end,
            'amount', case when jsonb_typeof(it->'amount') = 'number' then it->'amount' else 'null'::jsonb end));
        end if;
      end loop;
    end if;
    v_key := case when v_no is not null then lower(v_no) || '|' || coalesce(v_date::text, '') || '|' || v_total::text end;
    insert into public.read_bills(business_id, kind, bill_no, bill_date, party, total, items, unsure, photo_taken, dedupe_key, created_by)
    values (p_business, p_kind, v_no, v_date, v_party, v_total, clean, coalesce((b->>'unsure')::boolean, false), v_taken, v_key, auth.uid())
    on conflict (business_id, kind, dedupe_key) where dedupe_key is not null do nothing;
    get diagnostics one = row_count;
    saved := saved + one;
  end loop;
  -- the log carries counts only, never item names
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'read_bills', null, 'save', jsonb_build_object('kind', p_kind, 'sent', n, 'saved', saved));
  return saved;
end $$;

create function public.delete_read_bill(p_id uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare biz uuid;
begin
  select business_id into biz from public.read_bills where id = p_id;
  if biz is null or not public.is_business_admin(biz) then raise exception 'not_allowed'; end if;
  delete from public.read_bills where id = p_id;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), biz, 'read_bills', p_id, 'delete', '{}'::jsonb);
  return 'ok';
end $$;

revoke all on function public.save_read_bills(uuid,text,jsonb), public.delete_read_bill(uuid) from public, anon;
grant execute on function public.save_read_bills(uuid,text,jsonb), public.delete_read_bill(uuid) to authenticated;
