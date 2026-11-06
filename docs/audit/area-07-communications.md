# Area 07 audit — WhatsApp, sharing, videos, PWA, and patient communication

**Audit date:** 2026-11-06  
**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Scope requested:** WhatsApp, sharing, videos, PWA, and patient communication.  
**Conclusion:** The repository contains substantial implementation and focused tests, but this audit does **not** establish live end-to-end success. The strongest evidence is for pure client logic, local SQL access tests, and documented deployment configuration. Browser permission flows, real-device share/install behavior, production signed URLs, and live WhatsApp/Meta delivery remain dependent on runtime or owner-controlled services.

## Evidence and method

Reviewed the required guidance and source files:

- `AGENTS.md` and `supabase/AGENTS.md`
- `src/routes/_authenticated/whatsapp-link.tsx`
- `src/routes/learn.tsx`
- `src/components/share-fingertip.tsx`
- `src/components/whatsapp-share.tsx`
- `src/components/patient-communication.tsx`
- `src/components/patient-audio-message.tsx`
- `src/lib/pwa.ts`
- `src/lib/shared-files.ts`

Also traced the route tree and mounting sites, reviewed `share-receive`, shared-file banner, location sharing, `/my-health`, service-worker/manifest assets, WhatsApp source and deployment rules, migration `20261105185623_whatsapp_operations.sql`, SQL tests `98_whatsapp_operations.sql` and `90_uploads_care_verification.sql`, `scripts/videos-wa-check.ts`, and relevant unit tests.

Focused local test command:

```text
bun test src/lib/shared-files.test.ts src/lib/whatsapp-share.test.ts src/lib/wa-ops.test.ts src/lib/videos.test.ts
27 pass, 0 fail, 149 expect() calls
```

This is useful evidence for deterministic helpers and mocked/pure bot behavior only. It is not proof of a production browser, storage, database, Meta webhook, or WhatsApp conversation.

## Routes and entry points

- `/learn` — public learning-video page. It queries published `edu_videos`, creates one-hour signed URLs from private `edu-videos`, plays MP4/WebM, filters categories, and exposes an authenticated management section when the signed-in user has `can_publish_videos()`.
- `/whatsapp-link` — authenticated route from `src/routes/_authenticated/whatsapp-link.tsx`; the route tree confirms the public pathname is `/whatsapp-link`, protected by the authenticated gate.
- `/my-health` — authenticated patient home. Patient communication is under the optional **More/help** disclosure, after linked-shop and session checks.
- `/share-receive` — authenticated receiving page for PWA share-target files. It lists locally stored files and offers destination links.
- `/share-target` — POST target declared by `public/manifest.webmanifest` and handled by `public/sw.js`; it is not a React route.
- `/purchase-invoice`, `/sales-bill`, `/my-health` — destinations offered by `destinationsFor()` for chemists and patients. Destination pages consume the browser-local shared-file banner and then run their own upload/confirm flow.
- `/patient-orders` — authenticated chemist workflow that uses `WhatsAppShare` to send a patient join message to a WhatsApp-selected contact.
- `/orders` and return/invite flows — additional `WhatsAppShare` consumers for prepared outbound links/messages.

## Service classification

### 1. WhatsApp account linking and Phase 1 bot operations — **Partial / external dependency / owner action**

**Implemented workflow and controls:**

1. A signed-in person opens `/whatsapp-link`.
2. The page reads only the person’s own `wa_links` row (`wa_number, linked_at`) under RLS.
3. **Get code** calls `create_wa_link_code()`; the SQL creates a six-digit code valid for ten minutes, replaces the prior code, and audits creation.
4. **Send the code on WhatsApp** opens a prepared `wa.me` link using `WHATSAPP_BOT_NUMBER`; the user must send it from the number they intend to link.
5. **Check** refetches the own link row. **New code** replaces the code. **Unlink WhatsApp** asks for browser confirmation and calls `unlink_my_whatsapp()`.
6. The external Edge Function receives `LINK 123456`, calls service-role-only `wa_claim_link`, and then account operations are available to the linked number: `ORDER` → shop selection/YES confirmation → `wa_submit_preorder`; image/PDF → type selection → `wa_add_record`; `SHOP`; and `UNLINK`.

**Data sources and permissions:**

