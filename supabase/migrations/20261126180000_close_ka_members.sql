-- 26 Nov 2026 (owner approved): ka_members listed transport members' names and codes to anyone.
-- The app does not call it (checked in src/). Remove public and signed-in execute; the function stays for later use.
revoke execute on function public.ka_members() from public, anon, authenticated;
