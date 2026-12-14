# Bot v133r2 — Bharose Pharma only (answers supervisor review 7688181878)

Built from `origin/main` (verified live v131-r2 source). **Not deployed. No production writes. Loader not switched.**

## Scope
- In: CHEMIST words, the 💊 row, "Hi Chemist AI", STOCK, BILLING → ONE Bharose Pharma button (navigation only, rule 00).
- Out: no SQL, no migration, no Health Jobs routing or one-tap code (v132 is a later, separate slice).
- Files: `chemai.ts`, `pharma.ts`, `handler.ts`, tests (`pharma_test.ts`, `pharma_handler_test.ts`, `chemai_test.ts`, `entry_register_test.ts`, `handler_test.ts` v87 test), bundle.

## Fixes asked for
| Review point | Now |
|---|---|
| busy check caught errors as `false` | Typed words: busy → left to step; busy throws → left to step; no busy check wired → left to step (fail closed). Row tap / "Hi …" link are explicit and always answer. |
| CHEMIST could fall back to old Rx Desk (`roleScreen`) | Chemist entries never reach the Rx Desk blocks (`!pharmaScreen` guards); Rx Desk blocks now call `rxDesk` only for RX / RX DESK names. |
| held / STOP | Held → nothing for any entry. STOP still opts out; STOCK after STOP sends nothing. |
| patient / Temple isolation | MY CHEMIST still one `/my-shops` link; Temple row still `/temple/space`. |
| exact CTA for every alias | 16 aliases × Telugu and English contact: exact URL and exact button label. |
| old buttons | Old Rx Desk button ids in old chats never reach Bharose Pharma. |
| stale pharma.ts comment | Fixed. |

## Tests (Deno)
- Branch: 505 pass, 3 fail. Main (live source): 488 pass, the same 3 fail —
  chatflow default copy; MY CHEMIST shop hours; shop hours page. All pre-existing.
- `deno check`: only pre-existing `later.ts:87` TS2871.

## Package (built twice, identical)
- ver `v133r2`, CODE_SHA256 `01d06ac462b8d1d3cba6d1c08fe754e00518594e0c777a11e9d5c106508267fd`, CLIENT_NAME `Oy`,
  b64 chars 265972, b64 md5 `e08e19ddf8961ecc759e3045604d6011`.
- The stored `v133_b64` row is the REJECTED candidate and must not be used.

## Rollback / live readback (read-only, 14 Dec 2026)
- Loader smooth-responder **v193** → CODE_ID `v131_b64`, CODE_SHA256 `6ceafc9effae5ec96c1888cdc9cebade30ae7ab93b4158a2cb79c9e6e04d88ad`, CLIENT `f_`.
- `origin/main` rebuilds to that exact SHA; b64 md5 `45278a89268bb01e45b9e73f854fe9eb`, 264904 chars (matches the stored row).
- Further rollback: v130 `v130_b64` / `61dcdbf5ebe2461abd17dd7df45b29a7ceede23d0a5307c930376d98ce11d6b4` / `gy`.
- In-code rollback: `CHEMIST_OPENS = "rxdesk"` in `chemai.ts` restores the old CHEMIST reply.

## Still needed before live
Storing `v133r2_b64` (owner "apply"), then supervisor APPROVED DEPLOY for this SHA, then real-phone test.

---

# v133r3 — revisions for supervisor review 7690476574 (14 Dec 2026)

v133r2 was accepted for scope only. v133r3 is the release candidate. **Not deployed, not stored, no production writes.**
The stored rows `v133_b64` (rejected) and `v133r2_b64` (superseded) must not be deployed.