- `wa_links` is readable only by the linked authenticated user through a `user_id = auth.uid()` policy; direct client writes are revoked.
- `wa_link_codes`, `wa_link_attempts`, and `wa_pending` have no anon/authenticated table access.
- `wa_*` bot functions are service-role-only; app functions `create_wa_link_code` and `unlink_my_whatsapp` are authenticated-only.
- `wa_act_as()` switches the transaction identity to the linked user before calling the existing app rules. `wa_submit_preorder()` delegates to `submit_preorder`; `wa_add_record()` checks the linked user’s vault path, record ownership/idempotency, kind validation through the existing trigger, and consent timestamp.
- The SQL test covers anonymous denial, direct-write denial, code expiry/single use, five-attempt throttling, one-number/one-person behavior, shop membership, duplicate preorder idempotency, vault-path isolation, bad kind rejection, RLS isolation, and audit-log redaction.

**Why not verified working:**

- `whatsapp/AGENTS.md` says the only webhook is an owner-deployed Supabase Edge Function; this repository cannot deploy it. It documents v6 as deployed as smooth-responder version 9 but with **live sending off**. Live replies require owner-controlled `WA_LIVE_SEND=true`, an approved `WA_TEST_RECIPIENTS` allowlist, Meta/WhatsApp credentials, webhook configuration, and the correct Supabase secrets.
- The page’s `Send` link only opens WhatsApp; it does not prove the message was sent, received, linked, or that a reply returned.
- No live Meta conversation or production webhook invocation was performed. Therefore the app/database contract is well supported, but the end-to-end service is not verified.

**Responsible party:** AI coding agent can improve code/tests/docs; application owner/developer must deploy/configure/enable and test the Edge Function, Meta webhook, secrets, bot number, and approved recipient; Meta/WhatsApp is an external dependency.

### 2. Prepared WhatsApp sharing from the app — **Verified for URL/message construction; partial for delivery**

`src/components/whatsapp-share.tsx` renders a button-like anchor labelled **Share on WhatsApp**. It opens `waShareUrl(text)` in a new tab/window using `https://wa.me/?text=...`; the user chooses the recipient in WhatsApp. `src/components/share-fingertip.tsx` first tries `navigator.share()` with a role-specific message, then exposes **WhatsApp** and **Copy** fallback actions when native share is unavailable or fails. It supports chemist, distributor, hospital, doctor, and patient recipient roles through allowlisted role parsing and generated links.

`src/lib/whatsapp-share.test.ts` verifies safe URL encoding, Telugu-first prepared messages, and that patient/shop or distributor invite messages contain only the intended link/code rather than prescription, medicine-name, or rupee data. This supports the deterministic construction only. There is no evidence that WhatsApp opened successfully on a real device or that a recipient received the message.

**Responsible party:** AI coding agent for deterministic logic; user/device/browser for native share; WhatsApp for opening and delivery.

### 3. PWA install/offline shell — **Partial / device and hosting dependent**

`src/lib/pwa.ts` registers `/sw.js` only in production, outside iframe/editor preview, and away from localhost/preview hosts. Registration is deferred until page load and failures are deliberately swallowed. `beforeinstallprompt` is retained for a custom install bar; `promptInstall()` returns whether the user accepted. The manifest supplies standalone display, icons, scope/start URL, and medical/business categories.

`public/sw.js` uses network-first navigation, caches only `/assets/`, avoids Supabase/API/private-data caching, and provides `/offline` or `/offline.html` fallback. The manifest declares a multipart POST share target at `/share-target`; the worker accepts up to 10 non-empty files of at most 20 MB into browser IndexedDB for one hour, then redirects to `/share-receive`.

Unit tests cover manifest/worker agreement, local retention/redirect, rejected/empty input, storage failure, signed-out return to receive page, and install behavior when an offline page is missing. The implementation is intentionally optional: it can silently fail and the app continues without a worker.

**Not verified:** actual install prompt eligibility varies by browser, HTTPS, manifest/icon availability, prior installation, and user action. Offline navigation and share-target POST were not exercised on a real Android/iOS device or deployed host. The worker comments record that `/offline` returned 404 on one published host, although fallback to `/offline.html` and non-blocking precache are implemented. This is not a claim that the current production host is fixed.

**Responsible party:** application owner/developer for HTTPS/host routing and published assets; browser/device for install/share support; AI coding agent for additional automated/device-test coverage.

