-- wa_pin_ok is an internal helper of set_my_pin / wa_pin_check; nobody calls it directly (security audit).
revoke all on function public.wa_pin_ok(text) from public, anon, authenticated;
