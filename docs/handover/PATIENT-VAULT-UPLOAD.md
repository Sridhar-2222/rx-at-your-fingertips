# Simple patient document vault — 1 November 2026

Entry: `/my-health`. Implementation checkpoint: `e27963d` (final handover notes follow it). Baseline before this task: `fcc0c99`, whose pilot patient entry fix was verified in live public assets earlier today.

## Delivered
- Prescription is the default; large Prescription/Report choices, camera and photo/file picker. No required title or date entry. Generated title uses the chosen type plus upload date/time, never a guessed clinical date.
- Explicit private-storage consent remembered per account on this browser/device; selection without consent does not upload. Granting consent starts the waiting selection, and subsequent valid selections start immediately. Patient documents never go to an AI provider.
- Account-keyed vault state and exact paginated owner-scoped reads on open, newest upload first, refresh after saves, loading/empty/retry states.
- Deterministic account-and-file-content UUID prevents duplicate rows across retry/reload/new filenames. Synchronous lock prevents double selection/consent races. Failed insert reconciles the record before removing storage; unknown commit state does not delete a potentially committed file. Failed cleanup is reported honestly.
- Every card has written month/year, type/icon, name, short reference, View/Delete and existing shop-share controls. Supplied document dates are preserved; unknown dates remain null and say “Uploaded in [Month Year] — document date not set”. September red, October blue, November charcoal; other month tones contrast against white text.
- Compact optional document name/date correction before selection and on saved cards. Refills remain intact inside an optional collapsed section.

## Narrow database change (already applied)
`supabase/migrations/20261101053742_293f2941-2f54-4613-828f-a86bb34cd98c.sql`: grants only title/record_date updates, adds owner-only update RLS, invokes the existing validation trigger on those changes. Required because patient_records had no update policy; no existing rows, storage rules or other permissions were rewritten. Generated types remain unchanged.

## Exact files
- `src/components/patient-vault.tsx` (new)
- `src/lib/patient-vault.ts` (new)
- `src/lib/patient-vault-content.ts` (new)
- `src/lib/patient-vault.test.ts` (new)
- `src/routes/_authenticated/my-health.tsx`
- `src/styles.css`
- migration above
- `AGENTS.md`, `roadmap.md`, this handover

## Verification
`bun test src/lib`: 295 pass, zero fail, including 17 new vault tests covering consent, invalid files, repeat selection/retry, synchronous race lock, unmount, account changes, insert/storage failure, cleanup failure, lost insert response, distinct account identity, nullable clinical dates, IST month boundaries and year separation.

Automatic preview checks: build OK, last verified entry 05:42:16 UTC. Playwright at EN390/TE360 (all Supabase requests mocked, synthetic session/files/records only): existing records loaded; no upload before consent; automatic save after consent; repeated selection no extra upload/row; reload preserves consent and loads docs; DB failure cleans storage and retry succeeds; invalid file refused; September date corrected to October; other account sees empty vault/no inherited consent; no horizontal overflow and zero page errors. Individual September red/October blue/November charcoal cards inspected. Screenshot/script evidence remains under `/tmp/browser/patient-vault/`, not repository assets.

## Limitations and release scope
- No real patient upload, real account, outgoing message, model call, keys, billing or frontend publication used. Real Android camera/gallery and live storage end-to-end remain unverified.
- Progress indicates genuine stages, not an invented byte percentage. Browser storage restrictions mean consent is remembered only for the current visit.
- Duplicate protection matches exact file bytes per account. Cropping/re-encoding a document produces a distinct file; older random-ID records are not retroactively deduplicated.
- Failed cleanup is not represented as success; retry must reconcile. Browser closure can leave an orphan private object until the exact same file is retried. No guessed recovery or data reset.
- Saved document loading fails explicitly above 20,000 records rather than truncating silently.
- Migration reported 82 pre-existing security findings and none introduced: 17 RLS-no-policy info, 64 security-definer execution warnings, disabled leaked-password protection. Not altered in this task.
- Source diff from `fcc0c99` contains only the vault feature, its styles/tests/docs and the narrow metadata migration. Patient entry, location and OCR sources are unchanged. Live fingerprint previously checked: `/assets/index-t7Q3xDAm.js`; frontend has not been deployed again here.