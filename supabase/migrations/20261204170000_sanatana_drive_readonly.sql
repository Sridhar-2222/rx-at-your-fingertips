-- Sanatana AI ↔ Google Drive: allow the read-only permission (owner, 4 Dec 2026: "Approved: read-only Drive").
-- Only the allowed value of one column changes. The table is empty until the owner connects.
-- Rollback: put back check (scope = 'https://www.googleapis.com/auth/drive.file').
alter table public.sanatana_drive_account drop constraint if exists sanatana_drive_account_scope_check;
alter table public.sanatana_drive_account add constraint sanatana_drive_account_scope_check
  check (scope in ('https://www.googleapis.com/auth/drive.file',
                   'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly'));
