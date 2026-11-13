# Rx Fingertip — handover board (read this first, update it last)

Shared by Claude, ChatGPT/Codex and Manus. Whoever has credits picks up the next open task, works, and writes down
where they stopped before ending. The owner (Sridhar) decides priorities and approves anything destructive.

## Baton (only one helper changes code at a time)
| Holder | Since | Task | Branch |
| --- | --- | --- | --- |
| Claude | 13 Nov 2026 | Next: task 5 (remove instruction text under More) | claude/simple-chemist |

To take the baton: check the holder above has written "released" in the log below (or 24 h have passed with no log
entry), then put your name here in the same commit as your first change.

## Rules for every helper
1. Read this file, `docs/DIFFICULTIES.md` and `AGENTS.md` before doing anything.
2. Work on your own branch (`claude/...`, `codex/...`, `manus/...`), never directly on `main`. GitHub Checks must pass
   (tests, type check, build, database tests) before merging to `main`.
3. Never delete or reset projects, databases, tables, rows, files, functions, accounts, domains, DNS, keys or servers.
   Never publish, deploy, or renew/stop servers. These need the owner's written OK for that exact step.
4. No secrets in code, chats or this file.
5. Test only with the test accounts (sridharrenukunta91+chem / +dist / +patient … @gmail.com).
6. Owner's rule for screens: buttons only, no instruction text, feedback as a short flash message.
7. Don't write new audits, plans or registers. Update this file and DIFFICULTIES.md instead.
8. Before you stop (or when credits are low): add a log entry below — what you finished, what is half-done, the exact
   next step — commit and push. Release the baton if you are not continuing.

