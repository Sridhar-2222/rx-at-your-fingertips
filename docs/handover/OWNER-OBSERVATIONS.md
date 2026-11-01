# Owner observations

## Coverage
- Shared SiteShell placement: one collapsed panel below page content, hidden when printing.
- `/demo` and every supported `/demo/$role`; `/roles/$role`, `/dashboards` and `/dashboards/$role`.
- `/pharmacy`, `/my-health`, `/my-shops`, `/my-medicines`, `/shop-stock`, `/purchase-invoice`, `/sales-bill`, `/stock-records`, `/stock-review`, `/stock-report`, `/stock-moves`, `/stock-import`, `/shortages`, `/orders`, `/patient-orders`, `/rx-reading`, `/directory`, `/directory-admin`, `/doctors`, `/learn`, `/welcome`, `/stock`, `/stock/checklist`, `/stock/status`.
- Auth, password reset, callback/API, invitation-code, legal and printable-poster pages excluded.

## Device saving and handoff
- Save/update writes one current note per page in a versioned account namespace; guests have a separate namespace. All observations lists saved notes by page and IST timestamp, newest first. Selecting a page allows editing its saved note; unsaved edits require confirmation before switching.
- Account and path changes remount the panel. Pending copy/share completions cannot update a different panel.
- Empty saved text removes that page's note, explicitly acknowledged. Denied, corrupt or silently discarded storage does not produce a saved confirmation.
- Current export uses editable text and its saved timestamp, or the current time when edited. All export uses saved notes only. Pathnames exclude query strings/fragments; account IDs and application records are never added.
- Native sharing starts only on a tap. Cancellation preserves text; unsupported/failed sharing falls back to clipboard, then selectable text.
- Copy & open Lovable copies the export and opens the exact existing project, with explicit paste/send instructions. ChatGPT similarly opens its homepage. No automatic submission, invented prompt parameters, integration, credentials or model calls. Clipboard failure shows selectable text plus the destination link instead of opening automatically.

## Changed files
- `src/lib/owner-observations.ts`
- `src/lib/owner-observations-content.ts`
- `src/lib/owner-observations.test.ts`
- `src/components/owner-observations.tsx`
- `src/components/site-shell.tsx`
- `AGENTS.md`, `roadmap.md`, this handover.

## Checks and limitations
- 320 Bun tests pass; automatic build/typecheck checks report build OK.
- English 390px / Telugu 360px browser checks: per-page save/update/reload, all-note copy, share success/cancellation, exact Lovable/ChatGPT popups and no opener, clipboard/selectable fallback, denied storage preserving edits, all demo roles, auth exclusions, minimum 48px controls and no horizontal overflow.
- Synthetic account A/B/guest isolation and single-panel presence verified on patient/chemist task routes.
- No real external Supabase account or native device share sheet was tested. Printing exclusion is tested in pure logic and source; the existing QR launch flag redirects `/shop-poster` to `/patient-orders` before rendering.
- Device storage is not encrypted backup or cross-device sync; clearing browser storage removes notes. Anyone using the same signed-in account on this device uses that account's note space.
- Nothing published; no application records or auth/OCR configuration changed.