| Review point | Fix | Test |
|---|---|---|
| `WORDS[s]` plain object | `pharma.ts` uses a `Map` and `.get()` | `pharma_test.ts`: constructor, `__proto__`, toString, hasOwnProperty, valueOf, … (any case, with "please") → null; unrelated text → null |
| "Hi links always answer" unproven | Explicit = 💊 row **or "Hi/Hello/హాయ్/నమస్తే + chemist word"**. `roleFromWords` maps both to `hm.r.chemist`. A waiting step is left as it was, not cleared. | 8 Hi aliases (EN/TE) × free/busy/throws/throwsNow/missing/notBoolean → exact Pharma URL. "Hi RX desk" → Rx Desk. |
| real waiting-step preservation | A bare word with a waiting step is passed on unchanged | Shop sign-up waiting for NAME + "STOCK" → the step stores `{step:"area", name:"STOCK"}` (busy, throws, throwsNow, missing). The 💊 row with the same step waiting → Pharma button, step untouched. |
| synchronous throws | `pharmaBusy()` wraps the call in `Promise.resolve().then`; roleLog likewise | busy throws at once → waiting; roleLog throws at once or later → button still sent, `role_log_failed` logged |
| bounded latency | busy check limited to `PHARMA_BUSY_MS` = 2500 ms; slower → waiting (fail closed); non-boolean → waiting | `pharmaBusy` unit test: a 1 s lookup with a 30 ms limit → waiting in < 500 ms |
| CI evidence for bot tests | New CI job **`bot`** (`scripts/ci-bot.sh`): Deno tests, the 3 known failures listed by name (they also fail on main), any other failure fails the job; bundle built twice must match, and must equal the committed bundle | see the job log on the PR head |

## Package v133r3 (built twice, identical)
CODE_SHA256 `cdb2c1ae5b78b233f8c5e702f143bea2d2811c8840c19cb996f09e959714d1f5`, CLIENT_NAME `Py`, b64 chars 266052,
b64 md5 `d67970ae8fdb48400ea74cf464782fed`.

## Local test log
Branch: 510 passed, 3 failed. The 3 failures are the known ones above and are the same on main (488 passed, 3 failed).

## Live destinations (read-only, 14 Dec 2026 ~07:40 UTC)
- `…/Medical-Store-Final-Complete/app/` 200; `…/app/?open=stock` 200; `…/app/?open=billing` 200. The tests assert these exact URLs for each alias.
- `https://sridhar-2222.github.io/.well-known/assetlinks.json` returns 200, `application/json`, and lists `in.bharose.pharma`, SHA-256 `8E:C1:C6:7B:…:89:81`. This is the Pharma session's app. A real-phone test is still needed for App Link opening.

## Rollback readback (read-only, ~07:40 UTC)
- Edge function `smooth-responder`: **version 193**, ACTIVE, `CODE_ID "v131_b64"`, `CODE_SHA256 6ceafc9e…88ad`, `CLIENT_NAME "f_"`; ezbr_sha256 `3212b5c4c8ae6aae2e5cc2f66baf7d1bd20fd33152c4123ba5be0f3f5b12dcb9`.
- `bot_code_store` rows, each decoded (gunzip) and hashed here:
  - `v131_b64`: 264904 chars, md5 45278a89…, code sha 6ceafc9e…88ad = live
  - `v130_b64`: 264832 chars, md5 054f091c…, code sha 61dcdbf5…d6b4 (older rollback)
  - `v133_b64`: rejected, code sha e63d744d…
  - `v133r2_b64`: superseded, code sha 01d06ac4…, stored 05:58 UTC after the owner's "apply"

---

# v133r4 — role log bounded (supervisor note, 14 Dec 2026 ~10:30 UTC)

The supervisor found one remaining issue: the role log caught errors but had no time limit, so it could delay the reply.
The fix waits for the role log at most `PHARMA_LOG_MS` = 1500 ms (`pharmaBounded`). After that the button is sent anyway, `role_log_slow` is logged, and the write finishes in the background.
Test: a role log that takes 10 s still gets the Pharma button out within the bound, and `pharmaBounded` returns ok / failed / slow.
Local: 511 passed, 3 known failures. Bundle built twice, identical.
Package **v133r4**: CODE_SHA256 `a9c0f3c581d56b19f2458c8058877465f3ce48e2d9905e21bf01aa477cbcd22c`, CLIENT `Ay`, 266080 chars, md5 `2b7b1117ba2b3965653d5284546ca4c1`.
Not stored, not deployed. v133r4 supersedes v133r3, which was never stored.

---

# v133r4 navigation-only candidate (branch `claude/bot-v133r4-nav-only`, review 7701498824)

