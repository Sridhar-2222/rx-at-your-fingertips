-- Temple Doorway v48 (1 Dec 2026): WhatsApp Flow screens (forms inside WhatsApp) for sign-up, add temple, live darshan,
-- family pooja and blessing. The bot reads name → published flow id here; enabled = false (or no row) keeps the typed
-- chat steps. Server-only: RLS on, no policies, no client grants. Flows are created/published on the Bharose AI WhatsApp
-- Business account through temple-whatsapp-router (Vault-keyed admin route); definitions in the temple-doorway repo.
create table if not exists public.temple_flows (
  name text primary key check (name ~ '^temple_[a-z_]{2,40}$'),
  flow_id text not null check (flow_id ~ '^[0-9]{6,25}$'),
  enabled boolean not null default false,
  note text check (note is null or char_length(note) <= 200),
  updated_at timestamptz not null default now()
);
alter table public.temple_flows enable row level security;
revoke all on public.temple_flows from anon, authenticated;
grant select, insert, update, delete on public.temple_flows to service_role;

insert into public.temple_flows (name, flow_id, enabled, note) values
  ('temple_signup', '2063819947668513', false, 'name + role'),
  ('temple_add',    '1229218699829071', false, 'temple details, then location in chat'),
  ('temple_live',   '1678784503793579', false, 'live darshan'),
  ('temple_pooja',  '2400308963839322', false, 'family pooja: date + time'),
  ('temple_bless',  '1889940612360194', false, 'blessing text')
on conflict (name) do update set flow_id = excluded.flow_id, note = excluded.note, updated_at = now();
