# A1 — Common accessories & universal mobile upload (READ-ONLY audit, 9 Dec 2026)
Authority: supervisor comment 7542133372. No code changed. Method: static code reading only (grep/read); nothing run on a phone, nothing live-verified. Every status below is therefore at most "implemented, code present" — **no "live verified" claims**; "tested" only where a bun test file exists.

## Status key
IMP = implemented in code (not run on device) · TEST = has bun unit test of pure logic only · PART · NOT DONE · POLICY · UNK = could not determine from code.

## Capabilities
| # | Capability | Status | Code evidence | Platform note / failure / owner action |
|---|---|---|---|---|
| 1 | Installable PWA after WhatsApp entry | PART | public/apps/*.webmanifest (vault, customer, business…), src/lib/pwa.ts (SW registers only on published site), components/app-install.tsx | Install prompt = Chrome/Android only; iOS = manual Add to Home. Manifest switches per page, so install target depends on page open at install time. UNK: live behaviour. |
| 2 | Identity continuity WhatsApp→browser→installed app | PART | /go/$code one-time link → /api/go → verifyOtp; PIN sign-in (/api/pin); saved-accounts.ts | An installed PWA has its own storage on some browsers → session may not carry over; user re-signs by PIN. Android APK shell loads live site (own WebView storage). UNK live. |
| 3 | Back / Home | IMP | BackHome, BackToWhatsApp (sessionStorage mark, per tab), SiteShell | Mark is per-tab: lost in installed app. |
| 4 | Video/audio player (local) | IMP | components/paper-viewer.tsx (playType re-typed), LocalVideoPlayer, patient-audio-message.tsx | Formats limited to what the phone decodes; not tested here. |
| 5 | YouTube embed / links | IMP | youtube-nocookie in temple, kids, groups, consult (grep) | Only YouTube is embedded. |
| 6 | Instagram / Facebook | PART | links only, allow-list gr_link_ok (YouTube/Instagram/Facebook/ShareChat/Moj) | No embed player; opens outside. Embeds not built (platform login/ToS limits). |
| 7 | Live video (own streaming) | NOT DONE | no WebRTC publishing except biz-exec/live-call.tsx (UNK status) | Temple "live" = YouTube Live link only. |
| 8 | Location current / share / stop | IMP | patient-location-share.tsx, my-location.tsx, transport-trips.tsx, yatra locate; watchPosition/clearWatch present | Needs browser permission; denied = message path (UNK exact). Background/lock-screen live location is NOT possible in a PWA. |
| 9 | Voice input | IMP/TEST | useListen/speech-input.tsx, voice-*.test.ts | Browser SpeechRecognition = Chrome/Android only, online processing (one-time OnlineAsk). Not in iOS Safari PWA reliably. |
| 10 | Camera / Gallery / Any file | IMP | components/upload-choices.tsx (capture + gallery + unfiltered file input), document-upload.ts normalizeUploadsAsync (type sniff) | Unfiltered picker is deliberate (WhatsApp files with odd types). |
| 11 | File Bank storage | IMP | lib/phone-papers.ts (IndexedDB, phone-only), customer-vault bucket paths, saved_items | IndexedDB can be evicted by the browser/low storage → "phone shelf" is not a backup (user told? UNK). |
| 12 | Blocked types (malware safety) | IMP/TEST | phone-papers.ts isBlockedFile, safeOpenType | Programs/scripts/html/svg refused. |
| 13 | OCR | IMP | Tesseract on phone, /api/gemma-read, vault-bill-read, rx-read | Low-memory phones crashed earlier (documented); server routes need Lovable secrets (UNK set). |
| 14 | Download / export / outbound share | IMP | share-text.ts (navigator.share else wa.me link), .ics export, share files via navigator.share({files}) | Web Share files = Android Chrome/iOS 15+, not desktop. HARD RULE: no medicine content to WhatsApp. |
| 15 | Contacts | NOT DONE (by design) | no navigator.contacts; phones typed or spoken | Contact Picker API is Android Chrome only; no harvesting built — keep so. |
| 16 | Notifications | IMP (needs owner keys) | public/sw.js push/notificationclick, lib/web-push.ts, /push-setup | Needs VAPID keys + cron secret; iOS needs installed PWA. Never tried on a real phone (per AGENTS). |
| 17 | Language / accessibility | PART | content.ts {en,te} pairs, useLang, page-audio.tsx | No formal accessibility audit; UNK. |

## Incoming share (the core question)
- **PWA share_target:** only public/apps/vault.webmanifest declares share_target (POST /vault-save; title/text/url/files */*). public/sw.js receiveVaultSave stores to IndexedDB `rxf-vault-save` (1 h; limits in source: up to 1000 files, 200 MB each, 1 GB) → /vault/save. Works only when the PWA is **installed from the vault manifest** on Android Chrome; the browser tab cannot receive shares; iOS Safari has no share_target. Because the service worker registers only on the published site, preview/other hosts get nothing. IMP, not device-tested here.
- **Android APK (android-shell):** patch_manifest.py writes only `VIEW` https deep-link filters (grep: zero `SEND`/`SEND_MULTIPLE` filters). **Incoming Share → APK is NOT DONE.** Shares from WhatsApp reach the Vault only via the installed PWA, not the APK. Owner action/decision: add SEND/SEND_MULTIPLE filters + a native handler (new feature; not started per instruction).
- **WhatsApp downloaded PDFs/images/video/audio/docs:** reachable only as files the user *selects* (Any file picker → Files → Downloads/Documents; or WhatsApp Share). Private chats, all-device files, screenshots folder en masse and Drive contents are **not** accessible and must stay so (browser file picker is per-selection; no broad storage permission requested). Drive: only through the system picker if the phone's Files app shows Drive (device-dependent, UNK). Word/Excel: accepted by sniff; Excel/CSV read in browser for stock/analytics; Word stored/shared only, not parsed.
- **Multiple files:** `multiple` prop on UploadChoices; WhatsApp import handles zips up to limits (lib/whatsapp-export.ts, tests whatsapp-export.test.ts 18).
- **MIME/size:** documents 10 MB in Say it; vault files up to 20 MB (bv/); catalog 20 MB; learn-media 20 MB; group media ≤8 MB clip; phone shelf 50 MB (older text) vs 200 MB share-target — **inconsistent documented limits** (see defects).
- **Upload failure/retry:** photo-pilot (offline retry 30 s), photo-batch (IndexedDB queue). Other upload screens: UNK whether retry exists; likely user re-picks.

