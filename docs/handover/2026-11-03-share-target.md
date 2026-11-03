# Share into Rx Fingertip (Android Share menu) — 3 November 2026

Problem: on the owner's phone the file chooser inside the app lists only Camera, Video and Files. The app's upload buttons ask for any file or photo, so the limit is the phone's chooser, not the app.

Change (written directly on GitHub, no Lovable credits):
- `public/manifest.webmanifest`: Web Share Target. POST `/share-target`, multipart, field `files`, photos + PDF/Word/Excel/CSV.
- `public/sw.js` (cache version rxf-v2): receives that POST, keeps up to 10 files of at most 20 MB in browser-only IndexedDB (`rxf-share`) and redirects to `/share-receive`. No upload, no network call, no Supabase access.
- `src/lib/shared-files.ts`: store helpers, one-hour expiry, type/size check (reuses Android MIME repair), destinations by account type.
- `src/routes/_authenticated/share-receive.tsx`: lists the received files, offers destinations: patient → My records (vault); chemist → Purchase invoice or Sales bill. Other account types see a message; files wait one hour. Discard button.
- `src/components/shared-files-banner.tsx`, shown in the patient vault and in purchase/sales capture: one tap adds the shared files to that page's own picker. The page's existing checks, consent and verify/confirm steps still apply. Product-label capture is unchanged (photos by camera only).
- `src/routeTree.gen.ts` updated by hand (the generator could not be run here).
- Tests: `src/lib/shared-files.test.ts` (7, including the service worker run against a mock).

Limits and honest status:
- Share targets only work when the app is installed to the home screen from Chrome (Add to Home screen). Android refreshes an installed app's manifest on its own schedule, so removing and re-adding the app is the quickest way to see the new Share entry.
- This sandbox could not download npm packages (registry blocked), so the full suite, TypeScript and production build were NOT run here. They must run in Lovable before publishing.
- Not tested on a real phone: Share from Drive/Photos/WhatsApp, installed-app behaviour, vault/capture hand-off.