## Next tasks (top = most urgent)
| # | Task | Who can do it | State |
| --- | --- | --- | --- |
| 1 | Hostinger VPS hosts Paperclip (https://srv1982295.hstgr.cloud, page title "Paperclip", seen 13 Nov): RENEW before 15 Nov; inside check still useful | Owner | Renew — do not let expire |
| 1b | Paperclip RXF-1 blocked: assignee (ChatGPT agent) not invokable; recovery action 00ccf35d-… Diagnose in Paperclip UI (agent status, budget, Test environment, last run error); add a claude_local agent on the VPS (Claude Code CLI logged in with the owner's subscription), then reassign RXF-1 via the board recovery action | Owner + Claude via Claude in Chrome (laptop) | Open |
| 2 | Sign-in emails: Brevo domain rxfinger.com + GoDaddy DNS + Supabase SMTP + `{{ .Token }}` in templates | Manus, owner pastes SMTP key | Open |
| 3 | Simple screens: chemist/distributor switch; Link distributor / My code; "Type it" for unclear lines; partial qty | Claude | Done 13 Nov (needs Publish + phone test) |
| 4 | Test the loop with +chem/+dist (photo → order → confirm), stock photos, Android test app | Manus | Waiting on 2 |
| 5 | Remove instruction text from pages under "More" | Claude or Codex | Open |
| 6 | Order-confirmed notification to chemist (Android) | Claude or Codex | Open |
| 6b | Before cleanup: map each live app to its database; Manus Supabase connector read-only; Manus GitHub = Sridhar-2222 read-only (ChatGPT review) | ChatGPT reviews, Manus checks, owner approves | Open |
| 7 | Cleanup: delete items marked Remove in the owner's accounts doc, only after 6b | Owner | Waiting approval |
| 8 | Find owner email of Sai Stock's Supabase project zpbpacxsmztxtgnvigto | Owner / Manus | Open |
| 9 | Play Store release (needs android.keystore) | Claude/Codex after owner finds key | Blocked |
| 10 | Move hosting to Cloudflare (docs/hosting/CLOUDFLARE.md) | Owner + any helper | Later |

## Six-role plan — merged from Claude's and ChatGPT's proposals (13 Nov 2026; owner to confirm)

Roles: Chemist, Distributor, Patient, Hospital, Doctor, Owner/Admin (sixth role per ChatGPT's plan; Vault sits under Patient/Customer).
ChatGPT's list has 82 clips (C01… etc.); clip ids from that list are used in log entries.

| Lead | Roles | Branch prefix |
| --- | --- | --- |
| ChatGPT/Codex | Chemist, Patient (+ Vault), Owner/Admin | `codex/` |
| Claude | Distributor, Hospital, Doctor; shared foundation (sign-in/OTP, GitHub checks, deploy, Android app, photo-reading server routes) | `claude/` |

Clip cycle: diagnose -> fix (smallest change) -> test -> merge on green Checks -> owner publishes -> verify live -> one log line.
Statuses: Not inspected / Works (tested) / Fixed, needs publish / Fixed, verified live / Blocked (say by what).

### Already done by Claude on 12–13 Nov — test and mark, do not rebuild
- C11–C13 chemist shortage list -> order -> distributor confirmation: `/simple`, `/api/shortage-read` (merged; needs phone test)
- C05–C06 stock photos and label reading: `/photo-pilot` simplified; ML Kit in the Android shell (merged; needs phone test)
- Distributor: incoming orders, Supply / Not available / partial qty, My code (merged; needs phone test)
- Chemist/distributor linking by code; role switch for accounts with both shops
Claude hands the chemist half of `src/routes/_authenticated/simple.tsx` to the Chemist lead; the `DistributorSimple`, `IncomingOrder`
and `MyCode` components in that file stay with Claude. Say "shared: simple.tsx" in the log before editing it.

### Two points the owner must settle (they conflict between the plans)
1. **Screen style.** Owner's rule of 12 Nov: buttons only, no instruction text, no voice-guidance bar, flash messages; chemist home =
   two buttons + More. ChatGPT's plan: eight benefit buttons, benefit text first, optional voice instructions. Until the owner says
   otherwise the 12 Nov rule stands and `/simple` stays the chemist home.
2. **Deploying.** "Deploy" = the owner presses Publish in Lovable. Helpers merge to `main` on green Checks; nobody else publishes.

### Order
| Phase | Work | Lead | State |
| --- | --- | --- | --- |
| 1 | Sign-in codes (Brevo + GoDaddy + Supabase SMTP), GitHub access for Codex and Manus, checks | Claude; owner does DNS and pastes the SMTP key | Blocked on owner |
| 2 | Chemist C01–C04, then test C05–C13 | ChatGPT | Open |
| 3 | Distributor: stock import, bills, dues/ledger, returns | Claude | Orders done; rest open |
| 4 | Patient onboarding, medicine search, reminders, Vault | ChatGPT | Open |
| 5 | Hospital and Doctor | Claude | Open |
| 6 | Owner controls, security, Android release | Joint | Open |

### Rules between the leads
- Stay in your roles' files. Shared files — `site-shell.tsx`, `i18n.tsx`, `content.ts`, `auth*`, `routes/index.tsx`, `simple.tsx`,
  `routeTree.gen.ts`, `supabase/migrations/`, `android-shell/`, workflows — only after "shared: <file>" in the log; merge the same day.
- Migrations: one at a time, announced first; never applied to live without the owner's OK.
- One checkpoint place: this file's log. Issue #195 (older checkpoint issue) gets a one-line pointer here, not a second copy.
- If a lead is out of credits for 24 h, the other may take that lead's next clip (log it).

## Key facts (don't re-discover)
- Code: GitHub Sridhar-2222/rx-at-your-fingertips (main syncs to Lovable automatically).
- Database: Supabase fsftbvchnifshndssowe (schemas public = Rx Fingertip, customer_vault = Vault). Free plan.
- Live site: rx-fingertip.lovable.app (Lovable project f3e49536…); publish is manual by the owner.
- Android: android-shell/ (Capacitor, appId com.rxfingertip.app); test APK built by the "Android test app" workflow.
- Simple screens: /simple (chemist and distributor), /photo-pilot (stock photos), /api/shortage-read (Gemini).
- Sai Stock is a separate live app on a different Supabase (zpbpacxsmztxtgnvigto) — do not touch.

## Log (newest first)
- 13 Nov 2026 · Claude · Replaced the two-track section with one merged plan after ChatGPT's 82-clip proposal: ChatGPT leads Chemist, Patient/Vault, Owner; Claude leads Distributor, Hospital, Doctor and the shared foundation. Two open owner decisions listed (screen style, publishing). Claude's next clip: Distributor stock import (/stock-import) diagnose.
- 13 Nov 2026 · Claude · Owner asked for a six-role plan split between Claude and ChatGPT. Added the two-track section above (A: Chemist, Distributor, Patient, Android; B: Doctor, Hospital, Vault). Track B waits for ChatGPT/Codex to accept here.
- 13 Nov 2026 · Claude · Owner asked Claude to repair Paperclip. Claude cannot reach the VPS (workspace network blocks it; no SSH key) and Claude in Chrome was not connected (owner on phone). Diagnosis from Paperclip docs: "not invokable" = agent paused / error / pending approval / terminated; Resume that falls back to paused usually = budget hard-stop or a failing adapter login (codex_local needs `codex login` on the VPS). VPS must be renewed (Paperclip lives there). Next: owner opens this chat on the laptop with Claude in Chrome so Claude can work in the Paperclip UI.
- 13 Nov 2026 · Claude · Owner asked for one plan combining Claude + ChatGPT: protect (Hostinger, Sai Stock DB owner) → sign-in emails → Publish → test → fix → verify dependencies (6b) → clean up → next features. Order of the tasks table above follows it.
- 13 Nov 2026 · Claude · Task 3 done and merged: role switch, Link distributor / My code (create_trade_invite / accept_trade_invite), "Type it" sends typed lines as a new order, distributor quantity box (respond_order partial). Checks green. Owner must Publish. Next: task 5. Also from ChatGPT review: keep google-places-search and Manus's Supabase connector (read-only if possible) until verified.
- 13 Nov 2026 · Claude · Created this board. Holding the baton for task 3. Next step: chemist/distributor switch on /simple.
