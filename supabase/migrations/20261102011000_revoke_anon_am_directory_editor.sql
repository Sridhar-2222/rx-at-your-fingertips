-- Signed-out visitors no longer call am_directory_editor (only used on signed-in /directory-admin). Applied 2 Nov 2026.
revoke execute on function public.am_directory_editor() from anon, public;
grant execute on function public.am_directory_editor() to authenticated;
