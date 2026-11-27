-- WhatsApp bot v23 (owner, 27 Nov 2026: "Start building Tier 1 changes with the menu fixes"): find a hospital / lab /
-- clinic / ambulance inside the chat (whatsapp/smooth-responder-v23/find.ts). While the bot waits for "what and
-- where?" it keeps one wa_pending row with action 'find' (no payload, 15 minutes), like Seva and shops do.
-- Additive only: the allowed actions are the same as before plus 'find'. wa_pending stays service-role only.

ALTER TABLE public.wa_pending DROP CONSTRAINT IF EXISTS wa_pending_action_check;
ALTER TABLE public.wa_pending ADD CONSTRAINT wa_pending_action_check
  CHECK (action IN ('order', 'pick_shop', 'save_media', 'item_category', 'seva', 'shop', 'vault_hold', 'vault_pick', 'find'));
