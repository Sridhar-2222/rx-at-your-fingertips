# Universal upload/share repair — audit 1 (static source audit only; NOT device-tested)

Branch: claude/universal-upload (from origin/main). Nothing deployed. No real-device evidence yet.

## What exists
- Shared: components/upload-choices.tsx (Camera · Gallery · Any file/WhatsApp, no type filter, files copied before input cleared, type sniffed by lib/document-upload.ts normalizeUploadsAsync) and components/document-picker.tsx. Used by: vault-saved, phone-papers, biz-vaults, hospital worklist, order-fulfilment, bill-scan, chemist-capture workspace, patient-vault, bills-ledger, biz/accounts, match/card-extras, khata-space, team-commands, guest-browse, rx-reading, my-shops.
- Inbound share: public/apps/vault.webmanifest share_target POST /vault-save, accept */*, handled by public/sw.js (works only for the installed PWA / Android Chrome "Share", published site only).

## Surfaces that bypass the shared picker (raw <input type=file accept=...>) — ~20 files
Image-only filters (WhatsApp PDFs/odd-typed files are greyed or refused): vault-invoice-form (purchase bill camera+gallery), bill-scan-panel, simple-bills, expiry/shelf-walk, vital-check, shortage-photo-read, shop.$word, _authenticated/simple, rx-desk/task-cards (accepts PDF but no sniff), rx-desk/stock-list-import, biz-catalog (photo/video), business-app logo, temple/nitya-bhakti (image + audio), temple/consult-manage, driver/travel-personal, kids-media (intentional, local only), learn.tsx (video/mp4,webm only), social-import (zip/json/csv list).
Hypothesis (unverified): on Android Chrome and the WhatsApp in-app browser, a filtered accept hides/greys "DOC-…-WA0001" style files and files with empty/odd MIME; capture="environment" forces the camera and skips the file list; the in-app browser may not support file inputs or share_target at all.

## By department (status: static finding only)
- Chemist: capture workspace uses shared picker for documents, Gallery image/* by design; purchase bill (vault-invoice-form), shelf-walk, shortage photo, simple-bills, stock-list-import are image-only raw inputs -> candidates to move to shared picker.
- Distributor: order-fulfilment, bills-ledger use shared picker (OK in source).
- Patient: patient-vault uses three raw inputs + UploadChoices; vital-check image-only.
- Employment (Match): card-extras uses shared picker; resume export/print not built.
- Temple: nitya-bhakti, consult-manage raw image/audio inputs.
- Business: biz-catalog raw photo/video, business-app logo raw, khata/biz accounts shared.
- Outbound: no common print/download/share for resumes; resume editable/printable/forwardable NOT built.

## Not verified / blocked
- No Android device or WhatsApp in-app browser here; failures NOT reproduced. Storage/RLS/size errors not exercised.
- Next slice (proposed): one useUpload hook + role validators (type/size/error text) and progress/retry/preview, migrate the raw image-only inputs above to it behind tests; resume print/PDF/share. Needs a device test plan.

## Slice 1 built (10 Dec, branch claude/universal-upload)
- src/lib/upload-rules.ts (+test): per-role rules (bill/photo/document/resume/media/audio), type by uploadMime (extension fallback for WhatsApp files with empty/odd MIME), size cap, empty-file check, bilingual refusal reason, uploadWithRetry. 6 tests.
- vault-invoice-form (purchase bill photo) migrated from two raw image-only inputs to UploadChoices + checkUploads("photo"): "Any file / WhatsApp" now available, refusals are shown instead of greyed.
- src/lib/resume-export.ts (+test): escaped printable HTML (browser Print / Save as PDF), Word-compatible .doc, plain text. NOT yet wired to a screen; no real .docx/PDF generator.
- Still raw/unmigrated: the other ~19 surfaces listed above. Progress bar/preview UI not built. No device test done.