### 4. PWA file sharing into the app — **Partial (good local design; destination completion depends on existing screens)**

The flow is: phone Share menu → POST `/share-target` → service worker validates basic size/count and stores files in browser-only IndexedDB → `/share-receive` → signed-in user sees files and chooses a destination → destination screen’s `SharedFilesBanner` invokes its normal picker/validation/confirm path. `src/lib/shared-files.ts` adds the stricter MIME/size checks after Android MIME repair, removes expired/unusable rows, caps display at ten, and defines destinations by account type:

- patient: `/my-health` for prescription/report;
- chemist: `/purchase-invoice` or `/sales-bill`;
- other/unknown roles: no destination.

No upload occurs in the service worker or receiving page. This is a positive privacy property. The shared blob is local and expires after one hour; it is removed when used/discarded or during reads when stale.

Focused tests pass for TTL boundary, supported images/documents, MIME repair, role destinations, manifest/worker wiring, and signed-out receiving. However, end-to-end completion still depends on the destination screen consuming the files, the user confirming, and Supabase storage/RLS accepting the subsequent upload. No device share-target or real destination upload was performed.

**Responsible party:** AI coding agent for local flow/tests; application owner/developer for real-device and production-host verification; browser/PWA implementation is an external runtime dependency.

### 5. Learning videos — **Partial / pending content / external storage dependency**

`/learn` is public and queries only `edu_videos` rows with `published = true`, newest first, limited to 200. Category buttons filter client-side. Selecting a video creates a one-hour signed URL from private bucket `edu-videos`; the player provides play/pause, seek, mute, fullscreen, low-data behavior, loading/error states, and MP4/WebM playback. Signed-out visitors see a sign-in link for management; signed-in users call `can_publish_videos()`.

Authorized owners/admins can upload MP4/WebM with bilingual titles/descriptions, category, rights checkbox, and draft state; upload writes the private object first, inserts the row, and removes the object if row insertion fails. They can publish/unpublish and delete their own rows. The SQL guidance and `90_uploads_care_verification.sql` establish private bucket/type/size restrictions (`video/mp4`, `video/webm`, 50 MB) and owner/admin publication boundaries. `scripts/videos-wa-check.ts` is an executable live-check script that creates temporary users/business data and tests owner vs plain-user permissions, folder isolation, draft invisibility, signed URL access after publication, immutable file path, and cleanup.

**Why not verified working:** unit tests cover upload rules/filter/path/time logic, and the SQL/script are evidence of intended/security behavior, but no production `videos-wa-check.ts` run or real signed URL fetch was available in this audit. The project’s content strings explicitly say video content is still pending; an empty published table will render an empty state even though the feature code is present. A rendered player is not evidence that any published clip exists or plays on the deployed host.

**Responsible party:** application owner/developer for supplying/publishing rights-cleared clips and running the live access check; Supabase Storage/database is an external dependency; AI coding agent for defects found by tests.

### 6. Patient audio message — **Partial / browser-only, no persistence or recipient dispatch**

On `/my-health`, under **More/help**, `PatientCommunication` loads active linked shops with `supabase.rpc("list_my_shops")`. The patient can open **Voice message**, select an active shop, record up to 60 seconds through `getUserMedia` and `MediaRecorder`, preview the local clip, explicitly tick a confirmation checkbox, then use native `navigator.share({ files: [clip] })` or download it. **Discard** cancels guidance, invalidates pending runs, disposes the recorder, and revokes the object URL. No audio upload, database insert, server route, AI call, or automatic shop delivery is present.

The component guards secure context, microphone/MediaRecorder support, native file sharing, stale async callbacks, and object URL cleanup. Spoken guidance is opt-in and cancelled before microphone/share operations. The selected shop is UI context only; it is not sent to a server or embedded into the file share payload.

**Classification:** client recording and explicit handoff are implemented, but the requested communication outcome is only “share/download a local file.” There is no application-level delivery confirmation to the selected shop and no evidence a real browser granted microphone permission or that a recipient app accepted the file. If the product expectation is in-app or shop-directed messaging, that work is missing.

**Responsible party:** AI coding agent for any desired server/delivery feature; application owner/developer must decide and specify recipient/delivery semantics; browser/OS/share target is external.

