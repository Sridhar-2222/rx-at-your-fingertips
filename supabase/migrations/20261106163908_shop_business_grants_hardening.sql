-- Match API grants to existing RLS policies. No records or policies change.
revoke all on public.shop_account_entries, public.shop_advance_recoveries,
  public.staff_attendance_marks, public.shop_customers, public.customer_reminder_sends
  from public, anon, authenticated;
grant select, insert on public.shop_account_entries, public.shop_advance_recoveries,
  public.shop_customers, public.customer_reminder_sends to authenticated;
grant select on public.staff_attendance_marks to authenticated;
revoke all on function public.shop_account_validate() from public, anon, authenticated;
