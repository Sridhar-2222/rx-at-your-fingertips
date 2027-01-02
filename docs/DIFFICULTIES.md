# Rx Fingertip — difficulties and open risks (kept by Claude, started 12 Nov 2026)

Plain list of what blocked or slowed the work and what is still unproven. Update when an item is solved.

## Blocked / needs the owner
| # | Item | Why it matters | What unblocks it |
|---|---|---|---|
| 1 | Lovable credits ran out (12 Nov) | Lovable's AI chat cannot be used; one Lovable build ("unclear writing" wording) was cut off mid-way. | Not needed any more: code changes go straight to GitHub. Check nothing half-done from that build shows on screens. |
| 2 | Android signing key (`android.keystore`) unknown | Play Store accepts an update to `com.rxfingertip.app` only with the same upload key. | Owner finds the key used for the Bubblewrap build, or asks Google Play to reset the upload key (Play Console → App integrity). |
| 3 | No real-phone testing by Claude | Camera, ML Kit, slow internet, low memory phones cannot be tried from the cloud workspace. | Owner / Manus test on 1–2 Android phones and send screenshots. |
| 4 | Gemini key presence unconfirmed | Shortage reading needs `GEMINI_API_KEY` (or `GEMMA_API_KEY`) in the server's secrets; Lovable secrets are write-only and invisible to Claude. | One shortage photo test: "Reading is not set up yet" = key missing. |
| 5 | Lovable "1 critical security issue" | Not visible to Claude. Supabase's own security report (checked 12 Nov) shows no critical/error items. | Owner screenshots the Lovable finding. |
| 6 | Hostinger VPS (KVM 1) renews 15 Nov | Not used by the app (deploys never succeeded). Contents unknown. | Manus inventory; then turn off auto-renewal. |
| 7 | Cloudflare hosting not live | Prepared and dry-run tested only. | Owner adds Cloudflare token + account id secrets; see docs/hosting/CLOUDFLARE.md. |

## Technical risks (unproven until a phone test)
| # | Risk | Fallback already in place |
|---|---|---|
| A | Gemini model choice: Google's list (22 Oct 2026) recommends `gemini-3.8-flash`; `gemini-2.5-flash` is limited to keys that used it before. Thinking setting for 3.x assumed `thinkingLevel: minimal`. | Reader tries 3.8 Flash → 3.5 Flash-Lite → 2.5 Flash on provider errors. Override with secret `SHORTAGE_READ_MODEL`. |
| B | ML Kit plugin inside the Android app: native class `CapacitorPluginMlKitTextRecognition`; web code finds it by name. Not yet seen running. | If not found, the old phone reader (Tesseract) is used — nothing breaks. |
| C | Handwriting accuracy on real shortage books (Telugu/English, abbreviations) is unmeasured. | Unclear lines are never sent; they are listed as "Not uploaded"; distributor sees the original photo. |
| D | Shortage photo upload to the order (order-files bucket) not yet seen live. | Failure never blocks the order. |
| E | Cloudflare free plan CPU limit for photo reading not measured. | Paid Workers plan if needed. Bundle is 1.37 MB gzipped (free limit 3 MB). |
| F | Android test app loads rx-fingertip.lovable.app; changing host later signs users out. | Move to own domain (rxfinger.com) first, then switch host behind it. |
| G | Background re-upload when the app is closed is not built. | Failed photo stays on the phone; red reminder + "Send again" on next open. |

## Not done yet (planned)
- Remove instruction text from pages under "More" (owner rule: buttons only, flash messages).
- Order-confirmed notification to the chemist (built 2 Jan 2027, waiting for merge, publish and a phone test).
- Play Store release build (needs item 2).
- Own domain for the app.

## Decisions and checks (13 Nov 2026)
- **One Supabase project stays** (`fsftbvchnifshndssowe`, auto-named "sridharrenukunta91@gmail.com's Project"; owner to rename it
  "Rx Fingertip" in Project Settings → General). Rx Fingertip uses schema `public`, the Vault uses schema `customer_vault`;
  same sign-in for both. No second project: it would split user accounts and break `open_fingertip_business`.
