-- Rolls back 20261202120000_circles_v2 without deleting any message, circle or member.
-- Friends chats (kind 'dm') stay as private 2-person circles; new functions and tables are removed.
REVOKE EXECUTE ON FUNCTION public.gr_create_circle(text, text, text, text, text, boolean), public.gr_join_code(text, text),
  public.gr_rotate_invite(uuid), public.gr_make_friend_link(text), public.gr_friend_link_info(text), public.gr_accept_friend_link(text, text),
  public.gr_block_user(uuid), public.gr_unblock_user(uuid), public.gr_set_muted(uuid, boolean), public.gr_mark_read(uuid),
  public.gr_unread(), public.gr_pin(uuid, uuid) FROM authenticated;
GRANT SELECT ON public.gr_members TO authenticated;
-- gr_post keeps the frozen check (harmless); re-apply 20261130040713_groups.sql's gr_post to remove it.
