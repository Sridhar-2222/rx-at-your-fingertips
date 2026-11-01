# Capture review recovery and approved reader boundary

## Change

Review-page corrections and uploaded-photo references are now kept in the same per-user/shop/operation IndexedDB draft as the photo step. Reopening reconciles an uploaded draft with the server before editing; an already-recorded draft opens with Saved to stock. Verification and cloud consent are never restored. Local operations are serialized so a late write cannot undo confirmation cleanup or reset.

Photo replacement changes the automatic local reader signature. Compression completion is ignored after draft reset/open/unmount, with capture controls disabled during preparation. Successful confirmation invalidates the stock-records query as well as capture history.

The optional Google reader no longer forwards to the legacy Supabase ocr-read function when the app Google key is missing. That deployed function can use other paid providers and did not meet the free-Gemma-only consent. The app now returns not_configured without downloading/forwarding photos when its Google key is absent. This does not configure a Google key or improve Tesseract recognition accuracy.

## Validation

- Targeted recovery/reader/capture tests: 28 pass, 0 fail.
- Production vite build: pass.
- TypeScript noEmit: pass.
- Wider src/lib suite: 326 pass; one Android manifest test blocked because PNG icons are absent from this connector-fetched local snapshot. GitHub connector rejects binary blobs; the repository icons were not changed.
- Independent read-only RPC review: confirm_chemist_capture locks the draft and returns already_recorded on retries. No migration or live inventory edit was made.
- Live browser: public pilot entry opened a separate TEST chemist space without typed credentials. Shop 33 and Mega were not used for test stock.

## Not yet validated

These changes are on a development branch only. No merge or deployment was performed. Ten real medicine photo examples have not been tested for extraction, save, and reopen. Actual reader configuration must be checked in the application runtime; this patch deliberately does not route around a missing Google key. Draft recovery uses a safe Retry screen if uploaded-draft status cannot be read, retaining the device copy.
