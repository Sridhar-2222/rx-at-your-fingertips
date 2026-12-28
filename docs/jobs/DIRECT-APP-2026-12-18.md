# Direct Jobs and Business app — draft (2026-12-18)

The existing 32 Work screens and labels are retained. The direct-action map now uses the existing authenticated job and business screens for supported actions. No new database or migrations, no new accounts, no WA bot or deployment changes.

## Verified database metadata (read-only)
- Project fsftbvchnifshndssowe: public hj_web_me, hj_web_save_profile, hj_web_apply, hj_web_answer, hj_web_post_job, hj_web_close_job, hj_web_applicants, hj_web_shortlist exist and authenticated has EXECUTE. Existing account-to-phone link and server-side access controls remain; no credentials are included.
- Business uses customer_vault.businesses, business_members, catalog_items, biz_orders and existing RPCs. The business profile route still honors owner/admin controls.
- pn_offers is a worker contact offer, NOT a retail sale offer. Do not reuse it for retailer clearance. Retail offer expiry/quantity/old-price flow requires a separately reviewed schema and UI.

## Delivered scope
- Seeker: resume create/edit, download text, search by title/place/note, apply, application list, shortlist and consent to share contact.
- Employer: dedicated post page, own postings/application candidates/shortlist/close; no public candidate data or bulk contact sharing. Existing app requires linked WhatsApp identity.
- Business: jump to existing real profile, catalog, orders, and owner dashboard. Product photo upload and catalogue share through existing component.
- Unimplemented screens retain existing chat fallback; do not claim those actions are fully in-app. AI training/evaluation, resume file upload, opportunity matching, retail clearance offers, worker matching, full-time/part-time tagged filters and Android build updates remain follow-up.

## Acceptance gate
Review branch and CI; then owner approval for merge/deploy. Test with a consenting linked test account: save resume, post a test vacancy, apply from separate test applicant, shortlist, consent/decline, close and clean up. Test business owner vs staff, catalogue, order privacy, and phone/back behavior. Do not touch genuine records for test. Main, live bot, existing database untouched by this PR.

Local pure-code verification: 32 screen IDs retained, 23 direct action links, original parent path, whitelist validation, and resume text privacy checks passed. Full build/CI and real linked-user testing pending.
