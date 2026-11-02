-- Patient inquiries, owner replies and structured feedback (pending item "feedback").
-- A signed-in person sends a question or a 1-5 rated feedback to a published doctor/hospital profile;
-- only the sender and the profile owner can read it. All writes go through audited RPCs.
-- Audit logs never contain the message, reply or contact text.

create table public.care_inquiries (
  id uuid primary key,
  profile_id uuid not null references public.care_profiles(id) on delete cascade,
  sender_id uuid not null,
  kind text not null check (kind in ('question','feedback')),
  topic text not null check (topic in ('appointment','timings','cost','insurance','emergency','service','other')),
  message text not null check (length(btrim(message)) between 3 and 1000),
  contact text check (contact is null or length(contact) <= 40),
  rating smallint check (rating between 1 and 5),
  status text not null default 'open' check (status in ('open','answered','closed')),
  reply text check (reply is null or length(btrim(reply)) between 1 and 1000),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  constraint care_inquiries_rating_kind check ((kind = 'feedback') = (rating is not null))
);
create index care_inquiries_profile_idx on public.care_inquiries(profile_id, created_at desc);
create index care_inquiries_sender_idx on public.care_inquiries(sender_id, created_at desc);
alter table public.care_inquiries enable row level security;
revoke all on public.care_inquiries from anon, authenticated;
grant select on public.care_inquiries to authenticated;
grant all on public.care_inquiries to service_role;
create policy care_inquiries_party_read on public.care_inquiries for select to authenticated using (
  sender_id = (select auth.uid())
  or exists (select 1 from public.care_profiles p where p.id = care_inquiries.profile_id and p.owner_id = (select auth.uid())));

create or replace function public.send_care_inquiry(p_id uuid, p_profile uuid, p_kind text, p_topic text, p_message text, p_contact text, p_rating smallint)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid(); owner uuid; msg text := btrim(coalesce(p_message, '')); ct text := nullif(btrim(coalesce(p_contact, '')), '');
begin
  if me is null then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.care_inquiries where id = p_id and sender_id = me) then return p_id; end if; -- retry
  select owner_id into owner from public.care_profiles where id = p_profile and published;
  if owner is null then raise exception 'not_found'; end if;
  if owner = me then raise exception 'own_profile'; end if;
  if p_kind not in ('question','feedback') or p_topic not in ('appointment','timings','cost','insurance','emergency','service','other') then raise exception 'bad_input'; end if;
  if length(msg) < 3 or length(msg) > 1000 then raise exception 'bad_message'; end if;
  if ct is not null and ct !~ '^[0-9+ ()-]{6,20}$' then raise exception 'bad_contact'; end if;
  if (p_kind = 'feedback') <> (p_rating is not null) or (p_rating is not null and p_rating not between 1 and 5) then raise exception 'bad_rating'; end if;
  if (select count(*) from public.care_inquiries where sender_id = me and created_at > now() - interval '1 day') >= 10 then raise exception 'too_many'; end if;
  insert into public.care_inquiries(id, profile_id, sender_id, kind, topic, message, contact, rating)
  values (p_id, p_profile, me, p_kind, p_topic, msg, ct, p_rating);
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (me, null, 'care_inquiry', p_id, 'send', jsonb_build_object('profile', p_profile, 'kind', p_kind, 'topic', p_topic));
  return p_id;
end $$;

create or replace function public.reply_care_inquiry(p_id uuid, p_reply text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid(); r text := btrim(coalesce(p_reply, ''));
begin
  if not exists (select 1 from public.care_inquiries i join public.care_profiles p on p.id = i.profile_id
                 where i.id = p_id and p.owner_id = me) then raise exception 'not_allowed'; end if;
  if length(r) < 1 or length(r) > 1000 then raise exception 'bad_message'; end if;
  update public.care_inquiries set reply = r, replied_at = now(), status = 'answered' where id = p_id and status <> 'closed';
  if not found then raise exception 'closed'; end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (me, null, 'care_inquiry', p_id, 'reply', '{}'::jsonb);
end $$;

create or replace function public.close_care_inquiry(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.care_inquiries i join public.care_profiles p on p.id = i.profile_id
                 where i.id = p_id and (i.sender_id = me or p.owner_id = me)) then raise exception 'not_allowed'; end if;
  update public.care_inquiries set status = 'closed' where id = p_id;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (me, null, 'care_inquiry', p_id, 'close', '{}'::jsonb);
end $$;

-- Public, aggregate-only feedback summary for published profiles (no text, no senders).
create or replace function public.care_feedback_summary(p_profiles uuid[])
returns table(profile_id uuid, ratings integer, average numeric) language sql stable security definer set search_path to 'public' as $$
  select i.profile_id, count(*)::integer, round(avg(i.rating)::numeric, 1)
  from public.care_inquiries i join public.care_profiles p on p.id = i.profile_id and p.published
  where i.kind = 'feedback' and i.profile_id = any(p_profiles[1:500])
  group by i.profile_id having count(*) >= 3 $$;

revoke all on function public.send_care_inquiry(uuid, uuid, text, text, text, text, smallint) from public, anon;
revoke all on function public.reply_care_inquiry(uuid, text) from public, anon;
revoke all on function public.close_care_inquiry(uuid) from public, anon;
revoke all on function public.care_feedback_summary(uuid[]) from public, anon;
grant execute on function public.send_care_inquiry(uuid, uuid, text, text, text, text, smallint) to authenticated;
grant execute on function public.reply_care_inquiry(uuid, text) to authenticated;
grant execute on function public.close_care_inquiry(uuid) to authenticated;
grant execute on function public.care_feedback_summary(uuid[]) to authenticated;
