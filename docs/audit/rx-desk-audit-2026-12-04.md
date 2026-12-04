# Rx Desk audit and build — 4 Dec 2026 (job card "RX FINGERTIP CUSTOMER-CENTRIC REDESIGN")

Branch `claude/rx-desk-customer-centric`. Nothing deleted, no customer data touched, no paid service added.

## 1. What already existed (retained, reused, not changed)

| Job-card need | Existing screen / data reused | Goal button |
| --- | --- | --- |
| Shortage book | `/shortages` (`shortage_items`) | Increase sales |
| Out of stock, running out, refills, uncollected | `/today` (morning list `morning-list.ts`) | Increase sales |
| Patient refill / orders | `/patient-orders` | Increase sales |
| Medicine availability | `/shop-stock` | Increase sales |
| Distributor dues, returns credit | `/orders?task=dues`, `/orders?task=returns` (`stock_returns.credit_amount`) | Save money |
| Non-moving stock | `/today` (slow movers) | Save money |
| Expiry, stock discrepancies | `/stock-records`, `/shop-stock` (`stock_checks`) | Reduce losses |
| Invoice verification | `/purchase-invoice`, `/photo-check` (existing OCR/photo reader) | Reduce losses |
| Staff, attendance, team commands | `/biz/attendance`, `/commands` (`business_members` roles owner/admin/staff) | Delegate work |
| Sales, profit, GST, monthly | `/biz/summary`, `/biz/monthly`, `/stock-report`, `/gst-books` | Business health |
| Voice | `useListen` / `OnlineAsk` (phone's own speech), `/talk` voice desk | Assistant, staff "Ask AI" |
| Photos | `compressImage` (shrinks on the phone before upload) | Evidence photos |
| All chemist screens | `reach-home.ts` chemist areas | All tools |

## 2. Not built before (gaps)

- No task / delegation / evidence table — **added** (`rxd_tasks`, migration below).
- No pharmacist flag for regulated duties — **added** (`rxd_staff.pharmacist`, owner marks it).
- No benefits ledger — **added** (`rxd_benefits`, estimated vs realised).
- "Asked for but not stocked" (lost sales) log — covered by the new task kind *Record unavailable medicines*.
- Purchase schemes — **not built**; shown as "Not built yet" (no link) under Save money.
- Pending credit notes as such — not built; the briefing shows returns waiting and credit already agreed from `stock_returns`.

## 3. New (this branch)

- `/rx-desk` — owner home: voice/typed assistant, six goal buttons (Telugu + English), today's top actions, staff tasks, benefits, All tools, Start. Staff see **My work** only (RLS: only rows assigned to them).
- `/rx-desk/goal/$goal` — existing screens for that goal + work that can be handed to staff.
- `/rx-desk/tasks` — give work by voice/typing/tapping (rules-based reader, the owner always confirms); board: problems first, to verify, overdue, open, to close, done.
- Staff task card — start, numbers, photo (camera), "not sure", send; automatic checks shown before sending.
- Owner review — evidence, photos, automatic check; **Verify** (reason required if checks failed; never by the assignee) or **Send back** (note required); then Complete.
- `/rx-desk/benefits` — five benefit kinds, realised and estimated side by side, never added; realised linked to a task needs it verified; time saved from tasks shown as an estimate only.
- `/rx-desk/brief` — daily briefing (6 sections), read aloud, sources that failed are named.
- `/rx-desk/staff-list` — add staff (existing `add_business_member`), mark qualified pharmacist.
- `/rx-desk/start` — one problem, one employee, one task; no computer needed.
- `/rx-desk/tools` — every chemist screen.
- Bot-only mode: `RX_DESK_OPEN` in `src/lib/bot-only.ts` reopens `/rx-desk`, `/talk` and the chemist work screens the goals/All tools open (sign-in and shop membership still required). Patient-side links stay with the bot. Set `RX_DESK_OPEN = false` to hide again. Landing screen has "Chemist owner or staff? Open Rx Desk".

## 4. Database (APPLIED LIVE 4 Dec 2026 as 20261204180240_rx_desk_delegation)

`supabase/migrations/20261204180240_rx_desk_delegation.sql` — additive only: tables `rxd_staff`, `rxd_tasks`, `rxd_benefits`, private bucket `rxd-evidence` (10 MB, images/PDF), checked functions `rxd_*`. RLS: owner/admin see the shop's tasks; staff only their own; benefits owner/admin only; another shop sees nothing. Rollback: drop the three tables, the bucket policies and the `rxd_*` functions (no existing object changes).

## 5. Tests

- `supabase/tests/99zzb_rx_desk.sql` — 54 checks pass on local Postgres 16 (shop isolation, staff see only own tasks, pharmacist-only work, assignee cannot verify own task, failed checks need a reason, photos must be in the task's folder, realised benefit needs a verified task, no double counting).
- `bun test src/lib` — 1505 pass (31 new Rx Desk tests). `tsc --noEmit` clean. `vite build` OK.
- `scripts/rx-desk-ui-check.cjs` — 12/12 steps at phone size (390×844) with **stand-in data** (no live calls): owner home, goal page, typed task, pharmacist block, staff submit with checks, owner review, verify with reason, complete, record benefit, briefing, All tools, Telugu home, "not switched on" state.
- **Not done:** real Android phone test, live test on Shop 33 / Mega (needs the database step and publish).

## 6. Design note (conflict flagged)

The job card asks for a premium dark theme. Owner decisions of 21 and 29 Nov removed dark colours from the app. The dark look is therefore scoped to `/rx-desk` screens only; the rest of the app is unchanged. Owner to confirm.
