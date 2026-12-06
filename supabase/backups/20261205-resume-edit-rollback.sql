-- Rolls back 20261205200000_resume_edit.sql (resumes themselves are untouched).
drop function if exists public.hj_edit_save(text, jsonb);
drop function if exists public.hj_edit_get(text);
drop function if exists public.hj_edit_link(text);
drop table if exists public.hj_edit_links;