## Existing defects / inconsistencies (not new work)
D1. Android APK cannot receive shares (see above) though documentation implies WhatsApp → app sharing works.
D2. Phone-shelf size limit stated as 50 MB in one place and 200 MB in share-target path — needs reconciling by source read.
D3. AGENTS.md/Notes say Vault manifest installs; APK and PWA identity continuity unverified.
D4. SW registers only on the published site: share_target & push untestable on previews.
D5. Browser tab ≠ installed app for share_target: users who "Share to browser" get nothing; no in-app message explains this (UNK).
## Anticipated limitations (platform/policy, not defects)
L1 iOS Safari: no share_target, no SpeechRecognition reliability, push only when installed. L2 Background live location impossible in PWA. L3 Instagram/Facebook embeds depend on their ToS/login. L4 Contact harvesting and all-storage access deliberately excluded. L5 WhatsApp Commerce rule: no medicine content via WhatsApp.

## Cost / dependency / owner action
Cost: none for current features (browser + existing free tiers); push needs owner-generated keys (O-list); Android SEND filters need a rebuild of the APK (existing workflow) and stable signing key (assetlinks.json not added). Owner actions: (1) decide whether APK should receive shares; (2) confirm real-phone test of PWA share_target on Android Chrome; (3) confirm VAPID/push keys exist; (4) decide limit reconciliation.
## Evidence gaps
No device test, no live-site check, no bun run for these files in this audit (earlier full run: 1875 pass). Everything above is source reading.

## Correction (same day)
public/manifest.webmanifest (main install) ALSO declares share_target (POST /share-target, handled by sw.js receiveShare); the "only vault.webmanifest" statement above is wrong. Not read further in this audit (UNK what receiveShare does with files).

