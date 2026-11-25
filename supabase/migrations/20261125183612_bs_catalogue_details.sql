-- BharoSearch catalogue details (owner, 25 Nov 2026: "attribute catalogs, names on the screens" → product details,
-- shop name on screens, Telugu + English names, a Fingertip credit, forwardable and editable). Additive only.
-- Shops: Telugu name and a short "about" line (owners already edit name/area/phone; the guard still keeps word,
-- owner and on/off admin-only). Products: Telugu name, size, brand, unit ("per 1 kg / metre / night").
-- The medicine check now reads every text field, so a medicine can't slip in through a new field.

alter table public.bs_shops add column if not exists name_te text;
alter table public.bs_shops add column if not exists about text;
alter table public.bs_shops drop constraint if exists bs_shops_name_te_check;
alter table public.bs_shops add constraint bs_shops_name_te_check check (name_te is null or char_length(name_te) between 2 and 60);
alter table public.bs_shops drop constraint if exists bs_shops_about_check;
alter table public.bs_shops add constraint bs_shops_about_check check (about is null or char_length(about) <= 200);

alter table public.bs_products add column if not exists name_te text;
alter table public.bs_products add column if not exists size text;
alter table public.bs_products add column if not exists brand text;
alter table public.bs_products add column if not exists unit text;
alter table public.bs_products drop constraint if exists bs_products_name_te_check;
alter table public.bs_products add constraint bs_products_name_te_check check (name_te is null or char_length(name_te) between 2 and 80);
alter table public.bs_products drop constraint if exists bs_products_size_check;
alter table public.bs_products add constraint bs_products_size_check check (size is null or char_length(size) <= 30);
alter table public.bs_products drop constraint if exists bs_products_brand_check;
alter table public.bs_products add constraint bs_products_brand_check check (brand is null or char_length(brand) <= 40);
alter table public.bs_products drop constraint if exists bs_products_unit_check;
alter table public.bs_products add constraint bs_products_unit_check check (unit is null or char_length(unit) <= 20);

create or replace function public.bs_no_medicine() returns trigger language plpgsql set search_path = public as $$
declare t text := lower(concat_ws(' ', new.name, new.name_te, new.section, new.note, new.fabric, new.colour, new.size, new.brand, new.unit));
begin
  if t ~ '(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\m[0-9]+ ?mg\M|\mmg\M|prescription|\mrx\M|drug)'
     or t ~ '(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)' then
    raise exception 'medicine_not_allowed';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.bs_no_medicine() from public, anon, authenticated;
