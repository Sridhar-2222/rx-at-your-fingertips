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
