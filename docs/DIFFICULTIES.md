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
- Order-confirmed notification to the chemist.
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


## Voice AI — 18 Nov 2026
- Paid voice providers are deferred by owner direction (19 Nov 2026). First choice is the Android on-device recognizer and Android system TTS, but free/offline Telugu availability must be checked on each device; it is not assumed.
- Android's generic SpeechRecognizer can use remote services; on-device recognition is optional and runtime availability-dependent. Do not describe voice as private/offline unless the selected on-device service is confirmed on that device.
- No Sarvam API key/account, server-side adapter, configured retention, consent text, or phone accuracy run has been confirmed. Never put a key in Git or browser code. Do not send patient/health audio until retention/disclosure is verified and the user explicitly opts into cloud processing.
- The app currently has spoken confirmations and Ask for help; neither is a complete voice-driven transaction. No claim of end-to-end voice functionality until an existing save/send route succeeds and the saved result is reloaded on a real phone.


## Chemist proactive voice day — 19 Nov 2026
- The morning queue depends on source data freshness and completeness; no estimates from absent records, no totals from partial reads, and no repeated prompts after dismissal.
- Seasonal requisition suggestions are unbuilt and must be explicitly marked as such until tested with sufficient shop-specific history and supplier lead-time data. Weather or illness trends are not connected.
- Patient outreach requires existing authorization/consent, approved recipient/channel, and a visible draft confirmation; no automatic marketing or patient-data disclosure.
- Staff task assignment requires authorized staff roles; do not infer productivity or record ambient audio.
- Monitoring/reminders require actual scheduler/notification support and user-selected scope/frequency/quiet hours; local reminder state is not proof of delivery.
- No feature code, database, paid usage or phone checks were performed in this planning update.

- The platform recognizer can stream audio remotely; EXTRA_PREFER_OFFLINE may have no effect. Use createOnDeviceSpeechRecognizer only when available and verify te-IN support; otherwise type or clearly disclose a remote phone recognition option. Speech model downloads may consume mobile data.
- Native TTS locale support is device-dependent. Check te-IN availability and fall back to readable text; do not claim Telugu spoken support from locale labels alone.
- General free AI interpretation is separate from free speech recognition. Existing Gemma routes have restricted inputs; do not repurpose them for patient or business private data without a reviewed route and policy.


## Daily Chemist coaching — 19 Nov 2026
- Management, motivation, accounting, inventory, customer communication, ethical marketing and administration coaching is designed as one short, optional morning lesson plus one actionable practice, not a new course or dashboard.
- Financial and inventory tips depend on complete, fresh records. Missing or partial data must be disclosed; no profit, cash mismatch, expiry count or seasonal demand is inferred from incomplete data.
- Customer-facing marketing and follow-up require approved content, an authorized recipient and consent; no medicine promotion or health-data disclosure.
- Staff coaching uses explicit tasks/roles only. No ambient audio or performance scoring.
- Guest planner code now exists on branch codex/voice-workflows-2026-11-18 but is not published. It is a local template planner, not AI-generated or connected to shop records. It depends on Android keyboard voice typing and the device's TTS availability; these are unverified on the owner's phone.

- Direct in-app microphone capture is not included. The first guest planner focuses the textarea so the Android keyboard microphone can dictate; keyboard dictation availability/privacy depends on phone settings. System TTS may lack Telugu voice data and then cannot read aloud. Acceptance is Unchecked until tested live.
