-- Temple Doorway v51 (1 Dec 2026): "Decorate & share". The uploader of an event chooses a look, frame, up to 3 slokas,
-- own lines, occasion, family names and what to show (WhatsApp screen, chat lists, or the Temple screen), sends up to
-- 5 photos in chat, and gets a card picture to forward (temple-card draws it) plus a decorated page on the Temple screen.
-- Server-only tables (RLS on, no policies, no client grants); the Temple screen edits through two owner-only
-- SECURITY DEFINER functions that use the same device key as the other temple_web_* functions.

create table if not exists public.temple_decor (
  event_id uuid primary key references public.temple_events(id) on delete cascade,
  decor jsonb not null check (jsonb_typeof(decor) = 'object' and octet_length(decor::text) <= 3000),
  version int not null default 1,
  updated_at timestamptz not null default now()
);
create table if not exists public.temple_decor_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.temple_events(id) on delete cascade,
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists temple_decor_photos_event on public.temple_decor_photos(event_id, sort, created_at);

create or replace function public.temple_decor_photo_limit() returns trigger language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.temple_decor_photos where event_id = new.event_id) >= 5 then raise exception 'photo_limit'; end if;
  return new;
end $$;
drop trigger if exists temple_decor_photo_limit on public.temple_decor_photos;
create trigger temple_decor_photo_limit before insert on public.temple_decor_photos for each row execute function public.temple_decor_photo_limit();

alter table public.temple_decor enable row level security;
alter table public.temple_decor_photos enable row level security;
revoke all on public.temple_decor, public.temple_decor_photos from anon, authenticated;
grant select, insert, update, delete on public.temple_decor, public.temple_decor_photos to service_role;
revoke all on function public.temple_decor_photo_limit() from public, anon, authenticated;

-- Private bucket for decoration photos (read only through temple-card with the event's share token).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('temple-media', 'temple-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- A decor object is valid when every key is known and every value is the right shape (same rules as decor.ts).
create or replace function public.temple_decor_ok(d jsonb) returns boolean language sql immutable set search_path = public as $$
  select jsonb_typeof(d) = 'object'
    and not exists (select 1 from jsonb_object_keys(d) k where k not in ('theme','frame','slokas','own_lines','occasion','family','show_temple','show_time','show_name','meaning'))
    and coalesce(d->>'theme', 'marigold') in ('marigold','deepam','gopuram','lotus','kolam','toranam','photo')
    and coalesce(d->>'frame', 'gold') in ('gold','kumkum','none')
    and (d->'slokas' is null or (jsonb_typeof(d->'slokas') = 'array' and jsonb_array_length(d->'slokas') <= 3
         and not exists (select 1 from jsonb_array_elements_text(d->'slokas') s where s !~ '^[a-z]{2}[0-9]$')))
    and (d->>'occasion' is null or d->>'occasion' in ('darshan','pooja','birthday','anniversary','gruhapravesam','vratham','festival','thanks','other'))
    and (d->>'own_lines' is null or (char_length(d->>'own_lines') <= 300 and public.temple_text_ok(d->>'own_lines')))
    and (d->>'family' is null or (char_length(d->>'family') <= 120 and public.temple_text_ok(d->>'family')))
    and not exists (select 1 from jsonb_each(d) e where e.key in ('show_temple','show_time','show_name','meaning') and jsonb_typeof(e.value) <> 'boolean')
$$;
alter table public.temple_decor drop constraint if exists temple_decor_shape;
alter table public.temple_decor add constraint temple_decor_shape check (public.temple_decor_ok(decor));

-- Temple screen: the owner's current decoration (null when none yet) and the event's share token for the page link.
create or replace function public.temple_web_decor(p_token text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); e public.temple_events; d public.temple_decor; n int;
begin
  select * into e from public.temple_events where code = p_code and owner_phone_e164 = v;
  if e.id is null then raise exception 'not_yours'; end if;
  select * into d from public.temple_decor where event_id = e.id;
  select count(*) into n from public.temple_decor_photos where event_id = e.id;
  return jsonb_build_object('decor', d.decor, 'version', coalesce(d.version, 0), 'photos', n, 'share_token', e.share_token);
end $$;

create or replace function public.temple_web_save_decor(p_token text, p_code text, p_decor jsonb) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); e public.temple_events; ver int;
begin
  select * into e from public.temple_events where code = p_code and owner_phone_e164 = v;
  if e.id is null then raise exception 'not_yours'; end if;
  if e.status = 'cancelled' then raise exception 'ended'; end if;
  if not public.temple_decor_ok(p_decor) then raise exception 'bad_choice'; end if;
  insert into public.temple_decor(event_id, decor) values (e.id, p_decor)
    on conflict (event_id) do update set decor = excluded.decor, version = public.temple_decor.version + 1, updated_at = now()
    returning version into ver;
  return ver;
end $$;

revoke all on function public.temple_decor_ok(jsonb) from public, anon, authenticated;
grant execute on function public.temple_decor_ok(jsonb) to service_role; -- the CHECK runs as the writer (the bot)
revoke all on function public.temple_web_decor(text, text), public.temple_web_save_decor(text, text, jsonb) from public;
grant execute on function public.temple_web_decor(text, text), public.temple_web_save_decor(text, text, jsonb) to anon, authenticated;

-- The decorate screen (WhatsApp Flow, created 1 Dec 2026; off until publishing is allowed — see temple_flows).
insert into public.temple_flows(name, flow_id, enabled, note) values ('temple_decor', '1511008787621447', false, 'decorate & share: look, slokas, details')
  on conflict (name) do update set flow_id = excluded.flow_id, note = excluded.note, updated_at = now();