---
# Addendum A1.1 (9 Dec 2026) — supervisor 7543199362: source-only reconciliation. NO implementation.
## 1. Limits actually in the source (replaces the 50/200 MB inconsistency in D2)
| Path | Per file | Count / total | Where |
|---|---|---|---|
| Main PWA share_target (/share-target, sw.js receiveShare) | 20 MB (SHARE_MAX_BYTES) | 100 files, 600 MB | public/sw.js:43-45; accepts ONLY image/jpeg,png,webp,heic,heif + application/pdf (public/manifest.webmanifest share_target accept) |
| Vault share_target (/vault-save, sw.js receiveVaultSave) | 200 MB (VSAVE_MAX_BYTES) | 1000 files, 1 GB | public/sw.js:90-92; accept `*/*` (vault.webmanifest) |
| WhatsApp export zip (browser) | entry 200 MB | 2000 entries, 1 GB | whatsapp-export.ts:15 (ZIP_LIMITS) |
| WhatsApp export loose .txt candidates | skipped if > 50 MB | — | whatsapp-export.ts:121 (this is the only "50 MB" in the code; it concerns chat text files, not uploads) |
| Phone shelf (IndexedDB, addPapers) | NO per-file cap in code; browser storage quota only | — | phone-papers.ts:64-75; failure path = exception from IndexedDB (message not verified) |
| Server storage, customer-vault bucket (Business customer vaults, vault files) | 20 MB (bucket file_size_limit 20971520) | — | migration 20261107174819; client check VAULT_FILE_MAX 20 MB (biz-vault-core.ts:75); allowed mime ONLY pdf, jpeg, png, webp, heic, heif |
| chemist-captures, bill/rx buckets | 20 MB | — | migrations 20261106173648, 20261102114524 |
Conclusion: "50 MB vs 200 MB" was a documentation mix-up (older AGENTS text said 50 MB × 20 files for Vault Save; code is 200 MB × 1000 files). Videos and audio (any size) can be kept only on the phone shelf; they cannot go to the server buckets (mime lists). Real quota behaviour of IndexedDB on low-storage phones: UNKNOWN, needs device test.
## 2. Declared vs verified share_target
Declared in code: two manifests (above). Verified operation: NONE (no device run). Facts from source: the browser must have the PWA installed from the manifest that declares it; only the main manifest's list (images + PDF) shows the app in Android's share sheet for those types; videos/audio/Word/Excel appear only for the Vault manifest (`*/*`). Service worker registers only on the published site (lib/pwa.ts) → no previews.
## 3. Exact paths and failure handling
- PWA installed (Android Chrome): WhatsApp → Share → app name → POST /share-target or /vault-save → sw.js stores in IndexedDB (vault: 1 hour) → redirect to page; files over limits are silently skipped by the filters (sw.js:64-66, 109) — user sees fewer files, no explicit message in code read (UNKNOWN: page-level message).
- Browser tab: no incoming share; user uses "Any file" picker (UploadChoices).
- Android APK (Capacitor shell): no SEND filters; incoming share NOT DONE; deep-link VIEW only.
- iOS: no share_target in Safari; ios-shell has custom scheme/universal-link only.
- Upload failure/retry: Photo pilot / batch queue retry (IndexedDB, 30 s); other screens manual re-pick (UNKNOWN per screen).
## 4. VAPID / push — presence only
Code reads VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, PUSH_CRON_SECRET, RXF_SERVICE_KEY from server env (push-send.server.ts). Whether they are set cannot be seen from the repository; the owner-only /push-setup page and the server's own "missing" list report names only. Presence: UNKNOWN. No key values read or printed.
## 5. Phone-test matrix (owner/tester, not run)
Devices: (a) Android Chrome installed PWA (vault + main), (b) Android Chrome browser tab, (c) Android APK, (d) iPhone Safari + installed. Per device: share 1 photo, 3 photos, 1 PDF, 1 video (>20 MB), 1 audio note, 1 Word, 1 Excel from WhatsApp; Downloads/Drive picker; denied-permission and offline retry; low-storage phone; push permission + a test reminder. Record: appears in share sheet? file arrives? message when skipped? sign-in kept?
## 6. Owner actions
Decide APK incoming-share work; run the matrix on one Android phone; confirm push secrets exist (names only); decide whether to state limits to users; approve fixed signing key for assetlinks if app links are wanted.

## Reviewer additions to A1.1 (comment 7543271848, 9 Dec 2026)
Every row of the limits table matches the code. New finding: sw.js receiveShare (public/sw.js:63-66) drops oversized files (and files over the 600 MB total, and beyond 100) without saying so when some files pass; /share-receive shows only ok / none / failed, no count. The vault path (receiveVaultSave) does count dropped files. Added to the phone-test matrix: share 3 files where 1 exceeds 20 MB → expect a count message (today: none) and to the post-hold list.
