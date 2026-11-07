# Universal Customer Vault (generic)

A business-neutral customer file vault for **Supabase**. Any business (clinic, shop, accountant, school, salon…)
keeps its customers' papers (invoices, receipts, reports, contracts, IDs, prescriptions, letters) privately, finds
them by the words inside, and shares them with that customer only.

Rx Fingertip uses its own pharmacy version of the same idea (`/customer-vault`, data in `shop_patient_files`); this
folder is the separate, generic one. Both use the same smart-filing core (`src/vault-core.ts`; a test in the app
checks the two copies stay identical).

## What it does

| Part | File | Notes |
|---|---|---|
| Database + access rules | `sql/001_universal_vault.sql` | Tables `uv_orgs`, `uv_members`, `uv_customer_links`, `uv_files`, `uv_audit`; private bucket `customer-files`; all writes through checked, audited functions |
| Smart filing | `src/vault-core.ts`, `src/filing.ts`, `src/rules.ts` | Guesses the kind, finds the paper's date (day-first), suggests a title, searches inside files with a snippet |
| On-phone OCR | `src/ocr.ts` | Tesseract.js in the browser; the photo never leaves the phone |
| Optional AI | `server/ai-summarize.ts` | Claude Haiku 5.5 on the server, text only (never the photo), only for customers who agreed |
| Tests | `tests/vault.sql` (25 access checks), `tests/filing.test.ts` | |

## Rules it enforces

1. A customer joins a business with its **join code and an explicit yes**; they can leave at any time. After
   leaving, the business no longer sees their name and cannot add new files.
2. Files live at `customer-files/<org>/<customer>/<file>`. Only that business's members and that customer can read
   them. Staff upload; only an owner or admin can delete.
3. **AI is a separate yes.** The database refuses to store an AI summary unless the customer turned AI on
   (`uv_join(..., p_ai_consent => true)` or `uv_set_ai_consent`). Leaving turns it off.
4. Every change writes an audit row that users cannot read or change.

## Use it

1. Run `sql/001_universal_vault.sql` in the Supabase SQL editor (new project, or one without `uv_` tables).
2. In the app (signed-in users):
   - Business: `uv_create_org(name)` → `uv_join_code(org)` → share `/join/<code>`.
   - Customer: `uv_preview_code(code)` (works signed out) → `uv_join(code, true, aiYes, name)`.
   - Upload: put the file at `<org>/<customer>/<random>.<ext>` in bucket `customer-files`, then
     `uv_add_file(org, customer, title, kind, path, doc_date, ocr_text, ai_summary)`.
   - Lists: `uv_list_customers(org)` for staff, `uv_my_files()` for customers; open files with a 60-second
     `createSignedUrl`.
3. Smart filing in the browser:

   ```ts
   import { readPhotoText, fileFromText } from "universal-customer-vault";
   const { text } = await readPhotoText(file);   // on the phone
   const filing = fileFromText(text);            // { kind, docDate, title, text } — the person checks it
   ```

4. Optional AI (server only, `ANTHROPIC_API_KEY` in server secrets, customer agreed):
   `summarizeWithAi(filing.text)` → `{ kind, docDate, title, summary }`. Roughly $0.0001 per document.

## Testing

```bash
bun test ./packages/universal-vault/tests/filing.test.ts
```

The SQL tests need a throwaway local Postgres with a Supabase-like stub (`supabase/tests/00_local_stubs.sql` in the
Rx Fingertip repo provides `auth`, `storage` and the `t.*` helpers):

```bash
psql "$DB" -f supabase/tests/00_local_stubs.sql -f packages/universal-vault/sql/001_universal_vault.sql -f packages/universal-vault/tests/vault.sql
```

All 25 checks print `PASS`.
