# WhatsApp Phase 1 — approved by owner 6 Nov 2026

Prepared 5 Nov 2026; approved 6 Nov 2026. Status: migration **live** as `20261105185623_whatsapp_operations`
(security audit 8/8 on live), branch merged to `main`, Edge Function `smooth-responder` v6 deployed (version 9) with live sending **off**; Lovable published.
`APP_PUBLIC_URL` not set yet (bot falls back to the project--…lovable.app address). Step 4 below
(real number, `WA_LIVE_SEND`) is still waiting for the owner.

WhatsApp becomes a second door into the **same** operations engine as the app. No separate chatbot, no AppSheet, no rebuild.

## What a person can do on WhatsApp (after linking)

| WhatsApp message | Engine call (existing rules) |
|---|---|
| `LINK 123456` (code from the app) | links this number to the signed-in account |
| `ORDER Dolo 650 x2, Pan 40` → `YES` | `submit_preorder` (joined shop only, 1–20 items, max 5 open) |
| photo / PDF → `1` Prescription, `2` Report, `3` Other | saved to the person's own `patient-vault` folder + `patient_records` (same validation, consent time) |
| `SHOP` | `list_my_shops` → the shop's WhatsApp link |
| `UNLINK` (or "Unlink" in the app) | removes the link |

**Privacy rule kept:** no photo is sent to any AI. Prescriptions sent on WhatsApp are stored for the person; the pharmacist
confirms lines as today. Unlinked numbers get only menus/link instructions; their photos are not downloaded.

## Schema changes (`supabase/migrations/20261105185623_whatsapp_operations.sql`)

New tables (all RLS on):

| Table | Purpose | Client access |
|---|---|---|
| `wa_links(user_id, wa_number, linked_at, last_used_at)` | one number ↔ one account | the person can **read their own row** only |
| `wa_link_codes(user_id, code, expires_at)` | 6-digit code, 10 minutes, single use | none |
| `wa_link_attempts(wa_number, at)` | wrong-code limit (5 per hour per number) | none |
| `wa_pending(wa_number, action, payload, expires_at)` | waiting for YES / a choice, 15 minutes | none |

New functions:

| Function | Who can call | What it does |
|---|---|---|
| `create_wa_link_code()` | signed-in person | new code for themselves (replaces old) |
| `unlink_my_whatsapp()` | signed-in person | removes their own link |
| `wa_claim_link`, `wa_unlink_number`, `wa_whoami`, `wa_my_shops`, `wa_submit_preorder`, `wa_add_record` | **bot only (service role)** | act as the linked person |
| `wa_act_as` (internal) | nobody directly | switches identity to the linked person for one transaction |

No existing table, function, policy or row is changed.

## Security implications

- **Identity:** a phone number alone is never trusted. A number becomes "you" only after you, signed in, create a code and
  send it from that WhatsApp within 10 minutes. Codes are random (crypto UUID), single-use, replaced on each request.
  Brute force: 5 wrong codes per number per hour, then even a right code is refused.
- **Least privilege:** the bot runs `wa_*` functions which switch identity (`auth.uid()`) to the linked person and then
  call the **app's own** functions. Precisely: the `wa_*` functions are SECURITY DEFINER, so table row-security (RLS) is
  not what protects these calls — the protection is the identity checks inside `submit_preorder` / `list_my_shops`
  (which use `auth.uid()` exactly as in the app) and, for `wa_add_record`, its own checks (own folder only, no `..`,
  record id not someone else's) plus the existing `patient_record_validate` trigger. WhatsApp cannot see or do more than
  the person could in the app.
- **Code-sharing scam (added 6 Nov after review):** a person tricked into reading out their code would link the
  trickster's number. Mitigations: a red "never tell this code to anyone" warning beside the code, and for 7 days after
  linking both home screens (`/my-health`, `/pharmacy`) show "WhatsApp was linked: …1234 — Not you? Unlink it now".
- **Confirmation:** orders need `YES`; saving a file needs an explicit choice (1/2/3); pending requests expire in 15 minutes.
- **Takeover risk:** someone with the person's unlocked phone + app session could link — the same risk as the app itself.
  A number moved to a new account loses the old link automatically. Either side can unlink at any time.
- **Data shown on WhatsApp:** replies go only to the verified number and echo only what that person sent (their items) or
  their own shop names. Audit logs record link/unlink without the full number (last 4 digits only).
- **Media:** downloaded from Meta with the business token, checked (JPG/PNG/WEBP/HEIC/PDF, ≤10 MB, Meta URL only), stored
  under `<user_id>/wa-<id>.ext`; `wa_add_record` refuses any other folder or `..` paths. Never sent to AI.
- **Signed-out visitors** can call none of the new functions (security audit rule unchanged and passing).
- **Meta policy:** task bot (not a general AI chatbot) — allowed on WhatsApp Business. Replies within 24h of the person's
  message are free; business-initiated messages need approved templates (not used in Phase 1).

## Test evidence (throwaway databases only)

- 39 new SQL access checks (`supabase/tests/98_whatsapp_operations.sql`); full local suite **360 PASS, 0 FAIL**; security audit passes.
- Repo live dry run (`supabase/tests/live-dry-run.sql`): pending migration + all access tests in one statement that always
  rolls back — **351 passed, 0 failed, database unchanged**. (Fixed two old tool issues on the way: a test file's own
  `begin/rollback` lines, and identity leaking between test files.)
- Rollback rehearsal: apply → rollback → schema fingerprint **identical** to before; audit 8/8 pass; re-apply works.
- Bot: 19 Deno server tests (v5's 16 + 3 v6 flows: LINK→ORDER→YES through the signed webhook, unlinked number, STOP wins);
  every reply stays dry-run. 17 command tests + the v5/v6 bot copies kept identical by tests.
- App: "Use Fingertip on WhatsApp" page (`/whatsapp-link`) — code, one-tap `wa.me/<bot>?text=LINK 123456`, masked number,
  unlink; 526 unit tests, typecheck, both builds; browser check of both states and the five-role walkthrough.

## Rollback plan

1. **Bot:** redeploy `whatsapp/smooth-responder-v5` (unchanged in the repo) — instant, no data change.
   Note (6 Nov): what was live before v6 was **not** v5 but an older ungated "Hello" bot (Edge Function version 8,
   5 test messages, last 17 Oct). Its exact source is kept in `whatsapp/smooth-responder-live-v8/` for the record;
   v5 is still the recommended rollback because it is gated and fails closed.
2. **Database:** run `supabase/backups/20261105-whatsapp-phase1-rollback.sql` (drops the 4 new tables and 9 new functions).
   It does **not** delete what people saved or ordered (ordinary `patient_records` / `patient_preorders` rows and vault
   files stay with their owners); audit rows are kept.
3. **App:** revert the merge commit on `main` (Lovable follows) — the `/whatsapp-link` page and two Reach items disappear.

## Steps after approval (in order)

1. Apply the migration to production (`apply_migration`), rename the file to the version the ledger records, remove it
   from `pending-migrations.txt`, regenerate types, run the read-only security audit on live.
2. Merge the branch to `main` and publish (the `/whatsapp-link` page needs step 1 first).
3. Deploy the Edge Function `smooth-responder` from `whatsapp/smooth-responder-v6` **with live sending still off**
   (`WA_LIVE_SEND` unset/false). Set `APP_PUBLIC_URL=https://rx-fingertip.lovable.app`.
4. Owner-only, later: permanent token, real number, business verification; then `WA_LIVE_SEND=true` with
   `WA_TEST_RECIPIENTS` for a pilot. Each of these is a separate approval.
