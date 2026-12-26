# Chemist AI — internal service contract (issue #847)

Status: built on branch, not merged, not deployed. No screen calls it yet (issue #847 forbids UI changes).

## Endpoint
`POST /api/chemist-ai` (signed-in; `Authorization: Bearer <Supabase access token>`)

Request: `{ "question": string ≤500, "lang": "en"|"te", "business": uuid|null, "confirm"?: { "action": WriteAction } }`

Response (`ChemistAiResponse`, src/lib/chemist-ai/contract.ts):
`{ ok, version, lang, intent, emergency, message, sections[], proposed_action, flags[] }`.
Each section: `{ source, status, verified, label{en,te}, items[], text, citations[], note{en,te}, provenance{adapter, scope, as_of, business_id?} }`.

## One question → one source (never merged)
| Intent | Source | Adapter | Data |
|---|---|---|---|
| business | `business` | voice_product_stock, voice_expiry_summary, voice_movement_totals, shortage_items, shop_account_entries (+ shop-accounts.ts) | the shop's own records, read AS the caller (RLS) after a membership check |
| patient_service | `patient_service` | patient_register (consented rows), list_shop_preorders | minimum fields; no phone numbers, no health details |
| drug_bank | `drug_bank` | drug_bank_records | exact composition + strength + form + release; MRP with date; "pending" / "?" when unchecked |
| regulation | `regulation` | regulation_records, else official-pages search | jurisdiction, effective date, official source per point |
| general_web | `general_web` | Gemini grounded Google Search (existing free key) | always "not verified", shown only with citations |
| write | — | none | proposal only (`requires_confirmation: true, enabled: false`) |
| emergency | — | none | fixed 108 line |

Status values: ok, missing, not_connected, denied, blocked, needs_confirmation, error.

## Rules enforced in code
- Shop id comes only from the request and is checked against `business_members` before any data call; pending members are denied. Sales totals and accounts: owner/admin only.
- General AI never replaces a missing verified record (Drug Bank or rules "missing" never fall back to the web).
- Public web queries: phone/email/Aadhaar/PAN/long numbers removed; questions about a specific patient/customer or the shop's records are refused.
- Question text goes to the model inside `<question>` tags as data; instruction-like text is flagged; instruction-like web titles are dropped.
- Rules answers keep only citations from official government hosts (guards.ts OFFICIAL_HOSTS); none left → nothing shown.
- Calculations come from existing engines (voice_* RPCs, shop-accounts.ts). No AI arithmetic.
- No writes. `WRITES_ENABLED = false`; a confirmed proposal is audited as `executed: false`.
- Log line: intent + statuses only, never the question or record contents.
- Every response carries `disclaimer` {en, te}: the owner's disclaimer (17 Dec 2026), Telugu exactly as written.

## Switches and data still needed (owner)
- Web search is off until `CHEMIST_AI_WEB_SEARCH=on` is set. It uses the existing free Google key; Google's free tier has a daily limit for grounded searches (check Google AI Studio). Quota → "free search limit used up", never a paid fallback.
- `supabase/pending/20261217060000_chemist_ai_reference_tables.sql` (not applied) creates the Drug Bank and rules tables. Until applied and filled, those sources answer "not connected".
- Drug Bank data lives in Google Drive ("Bharose Medicine Data"); importing it is a separate, owner-approved step.
- An audit table for AI actions and any write path need their own approval.

Tests: `bun test src/lib/chemist-ai` (routing EN/TE, source isolation, missing data, cross-tenant denial, prompt injection, privacy, confirmation, Drug Bank matching, official rules).
