# Bot v133r4 — deploy, rollback and real-phone test sheet (Bharose Pharma entries)

**State (14 Dec 2026, 10:46 UTC):**
- Row `v133r4_b64` is stored in `bot_code_store` with the owner's "apply". Read back: 266080 chars, md5 `2b7b1117ba2b3965653d5284546ca4c1`, gunzip sha256 `a9c0f3c581d56b19f2458c8058877465f3ce48e2d9905e21bf01aa477cbcd22c` = the bot source of **PR #840** (`claude/bot-v133r4-nav-only`; source identical to `8ada22db`/`36ec05ad`). PR #839 now carries v134 from another session and is NOT this release.
- **Live is still v131.** The loader `smooth-responder` (version 195, unchanged code `3212b5c4…`) reads `v131_b64` / `6ceafc9e…88ad` / `f_`.

## Deploy (ONLY after supervisor APPROVED DEPLOY for the PR #840 head / package a9c0f3c5…)
Change only the three constants in the loader, and keep a rollback comment line:
```
const CODE_ID = "v133r4_b64";
const CODE_SHA256 = "a9c0f3c581d56b19f2458c8058877465f3ce48e2d9905e21bf01aa477cbcd22c";
const CLIENT_NAME = "Ay";
// Rollback to v131-r2: CODE_ID "v131_b64", CODE_SHA256 "6ceafc9effae5ec96c1888cdc9cebade30ae7ab93b4158a2cb79c9e6e04d88ad", CLIENT_NAME "f_".
```
The loader refuses to start if the stored code does not hash to CODE_SHA256 (`hash_mismatch`), so a wrong row cannot run.

## Rollback (about 1 minute, no data change)
1. Redeploy the loader with the three v131 constants above (exact copy of today's loader).
2. Read it back (get_edge_function) and send "Hi" from a test phone: the normal Hi list must come back.
3. Deeper fallback: v130 = `v130_b64` / `61dcdbf5ebe2461abd17dd7df45b29a7ceede23d0a5307c930376d98ce11d6b4` / `gy`.
4. In-code fallback (needs a new build): `CHEMIST_OPENS = "rxdesk"` in chemai.ts restores the old CHEMIST reply.

Stored rows that must NOT be deployed: `v133_b64` (rejected) and `v133r2_b64` (superseded).

## Real-phone test (owner phone + one test phone on the allow-list; tick each)
Before you start: install nothing. **Sign-in note:** the live Bharose Pharma sign-in page now offers "Mobile + PIN — ask for your PIN on WhatsApp". v133r4 does NOT answer PIN (only the unreviewed v134 does), so for this test sign in with the **Email** tab. Use WhatsApp on the phone and chat with the bot number.

| # | Send / tap | Expected (exactly ONE message) | ✓ |
|---|---|---|---|
| 1 | `CHEMIST` | "💊 Bharose Pharma — your shop desk…" + button **Open Bharose Pharma** (Telugu contact: **భరోసే ఫార్మా**) | |
| 2 | Tap the button | Bharose Pharma opens (sign in if asked) at its home | |
| 3 | `STOCK` | "📦 Stock — Bharose Pharma…" + button **Open Stock** / **స్టాక్ తెరవండి** | |
| 4 | Tap it | Pharma opens straight at **Stock** after sign-in (shop picker first if you have several shops) | |
| 5 | `BILLING` | "🧾 Billing — Bharose Pharma…" + button **Open Billing** / **బిల్లింగ్ తెరవండి** | |
| 6 | Tap it | Pharma opens at **Billing** | |
| 7 | `స్టాక్`, `బిల్లింగ్`, `కెమిస్ట్` | same as 3, 5, 1 | |
| 8 | `Hi` → tap 💊 row | the Bharose Pharma button (as 1) | |
| 9 | wa.me link "Hi Chemist" | the Bharose Pharma button | |
| 10 | `RX DESK` | the old Rx Desk button (unchanged, rollback app) | |
| 11 | `MY CHEMIST` | your shops link (patient side, unchanged) | |
| 12 | `Hi` → Temple row | the Temple screen (unchanged) | |
| 13 | `stock market` | NOT a Pharma button | |
| 14 | No reply ever shows a medicine, stock line, bill line or patient detail | only buttons | |
| 16 | Send `PIN` | v133r4 gives NO PIN (expected; PIN is v134 scope). Note what arrives. | |
| 15 | Android phone with the Bharose Pharma app installed: tap 2/4/6 | opens in the app (App Link) instead of the browser; if it opens in the browser, note it — that is the app's App Link setup, not the bot | |

Report: phone model, Android version, which rows failed, screenshots of any failure. Any failure on 1–6 or 14 → roll back first, then investigate.
