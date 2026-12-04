# Bot v30 — record of the live code (smooth-responder version 84)

v30 went live on 29 Nov 2026 without its source being pushed to GitHub. This folder holds what was found live,
so the next version can be built on it and rolled back to.

- `bundle/index.js` — the bundle decoded from `bot_code_store` row `v30_b64` (gzip + base64).
  SHA-256 `2777eaae73fae510f934515e89e9409199bc7859de94433a5433b575e46b60a7` = the hash pinned in the live loader.
- `loader/index.js` — the live Edge Function file (version 84), unchanged.
- Database: `supabase/migrations/20261129052928_wa_business_logins.sql` and `20261129054045_wa_biz_sessions.sql`,
  copied unchanged from the live ledger.

The un-minified source files (`bizmenu.ts` etc.) are NOT available. v31 should start from the v29 source folder
plus a re-written `bizmenu.ts` that matches this bundle's behaviour:

- A message "<business legal name> <code>" (code = digits, optional "-n" for worker n) → `wa_biz_login`
  (5 wrong codes = 15-minute lock) → session in `wa_biz_sessions` (15 minutes) → menu.
- Menu (English only): 1 Upload purchase bills (app /purchase-invoice), 2 Upload sales bills (app /sales-bill),
  3 Profit & loss, 4 Review clerk entries, 5 Control admin, 6 Staff activity (3–6 owner only), 7 GST updates,
  8 Customer vault and live data (app /business-app). Items 3–7 answer "coming soon". 0 / back / menu = menu.
- App links are plain links (`APP_PUBLIC_URL` or the Rx Fingertip project address): the person still has to sign
  in by email. The signed-in hand-off link (`/go/<code>`) replaces this.
- Hook order: bizmenu runs first (before drivers, jobs, hj, vault, …).
