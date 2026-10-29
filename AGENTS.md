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
- Pharmacy staff changes go only through security-definer RPCs (add/set_role/remove_business_member) that check the caller's role and write audit_logs; business_members has no direct write policies. scripts/pharmacy-access-check.ts verifies isolation with temporary accounts.
- Signed-in pages live under src/routes/_authenticated/ (client-side gate); the browser Supabase client with RLS is used, no server functions yet.
- Shop photos live in the private shop-photos bucket at <business_id>/<entry_id>-front|back.ext; storage rules and the shop_stock_validate trigger both check the first folder is the entry's shop, and photos are shown only via short signed URLs. scripts/stock-photos-check.ts verifies this.
- Stock entries carry review_status (needs_review/verified); only a person ticking the confirm box sets verified, so future label-reading suggestions can never auto-verify.
- Self-service workspaces are created only via the create_my_workspace RPC (new business + caller as owner, unique name, audited); nobody can join or claim an existing business except through owner/admin staff RPCs. Platform admin role does not exist yet.
- Chemist↔distributor links and orders change only through security-definer RPCs (request/respond_trade_link, submit_order, respond_order) that check membership and write audit_logs; partner shop names come from list_trade_links because businesses RLS hides other shops. scripts/orders-access-check.ts verifies isolation.
- Bills and payments are written only via record_bill / record_payment RPCs (distributor members only, audited); bill files live in the private bill-files bucket at <distributor_id>/<order_id>/<file>, readable only by the two bill parties via signed URLs, never replaced; party_payments has no write/delete access so the ledger is append-only. scripts/bills-ledger-check.ts verifies this.
- Entry is login-free: all public pages render without a session; only routes under _authenticated/ require sign-in, and the gate sends visitors to /auth?next=<path> (allowlisted by safeNext) which shows a short "private data" prompt and returns them there after sign-in. Sign-out returns to /.
- Patient data (patient_records, patient_medicines, patient-vault bucket at <user_id>/...) is owner-only by RLS; no business, staff or admin read path exists. scripts/modules-access-check.ts verifies this plus shortages, stock import and directory.
- Distributor stock files enter only via the import_distributor_stock RPC (owner/admin, file sha dedupe, audited); each import is a new stock_uploads row, older ones are kept. Parsing/mapping is client-side pure logic in src/lib/modules.ts.
- telangana_healthcare_directory is public read-only; listings show "Not verified" unless verification_status is exactly "Verified".
- Learning videos: edu_videos + private edu-videos bucket at <uploader_id>/<video_id>.ext; only business owners/admins (can_publish_videos) upload, each manages only their own; files are readable by anyone only while their row is published, via signed URLs. scripts/videos-wa-check.ts verifies this.
- WhatsApp bot: the only webhook is the Supabase Edge Function smooth-responder, deployed by the owner from the Supabase dashboard (this project cannot write edge function folders). Its v5 source lives in whatsapp/smooth-responder-v5 (Deno tests in handler_test.ts); src/lib/wa-bot.ts must stay identical to whatsapp/smooth-responder-v5/bot.ts (a bun test checks). It fails closed without WHATSAPP_APP_SECRET, queues by body hash, and sends live only when WA_LIVE_SEND=true AND the recipient is in WA_TEST_RECIPIENTS. wa_contacts/wa_events/wa_outbound are server-only.
- Chemist stock quantity changes after entry go through record_stock_movement RPC (member-only, refuses negative stock, audited); stock_movements is read-only to members, so history is append-only. scripts/moves-profiles-check.ts verifies this.
- Doctor/hospital profiles (care_profiles) are self-managed by their owner (one per kind); a trigger forces verification_status to stay as set by the server (always "unverified" until a verification process exists).
- Signed-in home (/pharmacy) shows big task tiles per workspace kind from src/lib/role-home.ts (chemist, distributor, hospital, clinic=doctor, patient); tiles only point at existing screens (a bun test checks routeTree). Loading/offline/retry UI is shared in src/components/net-status.tsx with text in src/lib/net-content.ts; use <Loading/> and <LoadFailed onRetry/> instead of bare "…" or dead-end errors.
- Task screens put <BackHome/> (src/components/task-nav.tsx) above the h1 and use <NotMember message/> for "not in a shop of this kind" so users always have a next step. On /doctors the profile editor shows only for doctor/hospital accounts or existing profile owners (showsProfileEditor in core2.ts); this is UI only, RLS is unchanged. Owner decisions and assumptions are logged in docs/handover/decisions.md.
