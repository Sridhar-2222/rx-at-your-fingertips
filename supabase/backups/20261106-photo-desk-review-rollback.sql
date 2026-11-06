-- Rollback for 20261106 storage bucket parity + Photo Desk review. Run only if those changes must be undone.
-- Review history (review_state/notes) is lost by step 2; audit_logs rows stay.
-- 1. Photo Desk review
drop trigger if exists capture_resubmit_on_verify on public.shop_stock_entries;
drop trigger if exists capture_enter_review on public.chemist_capture_drafts;
drop policy if exists capture_photo_review_read on storage.objects;
drop function if exists public.capture_resubmit_on_verify();
drop function if exists public.capture_enter_review();
drop function if exists public.review_chemist_capture(uuid, boolean, text);
drop function if exists public.list_capture_reviews(text);
drop function if exists public.can_review_capture_object(text);
drop function if exists public.can_review_capture(uuid);
drop index if exists public.capture_drafts_review_idx;
-- 2. (optional, loses review history)
-- alter table public.chemist_capture_drafts drop column review_state, drop column reviewed_by, drop column reviewed_at, drop column review_note;
-- 3. Bucket parity: the only live change was the account-bills type list; restore "any type" with:
-- update storage.buckets set allowed_mime_types = null where id = 'account-bills';
