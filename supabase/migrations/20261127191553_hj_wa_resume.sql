-- 28 Nov 2026 (owner: "One hi followed by upload of a resume should be enough, or random data through voice / type /
-- written data upload... proof is must"; helper jobs: Aadhaar/ID, drivers: licence → "Yes").
-- BharoSearch Health Jobs applications through the WhatsApp bot (smooth-responder v24, hjres.ts).
-- The bot (service role) keeps one profile per WhatsApp number; proof files go to the private hj-proofs bucket.
-- The Health Jobs app (separate Lovable project) gets the profile only through hj_claim_login after the person sends
-- "JOBS LOGIN <one-time code>" from that same number — never by phone number alone.

alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check
  check (action in ('order','pick_shop','save_media','item_category','seva','shop','vault_hold','vault_pick','find','hj_resume'));

create sequence if not exists public.hj_wa_code_seq start 1001;

create table if not exists public.hj_wa_profiles (
  wa_number text primary key check (wa_number ~ '^\d{6,15}$'),
  code text not null unique default ('HJ-' || nextval('public.hj_wa_code_seq')::text),
  profile jsonb not null check (jsonb_typeof(profile) = 'object' and length(profile::text) <= 8000),
  proof_paths text[] not null default '{}' check (cardinality(proof_paths) <= 5),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.hj_wa_profiles enable row level security;
revoke all on public.hj_wa_profiles from anon, authenticated;
revoke all on sequence public.hj_wa_code_seq from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hj-proofs','hj-proofs', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;
-- No storage policies: only the service role (bot, admin tools) reads or writes hj-proofs.

-- Login claim now also hands over the WhatsApp resume profile of that verified number (if any).
create or replace function public.hj_claim_login(p_code text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c text := upper(btrim(coalesce(p_code,''))); r record; p record;
begin
  if c !~ '^[A-Z0-9]{10}$' then return jsonb_build_object('ok',false,'reason','bad_code'); end if;
  if exists (select 1 from hj_used_codes where code=c) then return jsonb_build_object('ok',false,'reason','used'); end if;
  select from_number, contact_name into r from whatsapp_inbox
   where upper(regexp_replace(coalesce(text_body,''),'\s+',' ','g')) = 'JOBS LOGIN '||c
     and received_at > now() - interval '15 minutes'
   order by received_at desc limit 1;
  if not found then return jsonb_build_object('ok',false,'reason','not_yet'); end if;
  insert into hj_used_codes(code) values (c);
  select code, profile, status, cardinality(proof_paths) > 0 as has_proof into p from hj_wa_profiles where wa_number = r.from_number;
  return jsonb_build_object('ok',true,'phone','+'||r.from_number,'name',r.contact_name,
    'wa_profile', case when p.code is null then null else
      jsonb_build_object('code',p.code,'profile',p.profile,'status',p.status,'has_proof',p.has_proof) end);
end $$;
revoke all on function public.hj_claim_login(text) from public;
grant execute on function public.hj_claim_login(text) to anon, authenticated;
