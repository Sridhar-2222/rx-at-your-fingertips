# WhatsApp rules

- WhatsApp bot: the only webhook is the Supabase Edge Function smooth-responder, deployed by the owner from the Supabase dashboard (this project cannot write edge function folders). Its v5 source lives in whatsapp/smooth-responder-v5 (Deno tests in handler_test.ts); src/lib/wa-bot.ts must stay identical to whatsapp/smooth-responder-v5/bot.ts (a bun test checks). It fails closed without WHATSAPP_APP_SECRET, queues by body hash, and sends live only when WA_LIVE_SEND=true AND the recipient is in WA_TEST_RECIPIENTS. wa_contacts/wa_events/wa_outbound are server-only.
