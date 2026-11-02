-- Allow explicitly requested PDF/Word/Excel/CSV attachments in existing private buckets.
-- Preserve bucket privacy, file-size limits, folder ownership and all existing RLS/grants.
DO $$ BEGIN
  IF (SELECT count(*) FROM storage.buckets WHERE id IN ('patient-vault','chemist-captures','bill-files','rx-scans') AND NOT public) <> 4 THEN
    RAISE EXCEPTION 'Expected four existing private document buckets';
  END IF;
END $$;
UPDATE storage.buckets AS b SET allowed_mime_types = (
  SELECT array_agg(DISTINCT mime ORDER BY mime)
  FROM unnest(coalesce(b.allowed_mime_types, ARRAY[]::text[]) || ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ]::text[]) AS t(mime)
) WHERE b.id IN ('patient-vault','chemist-captures','bill-files','rx-scans');
ALTER TABLE public.prescription_pages DROP CONSTRAINT prescription_pages_mime_type_check;
ALTER TABLE public.prescription_pages ADD CONSTRAINT prescription_pages_mime_type_check CHECK (
  mime_type = ANY (ARRAY[
    'image/jpeg','image/png','image/webp','application/pdf','application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv'
  ]::text[])
);
