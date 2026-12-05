-- AI for Sanatani (issue #593): delegated temple administration + Knowledge Library search. Additive, NOT APPLIED.
-- Nothing existing is redefined: temple_pj_do (used by the WhatsApp bot) and temple_space_admin stay exactly as they are.
--
-- 1) Temple roles. The person who added the temple stays at the top. A central editor (temple_space_editors) may mark
--    that top person as a verified archaka/priest after checking papers outside the app. The top person may give any
--    approved Pujari the right to appoint ("can_appoint") and a label (archaka | committee). Appointers approve or remove
--    ordinary Pujaris/committee members of THEIR temple only; they cannot remove the top person or another appointer, and
--    cannot hand out appointment rights (top person only). Removing someone also clears their label and rights.
--    Admin powers stay limited to the temple's own space (same temple_space_admin rule); private conversations and other
--    temples are never reachable from here.
-- 2) Knowledge Library: sanatana_lib_search returns ONLY scholar-released passages (status = 'released'), each with
--    its work, reference and source (publisher, year, licence, link). Collected or unchecked text is never returned.
--
-- Rollback: drop function if exists public.temple_web_roles_do(text, text, uuid, jsonb), public.temple_roles_do(text, text, uuid, jsonb),
--           public.sanatana_lib_search(text, int); drop table if exists public.temple_member_roles, public.temple_owner_verified;

create table if not exists public.temple_member_roles (
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  role text not null default 'archaka' check (role in ('archaka', 'committee')),
  can_appoint boolean not null default false,
  granted_by text not null,
  granted_at timestamptz not null default now(),
  primary key (temple_id, phone_e164)
);
create table if not exists public.temple_owner_verified (
  temple_id uuid primary key references public.temple_temples(id) on delete cascade,
  verified_by text not null,
  note text check (char_length(note) <= 200),
  verified_at timestamptz not null default now()
);
alter table public.temple_member_roles enable row level security;
alter table public.temple_owner_verified enable row level security;
revoke all on public.temple_member_roles, public.temple_owner_verified from anon, authenticated;
grant all on public.temple_member_roles, public.temple_owner_verified to service_role;