Another session pushed `8edd6a11` ("bot v134: PIN reply and signed-in Stock/Billing links") onto the #839 branch. That is new scope (v134), so #839 no longer holds only v133r4. **The v133r4 candidate is kept on its own branch, starting from `36ec05ad`, the last v133r4 commit.**
This branch changes only `scripts/ci-bot.sh` and evidence files. The bot source and bundle are byte-identical to `36ec05ad`, so the package sha is still `a9c0f3c5…d22c`.

**CI script now fails closed:**
- it records Deno's exit status itself instead of letting a pipe hide it;
- it fails when there is no summary line, the summary can't be parsed, or zero tests ran;
- it fails when the number of parsed failure names differs from the summary's failed count;
- it fails when the exit status and the failure count disagree, or when any failing test is not in the known list;
- the bundle must be built twice identically and must equal the committed bundle.

**Negative check:** with one deliberately failing test added, the script exits 1 with `NEW failing bot test: zz deliberate new failure` and `RESULT: FAIL`.
**Main baseline** (`4ade1ea0`, same script): `488 passed | 3 failed`, all three known, RESULT PASS. The log is in `docs/evidence/logs/v133r4-main-baseline.txt`.

---

# Release evidence for review 7705254237 (PR #840)

**CI script (`scripts/ci-bot.sh`):**
- Deno's exit status must be exactly 0 (no failures) or exactly 1 (test failures); any other value is an abnormal end and fails the job.
- At least `MIN_TESTS` = 514 tests must run (511 passed + 3 known).
- **Typecheck baseline:** `deno check` runs on index.ts (production code and every file it imports) and on the Pharma, chemai and entry-register tests. The only error allowed is `TS2871 later.ts:87`, which is pre-existing on main. The bot test files that already have type errors on main are outside this check.
- Deno is pinned to v2.9.9 in CI.

**Negative checks (run locally):**
- A deliberate type error in pharma.ts → `type errors: TS2322 pharma.ts:52`, `RESULT: FAIL`, exit 1.
- A test that calls `Deno.exit(3)` → Deno reports it as a failed test → `NEW failing bot test: zz abnormal end`, `RESULT: FAIL`, exit 1.
- Earlier: one extra failing test → FAIL.

**Destination sign-in and shop isolation (independent, read-only, 16:30 UTC):**
- A fresh browser at 360 px opened `/app/`, `/app/?open=stock` and `/app/?open=billing`. Each showed only the sign-in form, and none requested `stock_batches`, `sales_bills` or `customers`. The `?open=` value was saved for after sign-in as `stock` and `bill`.
- Pharma database (xeedfxkxecegmkxuqpti), checked from its catalog:
  - businesses, business_members, stock_batches, customers, sales_bills, stock_ledger, schedule_register and helpdesk_admins all have RLS on;
  - `anon` has no SELECT grant on any of them, and there are 0 anon or public policies;
  - read policies are `authenticated` only, using `is_member(business_id)` (businesses: `is_member(id) OR is_helpdesk()`), so a signed-in user sees only shops they belong to.
- Gap found: the live sign-in page now offers "Mobile + PIN — ask for your PIN on WhatsApp". v131 (live) and v133r4 do not answer PIN; that is the unreviewed v134 scope. Email sign-in works. This is recorded in the phone-test sheet.

**Package, loader and rollback (readback 16:32 UTC):**
- `v133r4_b64`: 266080 chars, md5 2b7b1117ba2b3965653d5284546ca4c1, gunzip sha256 **a9c0f3c581d56b19f2458c8058877465f3ce48e2d9905e21bf01aa477cbcd22c**. This equals the gunzip of the committed `bundle/v133r4.b64`.
- `v131_b64`: gunzip sha256 **6ceafc9effae5ec96c1888cdc9cebade30ae7ab93b4158a2cb79c9e6e04d88ad**, the rollback target, which equals what the live loader expects.
- `v130_b64`: 61dcdbf5ebe2461abd17dd7df45b29a7ceede23d0a5307c930376d98ce11d6b4.
- Live loader `smooth-responder`: version 195, ACTIVE, ezbr 3212b5c4c8ae6aae2e5cc2f66baf7d1bd20fd33152c4123ba5be0f3f5b12dcb9, `CODE_ID "v131_b64"`, `CODE_SHA256 6ceafc9e…88ad`, `CLIENT_NAME "f_"`. **Live = v131.**
