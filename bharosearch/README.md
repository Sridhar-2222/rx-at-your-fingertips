# BharoSearch — WhatsApp shops, separate Supabase project

Owner decision 25 Nov 2026: BharoSearch shops get their own Supabase project, separate from Rx Fingertip
(`fsftbvchnifshndssowe`). Only WhatsApp shops live here: no sign-in, no app pages, no patient or pharmacy data.
Medicines are never allowed (rule 00: the product is refused, never the person).

| Part | Where |
| --- | --- |
| Database | `bharosearch/supabase/migrations/0001_init.sql` (bot tables + bs_shops / bs_products / bs_requests + bs_wa_* functions; RLS on, nothing for visitors) |
| Tests | `bharosearch/supabase/tests/shops.sql` (38 checks) |
| Bot | Edge Function `bharosearch-bot` = the files of `whatsapp/smooth-responder-v13` with entrypoint `bharosearch.ts` (shops only + BharoSearch welcome); verify_jwt false |

## Edge Function secrets (owner types the values in the Supabase dashboard; never in chat)
- `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ACCESS_TOKEN` — Meta app of the BharoSearch number
- `WA_LIVE_SEND` = `true` and `WA_TEST_RECIPIENTS` (comma-separated 91XXXXXXXXXX) — replies are dry-run until both are set
- `BS_BOT_NUMBER` — the BharoSearch WhatsApp number, digits only (for wa.me shop links)
- Optional `GEMINI_API_KEY` — free Google photo check; without it the owner confirms each photo is not a medicine

## Meta webhook
Callback URL `https://<project-ref>.supabase.co/functions/v1/bharosearch-bot`, verify token = `WHATSAPP_VERIFY_TOKEN`,
field `messages`. The BharoSearch number (+91 80197 90595) must first be registered under WABA 1587466106402736
(PLAN-NEXT build 2). Until then the bot runs but receives nothing.

## Known limits
- Shops here are separate from Rx Fingertip's `/shop` page (different database).
- Free-form replies (photos, owner alerts) only reach people inside WhatsApp's 24-hour window.
- STOP / START / ENGLISH / TELUGU / DEMO / HOTEL are answered by the shared bot core; the language words reply with the
  Rx Fingertip menu text (to change later).