create or replace function public.temple_roles_do(p_phone text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.temple_temples; a jsonb := coalesce(p_args, '{}'::jsonb); who text := a->>'pujari'; n int;
  is_top boolean; is_appointer boolean; is_editor boolean;
begin
  if p_phone is null or not exists (select 1 from public.temple_bot_users where phone_e164 = p_phone) then raise exception 'not_signed_in'; end if;
  select * into t from public.temple_temples where id = p_temple and not hidden;
  if t.id is null then raise exception 'no_temple'; end if;
  is_top := t.added_by = p_phone;
  is_editor := exists (select 1 from public.temple_space_editors e where e.phone_e164 = p_phone);
  is_appointer := exists (select 1 from public.temple_member_roles r join public.temple_pujaris p on p.temple_id = r.temple_id and p.phone_e164 = r.phone_e164
    where r.temple_id = t.id and r.phone_e164 = p_phone and r.can_appoint and p.status = 'approved');

  if p_op = 'verify_top' then
    if not is_editor then raise exception 'not_editor'; end if;
    if coalesce((a->>'ok')::boolean, true) then
      insert into public.temple_owner_verified(temple_id, verified_by, note) values (t.id, p_phone, left(a->>'note', 200))
        on conflict (temple_id) do update set verified_by = excluded.verified_by, note = excluded.note, verified_at = now();
    else delete from public.temple_owner_verified where temple_id = t.id; end if;
    return jsonb_build_object('result', 'ok');
  end if;

  if not (is_top or public.temple_space_admin(p_phone, t.id)) then raise exception 'not_pujari'; end if;

  if p_op = 'list' then
    return jsonb_build_object(
      'top_verified', exists (select 1 from public.temple_owner_verified v where v.temple_id = t.id),
      'you', jsonb_build_object('top', is_top, 'can_appoint', is_top or is_appointer),
      'people', coalesce((select jsonb_agg(jsonb_build_object('phone_tail', right(p.phone_e164, 4), 'id', p.phone_e164,
          'name', coalesce(u.display_name, '—'), 'status', p.status, 'role', coalesce(r.role, 'archaka'),
          'can_appoint', coalesce(r.can_appoint, false)) order by p.status, p.requested_at)
        from public.temple_pujaris p left join public.temple_member_roles r on r.temple_id = p.temple_id and r.phone_e164 = p.phone_e164
        left join public.temple_bot_users u on u.phone_e164 = p.phone_e164
        where p.temple_id = t.id and p.status in ('pending', 'approved')), '[]'::jsonb));
  end if;

  if who is null or who !~ '^[0-9]{6,15}$' then raise exception 'bad_input'; end if;
  if who = t.added_by then raise exception 'not_allowed'; end if;  -- nobody acts on the top person here

  if p_op = 'decide' then
    if not (is_top or is_appointer) then raise exception 'not_appointer'; end if;
    -- an appointer may not remove another appointer (only the top person can)
    if not is_top and exists (select 1 from public.temple_member_roles r where r.temple_id = t.id and r.phone_e164 = who and r.can_appoint) then raise exception 'not_allowed'; end if;
    update public.temple_pujaris set status = case when (a->>'ok')::boolean then 'approved' else 'removed' end, decided_at = now()
      where temple_id = t.id and phone_e164 = who and status in ('pending', 'approved');
    get diagnostics n = row_count;
    if n = 0 then raise exception 'no_request'; end if;
    if (a->>'ok')::boolean then
      insert into public.temple_member_roles(temple_id, phone_e164, role, granted_by)
        values (t.id, who, case when a->>'role' = 'committee' then 'committee' else 'archaka' end, p_phone)
        on conflict (temple_id, phone_e164) do update set role = excluded.role;
    else delete from public.temple_member_roles where temple_id = t.id and phone_e164 = who; end if;
    return jsonb_build_object('result', case when (a->>'ok')::boolean then 'approved' else 'removed' end);
  end if;

  if p_op = 'appoint_right' then
    if not is_top then raise exception 'not_owner'; end if;
    if not exists (select 1 from public.temple_pujaris p where p.temple_id = t.id and p.phone_e164 = who and p.status = 'approved') then raise exception 'no_request'; end if;
    insert into public.temple_member_roles(temple_id, phone_e164, can_appoint, granted_by) values (t.id, who, coalesce((a->>'ok')::boolean, false), p_phone)
      on conflict (temple_id, phone_e164) do update set can_appoint = excluded.can_appoint, granted_by = excluded.granted_by, granted_at = now();
    return jsonb_build_object('result', 'ok');
  end if;

  if p_op = 'set_role' then
    if not (is_top or is_appointer) then raise exception 'not_appointer'; end if;
    if a->>'role' not in ('archaka', 'committee') then raise exception 'bad_input'; end if;
    if not exists (select 1 from public.temple_pujaris p where p.temple_id = t.id and p.phone_e164 = who and p.status = 'approved') then raise exception 'no_request'; end if;
    insert into public.temple_member_roles(temple_id, phone_e164, role, granted_by) values (t.id, who, a->>'role', p_phone)
      on conflict (temple_id, phone_e164) do update set role = excluded.role;
    return jsonb_build_object('result', 'ok');
  end if;

  raise exception 'bad_op';
end $$;
revoke all on function public.temple_roles_do(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.temple_roles_do(text, text, uuid, jsonb) to service_role;

-- Screen wrapper: the device token from the Temple Doorway sign-in decides who is acting.
create or replace function public.temple_web_roles_do(p_token text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return public.temple_roles_do(public.temple_phone(p_token), p_op, p_temple, p_args);
end $$;
revoke all on function public.temple_web_roles_do(text, text, uuid, jsonb) from public;
grant execute on function public.temple_web_roles_do(text, text, uuid, jsonb) to anon, authenticated, service_role;

-- Knowledge Library search: released passages only, every hit carries its source.
create or replace function public.sanatana_lib_search(p_words text, p_limit int default 10)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare w text[];
begin
  w := array(select x from unnest(regexp_split_to_array(lower(trim(coalesce(p_words, ''))), '\s+')) x where char_length(x) >= 2 limit 6);
  if coalesce(array_length(w, 1), 0) = 0 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(h) from (
    select jsonb_build_object('id', p.id, 'ref', p.ref, 'work', wk.title, 'work_te', wk.title_te, 'category', wk.category_id,
        'original', left(coalesce(p.original_te, p.original), 1200), 'meaning_te', left(p.meaning_te, 1500), 'meaning_en', left(p.meaning_en, 1500),
        'variation_note', p.variation_note, 'verified_by', p.verified_by,
        'source', jsonb_build_object('kind', s.kind, 'publisher', s.publisher, 'year', s.edition_year, 'licence', s.licence, 'url', s.url)) h
    from public.sanatana_lib_passages p
    join public.sanatana_lib_works wk on wk.id = p.work_id
    join public.sanatana_lib_sources s on s.id = p.source_id
    where p.status = 'released'
      and (select bool_and(lower(concat_ws(' ', wk.title, wk.title_te, p.ref, p.original, p.original_te, p.translit, p.meaning_te, p.meaning_en)) like '%' || x || '%') from unnest(w) x)
    order by wk.title, p.seq
    limit least(greatest(coalesce(p_limit, 10), 1), 25)) q), '[]'::jsonb);
end $$;
revoke all on function public.sanatana_lib_search(text, int) from public;
grant execute on function public.sanatana_lib_search(text, int) to anon, authenticated, service_role;
