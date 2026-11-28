# External developer access rules

Owner decision, 7 Nov 2026. These rules apply to any developer who is not part of the business,
including a developer on a fixed-price delivery contract. Read them before asking for any access.

## Why
The live system holds real people's data: patient prescriptions and reports, phone numbers, shop
stock, orders and bills. India's Digital Personal Data Protection Act 2023 makes the owner responsible
for anyone they let near that data. So an outside developer works on a **copy**, never on production.

## What the developer gets

| System | Access given | Not given |
|---|---|---|
| GitHub | **Read** access to this private repo. Work in your own fork and open pull requests; the owner merges. | Write or admin access, pushing to `main` |
| Supabase | Your **own staging project** (free tier), built from `supabase/migrations` (they replay cleanly: `scripts/local-db-test.sh`). Synthetic test data only. | The production project, its service-role key, its database password, its secrets |
| Lovable | Nothing. Publishing is done by the owner after merging. | Workspace membership |
| Meta / WhatsApp | Optional: **Tester** or **Developer** role on the app, for a separate test number. | Business Settings admin, System User tokens, the production WhatsApp account |
| Hostinger | Nothing until a deployment is approved; then a separate non-root SSH user. | Root password, control-panel login |
| Real data | None. Ask the owner for an anonymised sample if a bug needs one. | Exports, screenshots or copies of real records |

## Working rules
1. Every change arrives as a pull request with tests passing (`bun run check`, plus `scripts/local-db-test.sh` for database changes).
2. Database changes are new files in `supabase/migrations`. Never edit live data or schema by hand. The owner applies migrations to production.
3. Follow `AGENTS.md`, `supabase/AGENTS.md` and `whatsapp/AGENTS.md`. Never weaken RLS, grants or the security-definer checks.
4. No secrets in code, chat or tickets. Use your own staging keys.
5. No new third-party services (AI, analytics, SMS, payment) without written owner approval.

## When the engagement ends
- Remove the developer from GitHub and from the Meta app roles.
- If the developer ever saw a production secret, rotate it: Supabase service-role key and database password, `WHATSAPP_ACCESS_TOKEN` (generate a new System User token, revoke the old one), `WHATSAPP_APP_SECRET`, `GEMINI_API_KEY`, `LOVABLE_API_KEY`.

## Before any work starts (owner)
- A signed agreement covering confidentiality, data protection (no copying or keeping data), ownership of the code (assigned to the owner on payment) and a fixed scope with acceptance tests.
