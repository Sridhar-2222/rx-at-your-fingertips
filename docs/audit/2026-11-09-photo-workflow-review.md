# Product photo workflow review — 9 November 2026

Source inspected: main `32c806e89baefb79ca0026a9491de3ba05ab91cb`. This is a bounded code repair and acceptance record, not certification of every feature or OCR accuracy.

## Operator task and execution

The first Chemist home button is Sell. Its Sales slip screen records a photographed paper slip after staff select existing batches, enter quantities/rates, check the total and explicitly confirm. Sales handwriting reading remains manual. The previous Sell repair is merged as PR #115.

The supplied product photos exercise Stock → Product photos (`/photo-batch`) → Check & confirm (`/photo-check`) → Stock records (`/stock-records`). The phone groups and compresses photos and keeps unsent files in account/shop-scoped IndexedDB. Upload creates private capture drafts through the existing authenticated save RPC. A configured, consented reader suggests fields; the person checks them. Only explicit confirmation changes stock, followed by the existing review process.

## Findings and repair

| Component | Finding | Change / remaining acceptance |
|---|---|---|
| Queue retrieval | Review and reader queries silently stopped at 200 drafts; older unread drafts could hide newer ones indefinitely | Shared exact-count pagination, stable created_at/id order, existing user/shop/operation/status filters |
| Missing photo | Upload skipped a missing local photo and could declare the whole batch complete | Resolve every side before any server write; refuse incomplete batch |
| Draft restoration | Missing local sides were silently dropped | Retain their slots, show an explanation and allow replacement in the same product |
| Phone storage | Best-effort IndexedDB saves did not report failure | Save returns commit success; batch warns or stops when files cannot be retained |
| Concurrent actions | Upload could start during photo preparation; rapid repeated Send relied only on a React state flag | Synchronous preparation/upload guards; disable consent controls during preparation |
| Retried batches | Photos could be added to an already-uploaded last product and then skipped on retry | Uploaded group stays closed; Next product starts another; gallery can create a new product |
| Cost/speed text | Claude description contained unverified fixed rupee/time estimates | Remove these estimates; retain provider/cost classification |
| Photo ordering | Gallery timestamps and names do not prove correct physical front/back pairs | Operator must inspect grouping before consent; arbitrary regrouping remains pending |
| Multiple packs / carton contents | Photo count is not inventory quantity; a kit can contain several parts and expiry stamps | Manual count and product/pack review required; do not auto-count from pictures |
| Storage/retry reconciliation | Lost final acknowledgements can cause repeated draft saves and reader restarts | Further acceptance needed; no claim of complete fault-tolerant transaction recovery |

## Evidence

- 704 unit tests across 99 files passed; TypeScript and production build checked separately.
- New regression tests cover a queued draft after 620 older drafts, later-page failure, missing back-photo rejection and unavailable local storage.
- Live public Chemist entry and English/Telugu switching were observed. Sell preserved its destination when it reached sign-in. No authenticated sale or stock write was performed.
- Read-only database checks found 35 capture records (21 product drafts, 11 recorded products, 1 sale draft, 2 purchase drafts). Product drafts included 13 single-photo and 8 multi-photo drafts. This is an aggregate inventory, not evidence that any particular user's draft is correct.
- Referenced capture objects were present at the time of the check; relevant buckets were private, and RLS was enabled on the checked capture/stock/member/patient tables. This does not prove every cross-role access case.
- 40 supplied files contained 38 unique images and 2 exact duplicate uploads. A raw Tesseract CLI 5.3.4 English screening was weak on many images. It is not a benchmark of the app's enhanced Tesseract browser pipeline or its configured cloud readers; do not publish an OCR accuracy percentage from this screen.
- An attempted automated mobile browser trial was blocked because this runtime has no installed Chromium executable. The prepared synthetic harness uses intercepted requests only, and was not counted as a passing browser test.

## Release acceptance still required

Use designated owner/staff test accounts and synthetic inventory: save a front/back pair, replace one side, deny local storage, interrupt preparation/upload, retry after response loss, double-tap Confirm, reload and retrieve the record, verify quantity once, verify another shop cannot access it, and test on the actual low-memory Android phone. Keep patient documents and handwritten sales slips out of product-label cloud calls.

The full saved project tracker holds all role actions and shared work. Source mapping, unit checks, publication and a completed operator transaction are separate statuses.
