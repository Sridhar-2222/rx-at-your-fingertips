<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- All visible landing/role text lives in src/lib/content.ts as {en, te} pairs, read via useLang() — keeps Telugu/English in sync and testable (bun test src/lib).
- Pharmacy Stock (Sai Stock migration) text and statuses live in src/lib/stock-content.ts as fixed values; no DB reads until the owner approves a later stage, so nothing claims to be connected before it is.
- Test files (*.test.ts) are run with bun test and excluded from tsconfig, because bun global types break the Supabase fetch types.
- Role dashboard previews read fixed text from src/lib/dashboard-content.ts; a feature may be marked "working" only after it is verified with secure role access, so previews never overstate what exists.
- Signed-in pages live under src/routes/_authenticated/ (client-side gate); the browser Supabase client with RLS is used, no server functions yet.
- Entry is login-free: all public pages render without a session; only routes under _authenticated/ require sign-in, and the gate sends visitors to /auth?next=<path> (allowlisted by safeNext) which shows a short "private data" prompt and returns them there after sign-in. Sign-out returns to /.
- Signed-in home (/pharmacy) shows big task tiles per workspace kind from src/lib/role-home.ts (chemist, distributor, hospital, clinic=doctor, patient); tiles only point at existing screens (a bun test checks routeTree). Loading/offline/retry UI is shared in src/components/net-status.tsx with text in src/lib/net-content.ts; use <Loading/> and <LoadFailed onRetry/> instead of bare "…" or dead-end errors.
- Task screens put <BackHome/> (src/components/task-nav.tsx) above the h1 and use <NotMember message/> for "not in a shop of this kind" so users always have a next step. On /doctors the profile editor shows only for doctor/hospital accounts or existing profile owners (showsProfileEditor in core2.ts); this is UI only, RLS is unchanged. Owner decisions and assumptions are logged in docs/handover/decisions.md.
- Guest demo (/demo, /demo/$role, issue #32): fixed synthetic data in src/lib/demo-content.ts, no Supabase reads/writes; private tiles go to /auth?next= (optional sign-in), so guests never touch real records and Auth/RLS stays unchanged.
- Subdirectories supabase/ and whatsapp/ have their own AGENTS.md (data/security rules, bot rules); read them before changing data, RPCs, storage, OCR or WhatsApp code.
- Installable app / Play: public/manifest.webmanifest, public/sw.js (network-first pages, caches only /assets/, never Supabase; registers only on the published site, src/lib/pwa.ts), public/offline.html. Launch kit + Manus handover in docs/launch/. /privacy and /delete-account text: src/lib/legal-content.ts (SUPPORT_EMAIL); keep it matching the Play Data safety form.
- Optional cloud AI (Gemma 4 31B on Google's Gemini Developer API free tier) runs only in server routes src/routes/api/gemma-read.ts and gemma-explain.ts with GEMMA_API_KEY or GEMINI_API_KEY; never via any other provider/gateway and no paid fallback. They verify the user with auth.getUser and act as the user (RLS + can_access_chemist_capture), never service role. Reading needs explicit per-draft opt-in, only product/purchase photos (sales bills and prescriptions never sent), and only fills empty fields with verified reset. Explanations get aggregate numbers + generic ids only (validateExplainInput rejects anything else). Pure logic and tests: src/lib/gemma-core.ts, src/lib/date-report.ts, src/lib/paginate.ts. Report totals must come from complete reads (fetchAllExact: ordered by id, exact count per page, fail on partial/changed/duplicate) because the API silently caps rows; linked bill grand totals, capture line values and movement values are separate and never summed; only today's balance is shown (backdated/opening stock make historical balances unreliable). Explanations with any number not in the report are refused, not flagged. The old supabase/functions/ocr-read is not called by the app.
- Cloud consent starts the saved-photo reader immediately; automatic-photo-reading.ts guards eligibility and resolves public Supabase auth config so external integrations need no private auth bypass. Google keys belong in Lovable app secrets, not only external Supabase Edge secrets, because these runtimes do not share secret stores.
