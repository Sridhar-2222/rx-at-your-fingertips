-- WhatsApp shops show the catalogue details (owner, 25 Nov 2026: "Yes make bot update", after 20261125183612).
-- bs_wa_shop also returns the Telugu name and about line; bs_wa_products also returns the Telugu name, colour,
-- fabric, size, brand, unit and note. Same rows and rules as before (active shop, active product, photo not
-- expired); only extra columns. Return types change, so each function is dropped and re-created in this one
-- transaction; still service-role only. Bot v13 ignores the extra columns, so it keeps working until v14 is deployed.

drop function if exists public.bs_wa_shop(text);
create function public.bs_wa_shop(p_word text)
returns table(id uuid, word text, name text, name_te text, about text, kind text, area text, owner_wa text)
language sql stable security definer set search_path = public as $$
  select s.id, s.word, s.name, s.name_te, s.about, s.kind, s.area, s.owner_wa from public.bs_shops s
  where s.word = upper(btrim(p_word)) and s.active;
$$;

drop function if exists public.bs_wa_products(uuid, text, integer);
create function public.bs_wa_products(p_shop uuid, p_section text, p_offset int)
returns table(id uuid, name text, name_te text, price_paise bigint, unit text, colour text, fabric text, size text,
              brand text, note text, wa_media_id text, photo_path text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.name_te, p.price_paise, p.unit, p.colour, p.fabric, p.size, p.brand, p.note, p.wa_media_id, p.photo_path
  from public.bs_products p join public.bs_shops s on s.id = p.shop_id and s.active
  where p.shop_id = p_shop and p.section = p_section and p.active
    and (p.wa_media_expires is null or p.wa_media_expires > now())
  order by p.created_at desc, p.id
  offset greatest(coalesce(p_offset, 0), 0) limit 5;
$$;

revoke execute on function public.bs_wa_shop(text) from public, anon, authenticated;
revoke execute on function public.bs_wa_products(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.bs_wa_shop(text) to service_role;
grant execute on function public.bs_wa_products(uuid, text, integer) to service_role;
