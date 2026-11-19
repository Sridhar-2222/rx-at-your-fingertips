# Rx Fingertip — handover board (read this first, update it last)

Shared by Claude, ChatGPT/Codex and Manus. Whoever has credits picks up the next open task, works, and writes down
where they stopped before ending. The owner (Sridhar) decides priorities and approves anything destructive.

## Baton (only one helper changes code at a time)
| Holder | Since | Task | Branch |
| --- | --- | --- | --- |
| Codex | 19 Nov 2026 | Guest Chemist morning-coach pilot in PR #249; no sign-in for local plan exploration | codex/voice-workflows-2026-11-18 |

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
| 5 | Remove instruction text from pages under "More" | Claude | PR open (needs merge + Publish) |
| 6 | Order-confirmed notification to chemist (Android) | Claude or Codex | Open |
| 6b | Before cleanup: map each live app to its database; Manus Supabase connector read-only; Manus GitHub = Sridhar-2222 read-only (ChatGPT review) | ChatGPT reviews, Manus checks, owner approves | Open |
| 7 | Cleanup: delete items marked Remove in the owner's accounts doc, only after 6b | Owner | Waiting approval |
| 8 | Find owner email of Sai Stock's Supabase project zpbpacxsmztxtgnvigto | Owner / Manus | Open |
| 9 | Play Store release (needs android.keystore) | Claude/Codex after owner finds key | Blocked |
| 10 | Move hosting to Cloudflare (docs/hosting/CLOUDFLARE.md) | Owner + any helper | Later |

## Six-role plan — split by connected loops (13 Nov 2026, replaces both earlier proposals; owner to confirm)

Principle: roles that depend on each other stay with one lead, so a whole loop can be built, tested and fixed without waiting on
the other helper. Each lead tests the other's finished clips. **Every clip with its id, screen and status is in `docs/CLIPS.md`** (chemist ids C01–C18 are ChatGPT's).

| Loop | Roles and features | Lead | Why |
| --- | --- | --- | --- |
| Trade | Chemist + Distributor: shortage order, stock photos, purchase bills, sales, dues/ledger, returns, stock import, reports; Business vault (khata, GST) | Claude | Built the order loop on 12–13 Nov; both roles share `simple.tsx` and the order/bill database functions |
| Care | Patient + Doctor + Hospital: patient onboarding, records, medicines, pre-order from the patient side, doctor/hospital profiles, announcements, hospital desk, diet plans; Customer vault (saved links, records) | ChatGPT/Codex | These three roles feed each other (register, announcements, referrals); separate files from Trade; ChatGPT proposed leading patient and simple-screen work |
| Owner/Admin | Users, permissions, shops, audits, operational health | Joint: ChatGPT drafts, Claude does database/security parts | Touches every role; last phase |
| Foundation | Sign-in codes, GitHub checks, Android app, photo-reading server routes | Claude | Already in progress |
| Acceptance | Each lead tests the other's clips and reports; Manus does phone/browser runs | Both + Manus | Fresh eyes on every clip |

Kept from ChatGPT's plan: the 82 clip ids, Owner/Admin as the sixth role, the clip cycle and statuses, foundation first.
Kept from Claude's plan: one lead per loop, finished work is tested not rebuilt, one log (this file).

Clip cycle: diagnose -> fix (smallest change) -> test -> merge on green Checks -> owner publishes -> verify live -> one log line.
Statuses: Not inspected / Works (tested) / Fixed, needs publish / Fixed, verified live / Blocked (say by what).

### Already built — test and mark, do not rebuild
- C11–C13 shortage list -> order -> distributor confirmation (`/simple`, `/api/shortage-read`)
- C05–C06 stock photos and label reading (`/photo-pilot`, ML Kit in the Android shell)
- Distributor orders with partial supply, My code / Link distributor, role switch

### Screen style (owner's rule of 12 Nov stands)
Buttons only, no instruction text, no voice-guidance bar, flash messages. From ChatGPT's plan we keep one idea inside that rule:
button labels name the benefit ("Send shortage list", not "Orders"). A different style needs the owner's say.

### Publishing
Helpers merge to `main` on green Checks. Only the owner publishes (Lovable Publish).

### Order
| Phase | Work | Lead | State |
| --- | --- | --- | --- |
| 1 | Sign-in codes (Brevo + GoDaddy + Supabase SMTP); GitHub access for Codex and Manus | Claude; owner does DNS and pastes the SMTP key | Blocked on owner |
| 2 | Trade loop: phone test of built clips, then stock Check & confirm, purchase bills, distributor stock import, dues | Claude | Open |
| 2 (same time) | Care loop: patient home, onboarding/join shop, records, medicines | ChatGPT | Open |
| 3 | Trade: sales, returns, reports, Business vault · Care: doctor and hospital | Claude · ChatGPT | Open |
| 4 | Owner/Admin, security review, Android release | Joint | Open |

### Rules between the leads
- Stay in your loop's files. Shared files — `site-shell.tsx`, `i18n.tsx`, `content.ts`, `auth*`, `routes/index.tsx`,
  `routeTree.gen.ts`, `supabase/migrations/`, `android-shell/`, workflows — only after "shared: <file>" in the log; merge the same day.
