-- Fingertip Seva open catalog (owner, 23 Nov 2026: "If someone wants to post a job for hospital, it should be allowed.
-- Someone who wants to be a supplier for provisions… Someone wants to give services which are not in the catalog,
-- can do it. Someone wants also get it done."). Adds kinds Supply and Anything else, a Hospital staff job, and lets any
-- member add their own item to any kind (they are listed on their side at once). Own items show in the catalog only
-- while someone is listed on them. Rule 00: medicine words refused (English + Telugu), max 10 own items per person.

alter table public.seva_items add column if not exists created_by uuid references public.seva_members(id) on delete set null;

insert into public.seva_kinds (id, icon, en, te, a_en, a_te, b_en, b_te, sort) values
  ('supply', '📦', 'Supply', 'సరఫరా', 'I supply', 'నేను సరఫరా చేస్తాను', 'I need supplies', 'నాకు సరుకు కావాలి', 50),
  ('anything', '✨', 'Anything else', 'ఇంకేదైనా', 'I offer', 'నేను ఇస్తాను', 'I need', 'నాకు కావాలి', 90)
on conflict (id) do nothing;

insert into public.seva_items (kind, id, icon, en, te, sort) values
  ('jobs','hospital','🏥','Hospital staff','ఆసుపత్రి సిబ్బంది',10),
  ('supply','provisions','🛒','Provisions','కిరాణా',1), ('supply','vegetables','🥕','Vegetables','కూరగాయలు',2),
  ('supply','milk','🥛','Milk','పాలు',3), ('supply','water','💧','Water cans','నీటి డబ్బాలు',4),
  ('supply','gas','🔥','Gas','గ్యాస్',5), ('supply','building','🧱','Building material','నిర్మాణ సామగ్రి',6),
  ('supply','other','➕','Other','ఇతర',99), ('anything','other','➕','Other','ఇతర',99)
on conflict do nothing;

create or replace function public.seva_bad_words(p text) returns boolean
language sql immutable set search_path = public as $$
  select lower(coalesce(p, '')) ~ '(medic|pharma|drug|tablet|capsule|syrup|injection|మందు|మాత్ర|టాబ్లెట్|ఫార్మ|ఇంజెక్షన్|సిరప్)';
$$;

-- Add my own item to a kind and list me on my side. Same label (any case) in the same kind reuses the item.
create or replace function public.seva_add_item(p_key text, p_kind text, p_label text, p_side text)
returns text language plpgsql security definer set search_path = public as $$
declare
  m public.seva_members%rowtype;
  lbl text := regexp_replace(btrim(coalesce(p_label, '')), '\s+', ' ', 'g');
  iid text;
begin
  select * into m from public.seva_members where device_hash = public.ka_device(p_key);
  if not found then raise exception 'not_joined'; end if;
  if m.phone is null then raise exception 'need_phone'; end if;
  if p_side not in ('a', 'b') then raise exception 'bad_side'; end if;
  if not exists (select 1 from public.seva_kinds where id = p_kind and active) then raise exception 'bad_item'; end if;
  if length(lbl) not between 2 and 40 then raise exception 'bad_label'; end if;
  if public.seva_bad_words(lbl) then raise exception 'not_allowed'; end if;
  select id into iid from public.seva_items where kind = p_kind and (lower(en) = lower(lbl) or lower(te) = lower(lbl)) limit 1;
  if iid is null then
    if (select count(*) from public.seva_items where created_by = m.id) >= 10 then raise exception 'too_many'; end if;
    iid := 'u' || substr(md5(p_kind || ':' || lower(lbl)), 1, 12);
    insert into public.seva_items (kind, id, icon, en, te, sort, created_by) values (p_kind, iid, '✍️', lbl, lbl, 500, m.id)
    on conflict (kind, id) do nothing;
  end if;
  perform public.seva_listing_set(p_key, p_kind, iid, p_side, true);
  return iid;
end $$;

-- Catalog: built-in items always; members' own items only while someone is listed on them (most listed first).
create or replace function public.seva_catalog()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', k.id, 'icon', k.icon, 'en', k.en, 'te', k.te, 'a_en', k.a_en, 'a_te', k.a_te, 'b_en', k.b_en, 'b_te', k.b_te,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'icon', x.icon, 'en', x.en, 'te', x.te, 'own', x.own) order by x.own, x.sort, x.n desc, x.id)
        from (select i.id, i.icon, i.en, i.te, i.sort, i.created_by is not null as own,
                     (select count(*) from public.seva_listings l where l.kind = i.kind and l.item = i.id) n
                from public.seva_items i where i.kind = k.id and i.active) x
       where not x.own or x.n > 0), '[]'::jsonb)
  ) order by k.sort, k.id), '[]'::jsonb)
  from public.seva_kinds k where k.active;
$$;

revoke all on function public.seva_add_item(text, text, text, text), public.seva_bad_words(text) from public;
revoke all on function public.seva_bad_words(text) from anon, authenticated;
grant execute on function public.seva_add_item(text, text, text, text) to anon, authenticated;
