-- Photo Desk second-person review (handover pilot, owner request 6 Nov 2026).
-- Rollback: supabase/backups/20261106-photo-desk-review-rollback.sql. Tests: supabase/tests/99b_photo_desk_review.sql.
--
-- A product photo capture that a chemist confirms (status 'recorded') enters the review queue.
-- An authorised reviewer approves it or requests a correction with a note.
--   Reviewer = owner/admin of that shop, or a platform owner (platform_owners allow-list).
--   Nobody can review their own submission (four-eyes rule).
-- A correction request puts the linked stock row back to 'needs_review'. When the chemist fixes it and
-- ticks "confirmed" again on /stock-records, the capture returns to the review queue automatically.
-- Captures recorded before this migration keep review_state NULL (they were checked under the old rule).
-- No existing rows are changed.

alter table public.chemist_capture_drafts
  add column if not exists review_state text check (review_state in ('pending_review','approved','correction_requested')),
  add column if not exists reviewed_by uuid,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_note text check (review_note is null or char_length(review_note) between 3 and 500);

create index if not exists capture_drafts_review_idx on public.chemist_capture_drafts (review_state, recorded_at desc)
  where review_state is not null;

-- 1. A newly recorded product capture enters review.
create or replace function public.capture_enter_review() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.operation = 'product' and new.status = 'recorded' and old.status is distinct from 'recorded' then
    new.review_state := 'pending_review';
    new.reviewed_by := null; new.reviewed_at := null; new.review_note := null;
  end if;
  return new;
end $$;
revoke all on function public.capture_enter_review() from public, anon, authenticated;
drop trigger if exists capture_enter_review on public.chemist_capture_drafts;
create trigger capture_enter_review before update on public.chemist_capture_drafts
  for each row execute function public.capture_enter_review();

-- 2. Who may review a shop's captures.
create or replace function public.can_review_capture(p_business uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.is_platform_owner() or public.is_business_admin(p_business));
$$;
revoke all on function public.can_review_capture(uuid) from public, anon;
grant execute on function public.can_review_capture(uuid) to authenticated;

-- Reviewers may view the photos of captures in review (read only; uploads still need the submitter and a draft).
create or replace function public.can_review_capture_object(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chemist_capture_drafts d
    where d.business_id::text = split_part(p_path, '/', 1) and d.id::text = split_part(p_path, '/', 2)
      and d.status = 'recorded' and d.review_state is not null and public.can_review_capture(d.business_id));
$$;
revoke all on function public.can_review_capture_object(text) from public, anon;
grant execute on function public.can_review_capture_object(text) to authenticated;
drop policy if exists capture_photo_review_read on storage.objects;
create policy capture_photo_review_read on storage.objects for select to authenticated
  using (bucket_id = 'chemist-captures' and public.can_review_capture_object(name));

-- 3. Review queue: only shops the caller may review. Shows the submitted details and the current stock row.
create or replace function public.list_capture_reviews(p_state text default 'pending_review')
returns table(id uuid, business_id uuid, shop_name text, submitted_by uuid, submitter_name text, own_submission boolean,
              photos jsonb, details jsonb, recorded_at timestamptz, review_state text, review_note text,
              reviewed_at timestamptz, stock jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  if p_state not in ('pending_review','approved','correction_requested') then raise exception 'bad_state'; end if;
  return query
  select d.id, d.business_id, b.legal_name::text, d.created_by,
         coalesce(nullif(btrim(p.full_name), ''), 'Staff')::text, d.created_by = auth.uid(),
         d.photos, d.details, d.recorded_at, d.review_state, d.review_note, d.reviewed_at,
         (select jsonb_build_object('id', e.id, 'product_name', e.product_name, 'pack', e.pack, 'batch', e.batch,
                   'expiry_date', e.expiry_date, 'mrp', e.mrp, 'quantity', e.quantity, 'review_status', e.review_status)
            from public.shop_stock_entries e
           where e.business_id = d.business_id
             and e.front_photo_path = (select x.value->>'path' from jsonb_array_elements(d.photos) x where x.value->>'side' = 'front' limit 1)
           limit 1)
    from public.chemist_capture_drafts d
    join public.businesses b on b.id = d.business_id
    left join public.profiles p on p.user_id = d.created_by
   where d.operation = 'product' and d.status = 'recorded' and d.review_state = p_state
     and public.can_review_capture(d.business_id)
   order by d.recorded_at desc
   limit 200;
end $$;
revoke all on function public.list_capture_reviews(text) from public, anon;
grant execute on function public.list_capture_reviews(text) to authenticated;

-- 4. Approve, or request a correction (note required). Audited; the note is not copied into the audit log.
create or replace function public.review_chemist_capture(p_id uuid, p_approve boolean, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  d public.chemist_capture_drafts; me uuid := auth.uid();
  n text := nullif(btrim(coalesce(p_note, '')), ''); fp text; outcome text;
begin
  select * into d from public.chemist_capture_drafts where id = p_id for update;
  if me is null or not found or not public.can_review_capture(d.business_id) then raise exception 'not_allowed'; end if;
  if d.created_by = me then raise exception 'own_submission'; end if;
  if d.review_state is distinct from 'pending_review' then raise exception 'not_pending'; end if;
  if p_approve is null then raise exception 'bad_input'; end if;
  if not p_approve and (n is null or char_length(n) < 3) then raise exception 'note_required'; end if;
  if n is not null and char_length(n) > 500 then raise exception 'note_too_long'; end if;
  outcome := case when p_approve then 'approved' else 'correction_requested' end;
  update public.chemist_capture_drafts
     set review_state = outcome, reviewed_by = me, reviewed_at = now(), review_note = n, updated_at = now()
   where id = d.id;
  if not p_approve then
    select x.value->>'path' into fp from jsonb_array_elements(d.photos) x where x.value->>'side' = 'front' limit 1;
    update public.shop_stock_entries set review_status = 'needs_review'
     where business_id = d.business_id and front_photo_path = fp and review_status = 'verified';
  end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (me, d.business_id, 'chemist_capture', d.id, 'review_' || outcome, '{}'::jsonb);
  return outcome;
end $$;
revoke all on function public.review_chemist_capture(uuid, boolean, text) from public, anon;
grant execute on function public.review_chemist_capture(uuid, boolean, text) to authenticated;

-- 5. When the chemist re-confirms a corrected stock row, its capture goes back into review.
create or replace function public.capture_resubmit_on_verify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.review_status = 'verified' and old.review_status = 'needs_review' and new.front_photo_path is not null then
    update public.chemist_capture_drafts d
       set review_state = 'pending_review', updated_at = now()
     where d.business_id = new.business_id and d.review_state = 'correction_requested'
       and exists (select 1 from jsonb_array_elements(d.photos) x
                    where x.value->>'side' = 'front' and x.value->>'path' = new.front_photo_path);
  end if;
  return null;
end $$;
revoke all on function public.capture_resubmit_on_verify() from public, anon, authenticated;
drop trigger if exists capture_resubmit_on_verify on public.shop_stock_entries;
create trigger capture_resubmit_on_verify after update of review_status on public.shop_stock_entries
  for each row execute function public.capture_resubmit_on_verify();