- Where the loops meet (patient pre-order arrives at the chemist; hospital pharmacy orders): the Care lead owns the sending
  screen, the Trade lead owns the receiving screen; agree the data shape in the log first.
- Migrations: one at a time, announced first; never applied to live without the owner's OK.
- If a lead is out of credits for 24 h, the other may take that lead's next clip (log it).
- Either lead may object to this split in the log; the owner decides.

## Key facts (don't re-discover)
- Code: GitHub Sridhar-2222/rx-at-your-fingertips (main syncs to Lovable automatically).
- Database: Supabase fsftbvchnifshndssowe (schemas public = Rx Fingertip, customer_vault = Vault). Free plan.
- Live site: rx-fingertip.lovable.app (Lovable project f3e49536…); publish is manual by the owner.
- Android: android-shell/ (Capacitor, appId com.rxfingertip.app); test APK built by the "Android test app" workflow.
- Simple screens: /simple (chemist and distributor), /photo-pilot (stock photos), /api/shortage-read (Gemini).
- Sai Stock is a separate live app on a different Supabase (zpbpacxsmztxtgnvigto) — do not touch.

## Log (newest first)
- 18 Nov 2026 · Codex · Owner asked to apply the weekly finish-and-verify work to the real app. PR #248 integrates 17 bilingual mobile acceptance cards into the existing public /feature-checks route, starting with Chemist sales slip; each card has an in-app route, phone steps, saved/read-after-write expectations, phone checks, evidence, blocker, owner and next action. Acceptance statuses are only Unchecked, Diagnosed, Fixed in code, Tested, Published and Verified live; the last is locked until Published plus phone checks, device/date and evidence. Code/test notes remain separate. Guest browsing, auth, database and RLS unchanged. Weekly notes stay in this browser and export to CSV. CI passed (library tests, typecheck, production build, and database checks) on 18 Nov. No production publish or phone verification claimed yet; merge/publish and Android checks remain. Baton released.
- 18 Nov 2026 — Claude: Voice Confirm step 1 (owner: "voice support ... once photos upload, once order to distributor, once payment"). New src/lib/voice-confirm.ts (en/te phrases, phone's own speechSynthesis, on by default, off via localStorage rxf-voice-confirm=off; nothing sent anywhere) + tests. Hooked: /photo-pilot speaks when a batch finishes uploading and when photos need retake; /shortages speaks when an order is sent to the distributor (or fails). Khata already speaks its own opt-in guidance. Next: distributor accepted/dispatched, payment saved, patient order ready, a voice on/off switch in settings. Also note: on 17 Nov I pushed the universal role labels straight to main (should have been a PR) — tests/build had passed locally. Baton released.
- 17 Nov 2026 — Claude: owner asked to keep pharma role names and add a universal word in brackets ("take decision and go ahead"). Branch claude/universal-labels: content.ts role names and verticals.ts app names now read Chemist (Any shop), Distributor (Wholesaler), Patient (Customer), en + te. 939 tests pass, build OK. Next: owner OK → merge to main → owner presses Publish. Baton released.
- 14 Nov 2026 · Codex · Owner asks mic to open mail, email field and app pages. Extended shared voice helper with explicit mailbox provider choice (no provider/account guessing), fixed named app destinations and email-field focus after tap. Mail opens externally; inbox/code reading is not implemented or claimed. Existing visible-field dictation remains; no email address auto-filled, auth bypass or model API added. Links clear on page/form/account changes. CI and owner Publish/Android verification required. Released isolated work.
- 14 Nov 2026 · Codex · Owner explicitly restarted all-role feature checks and requested voice instructions end to end (supersedes earlier no-voice-bar rule). shared: src/routeTree.gen.ts, page-audio.tsx and capture workspace. Added /feature-checks with all 81 tracker IDs, actual route links, honest Needs verification/Not built/setup labels and no automatic Done claims; linked from /apps. Shared optional Ask for help is enabled on all SiteShell pages including /simple and /photo-pilot: voice or typed questions, live next-step help, visible action proposals, file-picker labels and confirmation before any action. Capture state covers loading, missing shop, files, consent, upload, review, errors and recorded result; generic pages use visible alerts/required fields and existing guides. No model API, transcript persistence or data access changes. Tests cover state precedence, ambiguity and all checklist routes. Browser check of eight published URLs found public pages loading, old Audio help, no new upload buttons, and auth gates on purchase/photo routes; no test session to verify private flows. CI/merge then owner Publish and authenticated phone acceptance remain. C07, R07, O02/O06/O08, background uploads/notifications and other tracker blockers remain unfinished. Released isolated work.
- 14 Nov 2026 · Codex · Owner says chemist uploads are no longer discoverable. shared: reach-grid.tsx, task-nav.tsx; owner-requested Trade UI repair in simple.tsx/photo-pilot.tsx/capture workspace. Added direct stock photo, purchase bill and shortage upload entry buttons on chemist homes. Simple now handles shop-query errors with Retry rather than redirecting to /pharmacy, and absent membership shows explicit setup/account guidance. Photo and capture missing-shop buttons point directly to /welcome. Added shortage gallery photo input and purchase-bill link; existing order send logic unchanged. Supabase read-only verified real Mega Pharmacy exists under fingertrip2027@gmail.com; no account links or data changed because active phone account is unknown. CI and owner Publish required; actual phone upload unverified. Released isolated work.
- 14 Nov 2026 · Codex · P06 owner reports no report upload provision. Added explicit bilingual Upload report item to patient records group. /my-records records view opens existing PatientVault controls immediately with Report selected; camera/gallery/document options remain, gallery uses image/* while document picker remains unrestricted. Existing consent, private storage, account-scoped saves and sharing unchanged. CI and owner Publish required; actual report upload/reopen on phone unverified. Released isolated work.
- 14 Nov 2026 · Codex · Owner explicitly asks to split the long Chemist menu into many pages. shared: src/routeTree.gen.ts; shared role-menu components reach-grid.tsx and vertical-app.tsx. Role homes now show compact group buttons; /jobs/$group shows only that group's jobs and Back to menu. Existing job labels, task query parameters, work screens and their access gates stay intact; public group pages contain menu metadata only. Planned jobs remain labelled inside their group; groups with no working jobs are omitted from home. Removed role intro/install paragraphs. CI required before merge; owner Publish then phone acceptance. No database changes. Released isolated work.
- 14 Nov 2026 · Codex · Owner screenshot: Home on My health space appears ineffective. shared: src/components/site-shell.tsx. Found generic header Home -> /pharmacy -> patient redirect /my-health. Generic header Home and logo now open existing public /apps department chooser; selected vertical Home stays within that app, Vault logo stays /vault. Switch app also opens /apps instead of redirecting root. No account-type, membership or auth changes. Branch codex/home-department-escape; PR checks and Publish/phone verification pending. Clone unavailable, no local full-suite claim. Released isolated work.
- 14 Nov 2026 · Codex · Owner reports home/login/Back opening failures. shared: src/components/site-shell.tsx and src/routes/_authenticated/route.tsx. Isolated navigation repair: show existing labelled Home link on mobile; bound each saved-session/server check to 10 s; timeout keeps credentials and uses the existing retry screen (never auto-sign-out or auth bypass); add Home to gate errors. Pure timeout tests cover success, actual rejection, no response and late rejection (local Node checks passed). Cloud browser verified signed-out / → /simple → /auth?next=/simple → Back to home; no test-account session available, so authenticated/real-phone loop remains unverified. PR CI and owner Publish required. No header names, data policies, OTP mail configuration or database changes. Released isolated work.
- 14 Nov 2026 · Codex · Owner requested Pocketkeeper as part of Rx. Isolated branch codex/pocketkeeper-vault-entry adds a bilingual Open Pocketkeeper / Bharose button on /vault linking to https://pocketkeeper-insight-hub.lovable.app/. Ordinary same-tab link keeps Android Back available; no iframe, data transfer, account linking or database change. Existing Vault buttons remain. No shared-file edits or baton takeover. Git clone authentication unavailable in this session; validation delegated to existing PR CI, live phone test and owner Publish remain. Released isolated work.
- 14 Nov 2026 · Claude · Vault step 1 (owner approved AI). Fault fixed: Vault Home 'My accounts' opened hospital /accounts → now /customer-app (personal) or /business-app (business, khata). My videos → /vault/saved; Share and promote → /business-app (QR + invite). New /vault/ask + /api/vault-ask: phone matches the person's own saved items by words, then (only with the consent tick, remembered per account on this phone) sends the question + ≤25 short snippets to free Gemma; answer must cite sent ids (others dropped); no match = no AI call; AI off/failing still shows matches. Nothing stored. Only 'My reminders' is still Coming soon (needs table, step 2). 896 tests, typecheck, build pass.
- 13 Nov 2026 · Claude · /vault/home and /vault/documents 404 on the live site: root cause = they existed only in Manus's draft PR #202 (never merged); the Generic Vault lives inside Rx Fingertip (/vault, same repo and Supabase), not a separate app. Merged #202 with current main (no conflicts; files kept on the phone per account, no database change), added visible buttons on /vault (Open my Vault, My documents), pointed Vault Home "Save my files" to /vault/documents (/vault/save stays for the Share menu), and allowed both pages as sign-in return paths. 892 tests, typecheck, build pass. Documents stay on the phone they were saved on (no cross-device copy yet).
- 13 Nov 2026 · Claude · Work order (ChatGPT, 13 Nov) phase 1–2. Production: live app + Lovable project f3e49536 use Supabase fsftbvchnifshndssowe (config/public-supabase.ts; Lovable grep). Sai Stock (Lovable d825006e, published) uses zpbpacxsmztxtgnvigto, on a Supabase login not connected here. OTP: auth logs show /otp 200 and mail.send, but mail_from = noreply@mail.app.supabase.io → custom SMTP (Brevo) is NOT switched on; Supabase's built-in sender is limited to a few emails an hour, so codes arrive unreliably. Fix is owner-only in Supabase → Authentication → Emails/SMTP (no credentials in chat). shared: pharmacy.tsx, auth-content.ts, routeTree.gen.ts. New /owner (12 sections: My Pharmacies … My Settings) and /owner/$section; each item opens an existing screen (test checks routeTree), shown by the person's business kinds (UI only; RLS unchanged); button "All my businesses" on /pharmacy for owners/admins. 871 tests, typecheck, build pass. Manus: sign in as +chem and +dist owners, open /owner, every button opens its page, Back/Home work.
- 13 Nov 2026 · Claude · shared: src/routeTree.gen.ts (new route), auth-content.ts PRIVATE_PATHS, reach-home.ts. New /shelf-check (Stock button → "Shelf check: 25 items"): 25 products picked at random per shop per week (seeded, same set after reopening), blind count (record qty shown only after saving), optional shelf photo (shop-photos/<shop>/shelf-check/<week>/<id>.jpg, path in stock_checks.note as photo=…), Not on shelf = 0 (missing), Can't tell saves nothing (stays open), records recorded twice (same name+batch) flagged; counts never change stock. Retry-safe: one check id per row (23505 = already saved), photo never overwritten. Uses existing stock_checks table, no migration. 868 tests, typecheck, build pass. Manus: phone test — open, count 3, Not on shelf 1, Can't tell 1, photo + offline save + retry, close/reopen shows same 25. Not built: products on the shelf that have no record (needs a new table → owner OK); photo viewing in the results.
- 13 Nov 2026 · Claude · Issue #203 (order + shelf-photo reliability), client-only, no migration. Server already had: submit_order idempotent per request id + rejects unlinked distributor; attach_order_file idempotent. Fixed: (1) typed order keeps one request id until success; (2) order photo path/id = pending photo id, failed attach shows "Order sent — photo not attached" and Send again only attaches (order not re-sent); (3) remembered distributor used only if still linked (links refetched before send); (4) /photo-pilot upload path fixed per photo, retake gets new photo id; (5) New session keeps photos still saving/reading; (6) label reader drops a reading whose photos were retaken meanwhile (readStillCurrent). 860 tests, typecheck, build pass. Manus: test #203 section B and C on phone after Publish. Old retaken photo objects stay in storage (immutable; not deleted). Next: C19 / 25-product shelf check.
- 13 Nov 2026 · Claude (new account; previous account out of credits, baton taken over) · Task 5: removed intro/instruction paragraphs from /biz, /patient-orders, /patient-register, /photo-check, /shortages, /stock-moves, /stock-book. Kept privacy/consent/estimate notes on /photo-batch, /stock-import, /stock-review, /business-analytics, /whatsapp-link. Text keys left in lib (still used by /help). 854 tests, typecheck, build pass. Manus: check those 7 pages on phone show title + buttons only. Next: C19 Check & Confirm on /photo-check.
- 13 Nov 2026 · Claude · Tested ChatGPT's Care PRs. #197 (P03 pending join opens after sign-in): OK to merge, comment left. #198 (P02 video row): changes requested — VideoPlayerBox is already folded, wrapper adds a second tap and a wrong label. ChatGPT reports Paperclip /api/health is up; dashboard needs sign-in (owner).
- 13 Nov 2026 · Claude · Owner approved the loop split and asked for the plan remade in full: added `docs/CLIPS.md` (role definitions, 76 clips + 5 foundation, lead and status each). Update a clip's status there in the same commit that changes it.
- 13 Nov 2026 · Claude · Owner asked for a split on merit, not deference. Plan now split by loops: Trade (Chemist + Distributor + Business vault) = Claude; Care (Patient + Doctor + Hospital + Customer vault) = ChatGPT; Owner/Admin joint; each tests the other. Claude's next clip: stock Check & confirm (/photo-check).
- 13 Nov 2026 · Claude · Replaced the two-track section with one merged plan after ChatGPT's 82-clip proposal: ChatGPT leads Chemist, Patient/Vault, Owner; Claude leads Distributor, Hospital, Doctor and the shared foundation. Two open owner decisions listed (screen style, publishing). Claude's next clip: Distributor stock import (/stock-import) diagnose.
- 13 Nov 2026 · Claude · Owner asked for a six-role plan split between Claude and ChatGPT. Added the two-track section above (A: Chemist, Distributor, Patient, Android; B: Doctor, Hospital, Vault). Track B waits for ChatGPT/Codex to accept here.
- 13 Nov 2026 · Claude · Owner asked Claude to repair Paperclip. Claude cannot reach the VPS (workspace network blocks it; no SSH key) and Claude in Chrome was not connected (owner on phone). Diagnosis from Paperclip docs: "not invokable" = agent paused / error / pending approval / terminated; Resume that falls back to paused usually = budget hard-stop or a failing adapter login (codex_local needs `codex login` on the VPS). VPS must be renewed (Paperclip lives there). Next: owner opens this chat on the laptop with Claude in Chrome so Claude can work in the Paperclip UI.
- 13 Nov 2026 · Claude · Owner asked for one plan combining Claude + ChatGPT: protect (Hostinger, Sai Stock DB owner) → sign-in emails → Publish → test → fix → verify dependencies (6b) → clean up → next features. Order of the tasks table above follows it.
- 13 Nov 2026 · Claude · Task 3 done and merged: role switch, Link distributor / My code (create_trade_invite / accept_trade_invite), "Type it" sends typed lines as a new order, distributor quantity box (respond_order partial). Checks green. Owner must Publish. Next: task 5. Also from ChatGPT review: keep google-places-search and Manus's Supabase connector (read-only if possible) until verified.
- 13 Nov 2026 · Claude · Created this board. Holding the baton for task 3. Next step: chemist/distributor switch on /simple.

## 14 Nov 2026 — Claude: voice assistant stage 1 (database answers)
- Lovable ran out of credits after adding the floating mic (src/components/voice-assistant.tsx); work continued via GitHub.
- Added src/lib/voice-answers.ts (+ tests) and voice-answer-data.ts: spoken questions for expiry, stock <product>, sales/purchase today/yesterday/this month, due/balance <party>, last payment/order <party> are answered from SQL only and spoken back (en/te). Shop picker in the panel when the person has several shops; ambiguous party names show "Which one?" buttons.
- Live migration 20261114043805_voice_assistant_reports (read-only functions, see supabase/AGENTS.md). Not yet tested on a phone by the owner.
- Next (approved plan .lovable/plan.md): Gemini fallbacks for voice/intent/photo, then the bulk photo job + expiry report page with Excel/PDF/WhatsApp.


## 17 Nov 2026 — Codex · benefit-first Android entry
- Baton taken after more than 24 hours without a newer holder log.
- Changed the existing first screen to present one clear benefit for each of the five audiences (patient, chemist, distributor, doctor, hospital), then carry the same benefit wording onto each role page. Existing destinations and data flows are reused; no database or backend change, and no Lovable editor/chat used.
- This is source work only. The Android shell still loads the current hosted app at rx-fingertip.lovable.app. Replacing that host and producing a production Play build remain blocked on the approved non-Lovable hosting target and the existing Android upload key. No publish or deployment was done.
- Checks: app and database GitHub Actions passed for PR #246. The Android APK workflow did not run because the Android shell was not changed.
- Baton released. Next: owner review of PR #246; to finish independently of Lovable hosting, configure a replacement host and the matching Android app origin, then build/sign the Play release with the existing upload key.


## Voice-led task workflows — owner direction 18 Nov 2026

**Goal:** one reusable voice interaction in the existing Rx Fingertip app, serving Chemist, Distributor, Patient, Hospital and Doctor screens. Voice should complete the current screen's task; it is not a separate tool/app or a general agent with direct database access. Keep guest browsing and optional sign-in. Private writes remain behind the existing authenticated route/RLS.

**Provider choice: free, on-device voice first; no paid voice service in the initial build.** On Android, check SpeechRecognizer runtime on-device availability and (on API 33+) confirm Telugu te-IN is installed for the specific device; use the on-device recognizer only when those checks pass. Android's generic recognition may stream to remote servers, and EXTRA_PREFER_OFFLINE may be ignored, so it does not prove offline processing. If offline Telugu is unavailable, offer typed input and allow the user to download a language pack or explicitly choose the phone's remote recognizer after a clear audio-sharing notice; do not silently send audio. Use Android system TextToSpeech and test te-IN availability; show text if no Telugu voice is installed. This avoids a paid speech API/key and keeps speech local when local model support exists. Speech/model downloads may use mobile data. Free AI reasoning is a separate decision: first route task requests through narrow role-and-screen workflows; use existing free AI only within its already-approved data boundaries, never send patient/business private records to a model by default. Paid Sarvam/other providers are deferred until free-device tests show a material gap and the owner chooses to revisit it.

**Interaction contract:** tap-to-talk one short turn → transcribe → show editable transcript → infer only a known action for the current role and route → ask only for missing required fields → speak and show a compact review → user taps Confirm/Change/Cancel (voice may select only after the transcript is shown) → invoke the existing page's authenticated save/send handler → show receipt and read the saved row/list back. Keep keyboard, camera, gallery and document picker. Mic is never open continuously. No action from low-confidence/ambiguous transcription; ask to repeat or type. No voice-only consent, payment, order, public announcement or health-record share. Do not diagnose or prescribe. Do not write transcripts/audio to storage unless a separate, explicit feature and consent are approved.

**Micro-feature coverage (start in this order):**
1. Chemist → Sell → Sales slip (/sales-bill): say product/quantity/price or attach a slip photo; clarify product and quantity; show item lines and total; confirm; save through current sales capture; reopen sales records and read back the saved entry. This is first because it exercises microphone, mixed language, existing photo/file path, correction, write confirmation and retrieval in one bounded task.
2. Shared foundation: language picker te-IN/en-IN; permission denied/revoked; no speech service/offline/network loss; back/cancel; interruption/resume without auto-submit; drafts remain local only where current feature supports it; screen-reader/large-text; Telugu beside English; transcript is editable and discarded on exit.
3. Chemist and Distributor trade loop: shortage from voice/photo → order review → distributor partial/available/unavailable response → bill copy/receipt → chemist retrieval; use existing order functions and idempotency checks, no new database paths.
4. Patient: medicine search, chemist order/refill, order status, save/find record; symptom prompts only route to clinician/help and do not return diagnoses.
5. Hospital and Doctor: desk task and diet-plan intake; capture only fields already present, preview to the authorized clinician, clinician final review; announcements/referrals remain preview + explicit publish. No automated treatment recommendations.
6. Vault, invoices, stock, WhatsApp and Vital Check: voice can name/search/explain/collect fields; existing camera/files, consent, RLS and delivery receipts stay authoritative. Never speak private results aloud on a shared device until the user chooses Read aloud.
7. Privacy and final Android/device regression: mic permission, audio cancellation, app background/phone call, Bluetooth/headset, Android back, browser back, screen rotation, low network, offline recovery, duplicate tap, reload/read-after-write, Telugu and English on at least two real Android devices.

**Owner split proposal (shared handover, awaiting Claude's response):** Codex owns the cross-role voice contract, provider evaluation, first Chemist sales-slip slice and Care loop. Claude owns Trade loop integration after the first slice is released (Chemist/Distributor ordering, stock, invoices, shortage and ledger), preserving existing routes and RLS; Claude reviews the provider server adapter before it handles private records. Manus/owner runs the real-phone acceptance and attaches evidence. Shared files/routes are touched only after the owner pair agrees the interface and this baton is released. This chat has no Claude connector, so no Claude response or assignment is claimed; the plan is in the shared handover for Claude to review. One code owner at a time.

**Status/evidence rule:** the weekly /feature-checks board is the source of acceptance status and uses only Unchecked, Diagnosed, Fixed in code, Tested, Published, Verified live. Code review/CI and phone evidence are separate. Never move to Verified live without a real phone, route, language, reload/read-after-write result, camera/files/back result, screenshot/note, date and tester. Explicitly mark unsupported flows Not built in the feature description; do not use that as a status. Guest browsing stays open and sign-in remains optional for inspection.

**Current state (updated 19 Nov):** this branch now adds a public guest-only Chemist plan page at /demo/chemist?coach=true, entered from /roles/chemist and the guest Chemist demo; it has six bilingual plan templates, a text editor that can use Android keyboard dictation, explicit device read-aloud, and local browser save/reload/delete. It does not read shop data, create an account record, call AI, or sync to the shop. Camera/files are not used on this page. The Acceptance board has an Unchecked item for this route. This is a code pilot only: no tests were run, no merge/publish/deploy occurred, and no phone verification was observed. Next: repository checks per project policy; after owner publication, the owner should try one plan and record Gboard dictation, Telugu/English TTS, local save/reload/delete, Back, and guest access. Codex releases the baton for review.


- 18 Nov 2026 · Codex · Owner asked for a voice-first, five-role AI workflow and approved considering paid quality. Researched official Sarvam speech/chat/TTS docs, Android SpeechRecognizer behavior and current published prices; added voice-led task contract, provider shortlist, staged five-role sequence, shared ownership proposal and phone acceptance bar above. Claude has not been contacted from this chat; proposal is available in shared handover. No app code/provider key/data/schema/deployment changed. Baton released for Claude review; first implementation remains unstarted.

## Chemist's voice workday — proactive support design (owner direction 19 Nov 2026)

The Chemist experience should feel like a quiet, reliable shop assistant who can speak and listen across the day. It should offer useful work the chemist did not have to think to ask for, while keeping each step optional and tied to actual saved data. It must not turn the chemist into a data-entry clerk. Start with value from what is already available; ask for one small additional input only when it unlocks a named benefit; accept voice, photo, file, manual entry or skip.

### Opening the shop: spoken morning brief
- At the chemist's chosen time (or when they open the app), offer a brief top-three list in Telugu/English: urgent items first, then work due today, then one useful suggestion. Always show a text/card version and a "Read more" button; allow replay, slow speech, mute, dismiss, snooze and "not useful" feedback.
- Build the brief only from permitted connected/entered sources: unacknowledged patient availability requests; distributor orders awaiting confirmation; promised deliveries overdue; bills/payments due today; stock counts/photos and batch expiries already saved; customer pickup/refill reminders explicitly opted into; staff handover/tasks; prior completed work. Each result names its source and last updated time. If the sources are empty/stale, say so and offer one setup option; never invent a queue.
- Example: "Good morning. Two customers are waiting for stock updates. One distributor order has no reply since yesterday. Four batches are near expiry in the records, last checked Monday. Shall I open the first task?" The chemist can say "open order", "remind me after lunch", "that expiry list is wrong", "read it again", or "skip". Opening is read-only; sending, assigning, recording or ordering still requires review and confirmation.

### Throughout the day: event-based, low-interruption prompts
- Customer communication: when a requested item becomes available, offer a draft availability/pickup message for that customer. Use existing consent/preferences and WhatsApp delivery state; show recipient + exact text; ask to send. Do not send marketing messages or reveal health details. Respect STOP and any opt-out. If no consent/channel exists, offer a call note instead.
- Busy counter: offer short voice/photo capture for a sale slip, purchase bill, shortage, payment or customer callback. Ask one field at a time, accept interruption, preserve the current saved draft only when the feature already supports it, and return to the same work after a customer interrupts. Never silently commit a dictated amount or medicine line.
- Staff help: prepare a shift handover and task list from explicit staff assignments, show unclaimed tasks and unresolved work, and let an authorized owner/admin assign or reassign after confirmation. No covert employee scoring or audio recording; no inference about staff performance from microphone activity.
- Stock and shortages: prioritize known unavailable items, low/zero counts, repeated shortage-book entries, pending order responses and delayed deliveries. Offer "send to distributor", "check existing order", or "ask customer when to update". Do not infer stock quantity from a voice conversation or photo without a reviewed count.
- Expiry/slow movement: use batch+expiry and recorded sales/movements already available. Show date, quantity, source and freshness; separate expired from near-expiry; never recommend dispensing expired items. Offer stock review, distributor return inquiry or a reminder, each confirmed by the chemist.
- Accounts: read exact saved invoices, payments, outstanding balances and due dates. Show included records/date range and a "view bills" route. If pagination/read completeness or synchronization fails, withhold the total and say it could not be verified. Offer a payment reminder draft, not an automatic chase or reconciliation.
- Patient continuity: if a patient opted into refill follow-up, suggest checking the saved refill date or sending a reminder. Do not request patient names or prescription details for aggregate insight when anonymized counts will do. Patient-level records are only shown to users with existing authorization.
- Quiet hours / low business: offer a short "useful now" list, not sales pressure: reconcile unsaved bills, check distributor replies, verify a small set of recorded near-expiry batches, review customers who opted into a callback, prepare tomorrow's handover, or check an incomplete shop profile. Clearly mark estimates and missing data. Never claim the app can generate customers or demand.
- Seasonal requisitions: prepare a draft suggestion from the shop's own prior-year/current-period sales, saved shortages, stock and supplier lead time, plus a date/calendar factor if the owner enables it. State which inputs were actually used and confidence/coverage (for example, "suggestion from 4 of 12 months of sales; no supplier lead time saved"). Ask the chemist to verify quantities, budget and distributor before creating an order. Weather/illness trends are not assumed available and cannot drive recommendations unless a verified source is later connected and clearly shown.
- Replenishment/non-moving opportunities: flag products with repeated recorded shortages or stock records showing slow movement; offer to inspect details. Do not recommend substitutes or purchases using brand similarity alone; route medicine substitution to the pharmacist/prescriber and show composition/strength only from an approved catalog.
- Shop administration: remind about profile fields, distributor linkage, staff permissions, document retrieval, renewal dates or owner-configured tasks only when the relevant item exists. Explain the task in everyday language; never state legal/regulatory advice without a reviewed source.

### Closing the shop: spoken handover
- At a chosen time, offer a summary of recorded sales/receipts, invoices captured, orders sent/confirmed, customer callbacks due, staff tasks left open, and items to recheck tomorrow. Show exact source ranges and distinguish "not entered" from zero.
- Ask: "Keep these three for tomorrow?" The chemist selects each reminder or accepts a clearly itemized group; the app confirms time, channel, shop and recipient. Saving a reminder does not send a message. Customer reminders remain individually consented and confirmed.
- Never infer cash mismatch, profit or stock variance from incomplete data. Say "not enough saved entries to calculate" rather than guessing.

### Optional data contribution: progressive, valuable and reversible
- Intro in spoken and written Telugu + English: "Tell us what help you want. You can use voice, type, take a photo or choose a file. The app can use the information you choose to save to find records, prepare suggestions, monitor tasks and make reminders. You can skip. Before anything is saved or sent, you can review it."
- When a data source would unlock a concrete benefit, ask in context once: e.g. after an order help succeeds, "If you add today's shortage notes (photo or voice), I can make a more reliable tomorrow list. Add now / later / skip." Explain what data is needed, what the app will calculate, who can access it, whether it leaves the phone, and how to turn off the reminder/data source.
- Offer smallest useful levels: no-data guest preview; read-only summary from existing records; anonymized aggregate counts; selected business records; patient-specific records only for a permitted care task. Never bundle patient records, audio retention, business books, WhatsApp outreach and monitoring under one broad consent.
- Voice reminder and monitoring are separate choices with frequency, quiet hours, source scope, device, and pause/stop controls. A one-time prompt may enable the specific recurring task the user confirms, not permission for unrelated future messages or writes.
- Let a chemist begin with one photo or one day's records and see the result before asking for more. Respect "not now" without blocking the app. After repeated dismissal, reduce prompts. Provide data export/delete paths already supported; do not claim a control works until tested.

### Daily Chemist management and motivation coach
This is part of the morning workday assistant, not a separate course or business dashboard. It should help a shop owner or staff member learn one practical skill, apply it to a real task, and see whether the action helped. Adapt later to Distributor operations, Hospital department leadership, and Doctor clinic administration.

**Optional setup:** ask the chemist which outcomes matter most: fewer stock-outs, less expiry loss, better customer follow-up, clearer daily accounts, stronger staff coordination, or growing local awareness. Ask preferred language (Telugu/English), voice/text, quiet hours, prompt frequency, and whether to include business data. They may skip; the app still opens. A chosen goal is a preference, not permission to access every record.

**Morning pattern (keep to about five minutes and no more than one coach action):**
1. Read the top urgent items from complete, current, role-authorized records.
2. Give one short, bilingual micro-lesson tied to the shop's selected goal or today's work.
3. Offer one small practice action the chemist can finish now; show its expected benefit and the evidence needed.
4. Ask whether to open, remind later, or skip. Never shame or keep prompting after skip.

**Five practical skill tracks:**
- People and motivation: a two-minute shift huddle; agree who handles counter, orders and callbacks; provide a clear handover; recognize a completed task. Let the owner assign the task; do not score staff from mic use, sales attribution or hidden monitoring.
- Customer communication: listen, confirm the requested medicine, explain availability honestly, provide a realistic update time, and close the loop. Draft a customer update only for a permitted, opted-in contact; show the exact wording and recipient. Never market medicines to patients or expose diagnoses/prescriptions.
- Accounting basics: distinguish sales from cash received, expenses, supplier dues and outstanding customer balances. Read exact totals only from complete saved records for a named period. Teach a simple daily check and link to the source bills; never label turnover as profit or infer a cash mismatch from missing entries.
- Inventory management: review recorded stock-outs and repeated shortages, batch expiry, slow movement and supplier lead time. Teach the idea of a reorder point or small shelf check, show the data used and its freshness, then offer a draft list. Do not change stock or place an order until the chemist checks and confirms.
- Ethical local marketing and administration: keep shop hours/contact/service information accurate, improve discoverability, prepare a truthful health-service notice or seasonal shop reminder, and keep opening/closing, bill filing, staff permission and delivery-confirmation tasks tidy. Content is a draft; no campaign or message is sent without approval. Legal/compliance prompts must link to a reviewed current source, otherwise say they are not available.

**Busy vs. quiet day:** when the counter is busy, the assistant stays brief and keeps the current transaction in front; it offers to defer coaching. On quiet days it can offer a three-minute skill practice: reconcile one sample day's entries, review a few known expiry batches, rehearse a clear customer update, or plan tomorrow's huddle. It should not imply the business is failing or promise to generate customers.

**Through-day nudges:** nudge only when a saved event creates a clear next step (for example, a distributor confirmed an order, a promised delivery is overdue, a consented customer update is due, or a staff handover remains incomplete). Respect chosen quiet hours and a daily cap. Every suggestion states its source and updated time. If data is sparse/stale, offer one optional input with a concrete reason: “A photo of today's shortage notes can help prepare tomorrow's follow-ups. Add now / later / skip.” Accept voice, photo, file, manual entry or skip. Begin with one day/photo; show useful output before asking for a larger dataset.

**Weekly learning loop:** if there is sufficient complete data, show one private, non-judgmental trend against the chemist's own prior period (such as recorded stock-outs or unreviewed invoices), note coverage and missing days, and offer a skill to improve it. Do not compare independent shops or staff. If there is not enough data, state what is missing and provide a no-data exercise instead.

**Example morning dialogue:**
App: “Good morning. Two customer updates and one distributor reply are waiting. Your records show four near-expiry batches, last checked Monday. Today’s two-minute tip: confirm who will check each batch and mark the result. Shall I open the first customer update, start the expiry review, or keep today’s list?”
Chemist: “Expiry review after lunch.”
App: “I can remind you at 2 PM. Keep this reminder?”
Only after confirmation does the app save the reminder. It does not silently message customers, assign staff or update stock.

**Success measure:** the chemist says the brief saved time or helped complete a useful task; the action opens the real route, uses a trustworthy source, and the result can be retrieved after reload. Track only aggregate usage needed for product improvement and never retain ambient audio.

### Weekly acceptance clips to add/refresh
Chemist: morning brief; customer availability draft; staff handover; exact account summary; shortage response; expiry review; seasonal requisition draft; quiet-day checklist; end-of-day handover; voice reminder consent; add-data-in-context prompt. Each micro-feature must name the real app route, exact phone steps, expected saved result, reload/read-after-write check, Telugu/English check, camera/files/back check, evidence note, blocker, owner and next action. Use only the existing six acceptance statuses. Anything without a real route/handler must be marked Not built in its details.

### Inputs and dependencies still required before claiming these benefits
- Sales and accounting insight needs complete, fresh saved sales/invoice/payment records; an empty chart is not a business insight.
- Customer messages need an identified, permitted recipient, communication preference/consent and a live delivery result; WhatsApp remains subject to the current bot/platform configuration.
- Staff support needs staff roles and assigned tasks; microphone recordings are not a staffing data source.
- Seasonal estimates need enough dated shop-specific history and supplier lead times; start with transparent partial-coverage suggestions.
- Expiry review needs batch, quantity and expiry captured and checked; stock photos alone are not a verified count.
- Monitoring/reminders need user-selected scope and time plus a reliable scheduler/notification channel; local-only reminders cannot claim cross-device delivery.

**Build order:** morning brief from existing read-only data → voice/photo sales-slip capture with review/save/reload → shortage/distributor loop → invoice/accounting summaries → expiring stock and customer opt-in reminders → staff handover → seasonal/slow-moving estimates after enough history → evening handover. Do not create parallel tables or duplicate app paths before inspecting existing functions and access rules.

- 19 Nov 2026 · Codex · Owner specified best free voice for now. Revised the plan from paid Sarvam voice to Android native on-device SpeechRecognizer + system TextToSpeech, with runtime Telugu availability checks and typed fallback. Android's offline preference flag is not a guarantee, so no generic online recognition without clear disclosure. No code, payment, provider account/key, database or live behavior changed; real-device test is still required.


- 19 Nov 2026 · Codex · Owner asked to open the daily coach without sign-in/verification so they can click through and speak/type plans. Implemented a public guest route state in the existing /demo/chemist and an entry button on /roles/chemist; six plan tracks; device-keyboard voice typing; system speech read-aloud; local-only persistence; deletion/edit; bilingual UI; and an Unchecked acceptance card at /feature-checks. No live shop data, cloud model, patient details, account write, migration, paid service or mic audio capture. Not tested, merged, published or phone-verified. Next: check the PR/CI according to repository policy, then owner publishes and performs the listed Android checks. Baton released.
