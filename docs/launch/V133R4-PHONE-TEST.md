# Bot v133r4 — deploy, rollback and real-phone test sheet (Bharose Pharma entries)

**Release candidate (immutable):** PR #840 commit `82c5e382037337f7dd3116cea059719576dff316` (CI run 49336717221, all green). Package CODE_SHA256 `a9c0f3c581d56b19f2458c8058877465f3ce48e2d9905e21bf01aa477cbcd22c`, CLIENT `Ay`, stored row `v133r4_b64`.
Later commits on #840 change only this sheet and evidence files (`git diff 82c5e382 <head> -- whatsapp` must be empty). The package SHA is the identity of what goes live.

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

## Extra checks (supervisor review 7710551050)

| # | Check | How | Expected | ✓ |
|---|---|---|---|---|
| 17 | STOP and consent (actual rule: `bot.ts` intentOf + processPayload) | send `STOP` → then `STOCK`, `Hi`, `CHEMIST`, a 💊 row tap → then `START` | STOP gets ONE confirmation ("…Send START to opt back in"). After it, STOCK / Hi / CHEMIST / taps get NOTHING (Hi does **not** re-consent). Only the whole word `START` (or `SUBSCRIBE`) opts back in and shows the home list; STOCK then works again | |
| 18 | Held number | only if the help desk has a held test number: send `CHEMIST` / `STOCK` from it | nothing arrives | |
| 19 | Waiting step | start any step that asks a question (e.g. a shop sign-up asking the name), then send `STOCK` | the step takes "STOCK" as its answer; NO Pharma button | |
| 20 | Wrong shop (signed in): picker **and direct API** | (a) staff of Shop A: picker/screens show only own shops. (b) **Direct API**, same signed-in TEST account, laptop Chrome on the Pharma page → F12 Console → snippet below with Shop A (own) and Shop B (not a member) ids | (a) Shop B never listed. (b) the snippet prints `ISOLATION PASS` only when the own-shop positive control returns 200 with a row AND every wrong-shop query returns 200 `[]`. Anything else (`FAIL` or `INVALID`) = stop and roll back | |
| 21 | Two shops | a user who is member of 2 shops taps STOCK | shop picker first, then stock of the chosen shop only | |
| 22 | Old Rx Desk buttons | in an OLD chat, tap an old Rx Desk / Chemist AI button from before | it does not open Bharose Pharma by mistake and does not crash; RX DESK still opens Rx Desk | |
| 23 | Old roles | `Hi` → each role row once (worker, job, employer, business, temple, my chemist) | each opens exactly what it opened on v131 (compare with a screenshot taken BEFORE the switch) | |
| 24 | Patient words | `MY CHEMIST`, `HOSPITALS`, `108` | unchanged from v131 | |

**Before the switch:** take screenshots of rows 10–12 and 23–24 on v131, so after the switch you compare like with like.
**Sign-in:** the Pharma sign-in page shows "Mobile + PIN — ask for your PIN on WhatsApp". v133r4 does not give PINs. Until the owner decides (hide the PIN tab via a separately reviewed Pharma change, or accept an email-only pilot), testers must use the **Email** tab, and the test result must record that PIN was not available.

### Row 20(b) snippet — direct API, authenticated TEST account only (read-only)
Use a TEST account that is a member of Shop A only, and test shops only. Shop A must already have at least one stock batch.
```js
(async () => {
  const OWN = 'SHOP_A_ID', OTHER = 'SHOP_B_ID';           // A = member, B = not a member
  const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x));
  if (!k) return console.log('INVALID: not signed in');
  const tok = JSON.parse(localStorage.getItem(k)).access_token;
  const key = (window.BHAROSE_CONFIG || {}).supabaseKey || prompt('publishable key from app/config.js');
  const base = 'https://xeedfxkxecegmkxuqpti.supabase.co/rest/v1/';
  const get = async (q) => { try { const r = await fetch(base + q + '&select=*&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + tok } });
    return { s: r.status, b: await r.text() }; } catch (e) { return { s: 0, b: String(e) }; } };
  // 1. positive control: same token and key must SEE own shop (proves the test itself works)
  const pc = await get(`stock_batches?business_id=eq.${OWN}`);
  const pcOk = pc.s === 200 && pc.b.trim().startsWith('[') && pc.b.trim() !== '[]';
  console.log('positive control (own shop stock):', pc.s, pcOk ? 'OK' : 'NOT OK', pc.b.slice(0, 60));
  if (!pcOk) return console.log('INVALID: positive control failed (network / 401 / 5xx / wrong key / no stock in Shop A) — the test proves nothing; fix and rerun');
  // 2. wrong shop: ONLY 200 with an empty list passes. 401/403/5xx/network/other = not proven → FAIL
  let pass = true;
  for (const t of ['businesses?id', 'stock_batches?business_id', 'sales_bills?business_id', 'customers?business_id', 'stock_ledger?business_id', 'schedule_register?business_id']) {
    const r = await get(`${t}=eq.${OTHER}`);
    const ok = r.s === 200 && r.b.trim() === '[]';
    if (!ok) pass = false;
    console.log(ok ? 'ok  ' : 'FAIL', r.s, t.split('?')[0], r.b.slice(0, 60));
  }
  console.log(pass ? 'ISOLATION PASS' : 'ISOLATION FAIL — STOP THE RELEASE AND ROLL BACK');
})();
```
The token never leaves the tester's browser. Do not paste it anywhere.

## Rollback rule (any of these → roll back first, investigate after)
- Any failure in rows **1–6** (Pharma entries), **14** (no medicine/stock/bill/patient data in WhatsApp), **17** (STOP/consent), **18** (held), **19** (waiting step), **20–21** (shop isolation), **22–24** (old buttons, old roles, patient words).
- Any **security or consent** problem seen at any time, including outside this sheet: someone gets data or a button they should not, a STOP is ignored, or a held number gets a reply.
- Rollback = the "Rollback" steps above (loader back to `v131_b64` / `6ceafc9e…88ad` / `f_`), then a read-back.