- **Vault database check (Claude, 13 Nov):** all 66 migrations in the repo are live and match one-to-one; all 35 Vault
  functions the app calls exist and signed-in users may run them; storage bucket `customer-vault` exists (private) with
  read/upload/delete policies; Vault SQL access tests pass in CI on every push. Data is almost empty (3 businesses,
  0 documents, 0 invoices, 0 khata entries).
- **Not yet proven:** Vault sign-in, file upload and download on a real phone (needs item 3 above, after sign-in emails work).
- **Helpers:** Claude writes all code and database changes; Manus tests in the browser; ChatGPT reviews only.
- **Sign-in emails:** Supabase now requires custom SMTP before email templates can be edited; Brevo will not send from a
  Gmail address. Plan: authenticate rxfinger.com in Brevo (GoDaddy DNS), sender noreply@rxfinger.com, then add
  `{{ .Token }}` to Confirm sign up + Magic Link templates. Owner pastes the SMTP key himself.

## 13 Nov 2026 — Paperclip
- Paperclip runs on the Hostinger VPS (srv1982295). Earlier "let it expire" advice is withdrawn: renew it.
- Claude cannot reach the VPS from its cloud workspace (proxy blocks the host; no SSH key) — work must go through the
  owner's browser (Claude in Chrome on the laptop) or hPanel Browser terminal.
- A Claude agent inside Paperclip is a separate Claude Code CLI on the VPS (adapter claude_local), signed in with the
  owner's Claude subscription (`claude` login or `paperclipai agent claude-login`); it is not this chat. No API credits needed.

## Sign-in codes come from Supabase's built-in sender (13 Nov 2026)
Auth logs: every code/link email is sent from noreply@mail.app.supabase.io, so the Brevo custom SMTP was never switched on.
The built-in sender is limited to a few emails an hour and often lands in spam; that is why 6-digit codes arrive late or not at all.
Owner steps (no keys in chat): Supabase → Authentication → Emails → SMTP Settings → Enable custom SMTP: host smtp-relay.brevo.com,
port 587, user = Brevo SMTP login, password = Brevo SMTP key, sender noreply@rxfinger.com (domain must show Authenticated in Brevo).
Then Authentication → Emails → Templates: "Magic Link" and "Confirm signup" must contain {{ .Token }}. Then Rate limits → raise
"emails per hour" (e.g. 30). Test: send a code to sridharrenukunta91+chem@gmail.com from /auth.

## SQL tests need Supabase extensions since 24–25 Nov 2026
scripts/local-db-test.sh (and the GitHub "database tests" job on postgres:16) stops at 20261124160000_push_reminders_cron
(pg_cron, pg_net, vault) and 20261125095054 (extensions.gen_random_bytes). Local workaround used on 25 Nov: a scratch copy where
that one migration is replaced by `create schema extensions` + pgcrypto + an extensions.gen_random_bytes wrapper, and the script
keeps going after a failure. Proper fix (open): stub pg_cron/pg_net/vault and the extensions schema in supabase/tests/00_local_stubs.sql.
Known failures on main after that: public bucket bs-photos vs the "every bucket is private" test; 99b and 99zd stop at verify_needs_owner.
29 Nov 2026: `bash scripts/ci-local.sh` does the workaround automatically on a temporary copy (stubs in scripts/ci-local-stubs.sql,
KEEP_GOING=1 so every failure is listed) and marks the three known failures above as known. New since 27 Nov: the security audit
flags hj_claim_login (anon EXECUTE granted on purpose in 20261127191553_hj_wa_resume, not added to the allow-list) — owner to confirm.

## GitHub Actions unpaid (since 24 Nov 2026)
Every "Checks" run ends in seconds with failure (Actions does not start; owner cannot pay now). Run `bash scripts/ci-local.sh`
before merging instead (app tests, build, type check, SQL tests on a throwaway local Postgres; ~3 min; needs bun and
`apt-get install -y postgresql`) and paste its summary into the HANDOVER log. The Hostinger deploy and Android APK workflows
do not run either; medicine reminders do not depend on Actions (Supabase pg_cron since 24 Nov).