### 7. Patient location sharing — **Partial / external browser APIs**

The same patient communication area offers **Location**. It can capture a geolocation pin with secure-context and permission checks, show accuracy/time and a map preview, accept typed or speech-entered address, read a confirmation message aloud, require explicit confirmation, and then use native share or clipboard copy. State is ephemeral and keyed to user/shop changes; no location is persisted or sent to Supabase. Stale GPS and speech runs are invalidated on reset/unmount/language/shop changes.

This is a reasonably complete local preparation flow, but no live geolocation, speech-recognition, speech-synthesis, native-share, or clipboard run was performed. “Share” means handing text to the OS/user-selected app, not confirmed delivery to a shop. Poor GPS accuracy is warned about but not corrected.

**Responsible party:** browser/OS permission and native share/clipboard APIs; user selects the recipient; application owner must define any server-side delivery requirement.

### 8. Patient communication panel wiring and linked-shop data — **Partial**

`PatientCommunication` is mounted only for a signed-in session on `/my-health` and only after the optional More disclosure is opened. It calls `list_my_shops`, filters `status === "active"`, and remounts panel state when the user or active-shop scope changes. This supports privacy/isolation and avoids showing inactive shops. The call and UI can fail without an explicit error state in this component: query errors yield an empty active-shop list, so the user may see “no shop” rather than a network/retry explanation. That is a concrete UX gap.

No communication data is stored by these components. The linked-shop selection does not create an app message, notification, WhatsApp outbound record, or audit event.

## Missing work and owner actions

1. **Run and record a real WhatsApp test** with an approved test number after verifying the deployed smooth-responder version, Meta webhook, app secret, service-role key, bot number, `WA_LIVE_SEND`, `WA_TEST_RECIPIENTS`, inbound media download, outbound status callbacks, and rollback plan. Owner/developer and Meta/WhatsApp; not possible from repository-only tools.
2. **Run `scripts/videos-wa-check.ts` against the intended Supabase project** with a sample clip and service credentials, and verify the deployed `/learn` page has at least one rights-cleared published video. Owner/developer/Supabase.
3. **Exercise PWA on real supported devices/browsers**: install prompt, service-worker registration, offline navigation, Android Share menu POST, signed-out return/sign-in, IndexedDB expiry, and destination upload confirmation. Owner/developer and device/browser; not established by Bun tests.
4. **Decide whether audio/location are merely user-controlled handoffs or true patient-to-shop communication.** If true delivery is required, build an explicit recipient/delivery mechanism, authentication/authorization, persistence/retention policy, shop UI, audit trail, and failure/retry semantics. Application owner/developer must specify; AI coding agent can implement after that decision.
5. **Add visible retry/error handling for `list_my_shops` in `PatientCommunication`.** Current query errors collapse into zero active shops. AI coding agent can implement this.
6. **Clarify content/status language for `/learn`.** The route is implemented, but project copy and pending metadata state content is still pending. Owner must supply and publish approved content; do not label the service fully working until a real clip is accessible and playable.
7. **Verify production host routing for `/offline` versus `/offline.html` and correct the host or worker if needed.** Owner/developer controls hosting; worker currently degrades safely but the preferred offline URL may be missing.

## Final status summary

- **Verified by code/tests:** deterministic WhatsApp URL/message construction; pure WhatsApp command/order/media-choice behavior with fakes; SQL access-control intent and test coverage for Phase 1; local shared-file TTL/MIME/destination rules; manifest/service-worker contract tests; video validation/filter/path helpers.
- **Partial:** WhatsApp app linking and bot contract; prepared WhatsApp sharing; PWA shell/install; PWA file handoff; learning-video UI/storage workflow; patient audio and location handoffs; patient communication panel wiring.
- **Pending:** rights-cleared/published learning content and production live checks; real-device PWA/share tests; any true in-app audio/location delivery product behavior.
- **External dependencies:** Meta WhatsApp/Graph API and webhook; owner-deployed Supabase Edge Function/secrets; Supabase database/storage/signed URLs; browser/OS microphone, geolocation, speech, native-share, clipboard, install, and IndexedDB capabilities.
- **Impossible to establish with current repository-only tools:** live WhatsApp delivery/receipt, real recipient acceptance, production video signed URL playback, real-device installation/share-target behavior, and end-to-end patient communication delivery.
