-- Restores anon EXECUTE on am_directory_editor (applied live 2 Nov 2026). It is intentionally public:
-- the care_listings public read policy calls it, so revoking it broke the signed-out labs/emergency directory.
grant execute on function public.am_directory_editor() to anon, authenticated;
