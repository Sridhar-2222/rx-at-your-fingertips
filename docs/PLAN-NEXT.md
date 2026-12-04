# PLAN-NEXT — what the owner decided and what to build next (25 Nov 2026)

Read START-HERE.md, AGENTS.md and docs/HANDOVER.md first. This file holds the decisions from the 24–25 Nov chat that are not built yet.

## Where things stand (live)
- Meta business verified: Sri Vasudeva Medical Agencies. Live bot number +91 78424 49808 (display name "Rx Fingertip", phone_number_id 1306304762575933, WABA 1587466106402736), webhooks on.
- Bot = Supabase Edge Function `smooth-responder` version 40 (source whatsapp/smooth-responder-v12; src/lib/wa-bot.ts mirrors bot.ts). Rollback: v11 folder.
- Bot words: Hi/menu (front desk 1–8), SEVA, DEMO + D1–D4 (demo sari shop Lakshmi Silks), HDEMO + H1–H5 (demo Sri Sai Hospital). All demo data, marked demo.
- Ready links for testers: https://wa.me/917842449808?text=HDEMO , ?text=DEMO , ?text=SEVA
- Voice page: https://rx-fingertip.lovable.app/talk/hdemo (browser speech, fixed facts, nothing stored).
- Colours: soft teal and white (src/styles.css tokens).
- Replies go only to numbers in secret WA_TEST_RECIPIENTS (comma-separated 91XXXXXXXXXX, no + or spaces). Owner edits it; Claude cannot read secrets. Saving replaces the whole list.
- SEVA_WA_SECRET was set 25 Nov; it leaked in a copied chat, so the owner should replace it with a new random value (members re-join).

## Hard rules (repeat of AGENTS.md, do not break)
- Nothing medicine-related on WhatsApp: no medicine orders, bills, prescriptions, medicine product photos. Block only the PRODUCT, never the person or number.
- Merge / deploy / publish / database change only after the owner's words ("merge and deploy", "merge and publish", "apply").
- Light colours, big taps, voice, Telugu first, minimal text. Never ask the owner to paste secrets in chat.
- When giving the owner text to forward, send it as its own short message (copying a whole reply once forwarded the entire chat).

## Next build 1 — BharoSearch shops (generic template app) — NOT STARTED
Owner's words: one generic app that "instantly becomes customised for any product upload"; "don't block numbers, only block products"; photos kept in Meta's 30-day media storage, owners re-upload monthly.
1. Templates per business type: Sarees, Kirana, Furniture, Hotel, Tailor, Other — each = sections + product fields + welcome text. New types = new template, no new app.
2. Owner self-join on WhatsApp: SHOP → name → area → type → shop word (e.g. LAKSHMI) + QR link. No admin work for Sridhar.
3. Add product: owner sends photo + caption ("Pochampally silk 4800") to the bot → bot downloads, uploads to Meta media (30 days), stores only name/price/media id/expiry → "Added ✅ shown until <date>". Day-25 reminder to re-send. Expired items hidden.
4. Product check before adding: medicine word list (en/te) + free Google AI photo check ("is this a medicine?"); unsure = hold for owner confirm. Refuse only that product.
5. Customer: sends shop word / scans QR → photos with name + price, More, I want this → owner gets WhatsApp alert with customer number.
6. Owner menu MYSHOP: requests, my products, my QR.
7. Optional: "Follow our WhatsApp Channel" button per shop (free showroom). Later option: Meta product catalogue / multi-product messages.
8. Test pair: owner = Sridhar's wife's number, customer = Sridhar (+91 90595 49808). Still needed from owner: wife's number, shop name, shop word.
Database change needed (shops, templates, products, requests) → dry-run first, then ask "apply".

## Next build 2 — BharoSearch number
- Second number +91 80197 90595 is "Not registered" in a different WABA, Register greyed. Plan: delete it there, Add new number under WABA 1587466106402736 with display name "BharoSearch", get code (SIM in any phone, slot 2 fine, never install WhatsApp on it), Register with a PIN the owner keeps private.
- Then bot shows the shops menu on that number and the health menu on +91 78424 49808 (check metadata.phone_number_id).

## Next build 3 — AI help + daily problem report
- HELP in bot/app answered by free Google AI from the app's help text only; unsolved → saved as a problem.
- Failures logged automatically; a scheduled Claude task reads them morning and evening and writes a short report with likely cause and fix. AI explains, never changes code by itself.

## Other open items
- Go live for everyone (remove WA_TEST_RECIPIENTS gate) — only on owner's OK.
- Permanent System User access token for WHATSAPP_ACCESS_TOKEN.
- Bot link-help reply opened Rx Doctor on a phone stuck in the doctor app (localStorage rxf-app) — make /whatsapp-link ignore the saved vertical.
- Hospital real setup (real hospital's doctors/timings/prices, appointment alert to reception).
- Supabase free plan: 1 GB files, 5 GB egress/month, pauses after 1 week idle; Pro $25/month when paying shops start.
- Live AI phone calls: later (paid per minute). Voice notes in/out on WhatsApp: planned, free.
