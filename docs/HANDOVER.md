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

## Key facts (don't re-discover)
- Code: GitHub Sridhar-2222/rx-at-your-fingertips (main syncs to Lovable automatically).
- Database: Supabase fsftbvchnifshndssowe (schemas public = Rx Fingertip, customer_vault = Vault). Free plan.
- Live site: rx-fingertip.lovable.app (Lovable project f3e49536…); publish is manual by the owner.
- Android: android-shell/ (Capacitor, appId com.rxfingertip.app); test APK built by the "Android test app" workflow.
- Simple screens: /simple (chemist and distributor), /photo-pilot (stock photos), /api/shortage-read (Gemini).
- Sai Stock is a separate live app on a different Supabase (zpbpacxsmztxtgnvigto) — do not touch.

## Log (newest first)
- 13 Nov 2026 · Claude · Owner asked Claude to repair Paperclip. Claude cannot reach the VPS (workspace network blocks it; no SSH key) and Claude in Chrome was not connected (owner on phone). Diagnosis from Paperclip docs: "not invokable" = agent paused / error / pending approval / terminated; Resume that falls back to paused usually = budget hard-stop or a failing adapter login (codex_local needs `codex login` on the VPS). VPS must be renewed (Paperclip lives there). Next: owner opens this chat on the laptop with Claude in Chrome so Claude can work in the Paperclip UI.
- 13 Nov 2026 · Claude · Owner asked for one plan combining Claude + ChatGPT: protect (Hostinger, Sai Stock DB owner) → sign-in emails → Publish → test → fix → verify dependencies (6b) → clean up → next features. Order of the tasks table above follows it.
- 13 Nov 2026 · Claude · Task 3 done and merged: role switch, Link distributor / My code (create_trade_invite / accept_trade_invite), "Type it" sends typed lines as a new order, distributor quantity box (respond_order partial). Checks green. Owner must Publish. Next: task 5. Also from ChatGPT review: keep google-places-search and Manus's Supabase connector (read-only if possible) until verified.
- 13 Nov 2026 · Claude · Created this board. Holding the baton for task 3. Next step: chemist/distributor switch on /simple.
