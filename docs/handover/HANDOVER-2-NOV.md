# Rx Fingertip — handover to next Claude session (2 Nov 2026)

Paste this whole file as the first message in the new Claude account, then say "continue".

## Who / what
- Owner: Sridhar (Karimnagar). Not a coder — explain simply, hand over ready files, ask before anything irreversible.
- App: Rx Fingertip — one app, five roles: Chemist, Distributor, Patient, Hospital, Doctor. Telugu + English.
- Code: GitHub `Sridhar-2222/rx-at-your-fingertips` (private). Read `AGENTS.md`, `supabase/AGENTS.md`, `whatsapp/AGENTS.md`, `roadmap.md` first.
- Database: Supabase project ref `fsftbvchnifshndssowe`.
- Hosting available: owner's Hostinger KVM 1 VPS (account sridharrenukunta91@gmail.com).
- Lovable: project is connected to `main`, but owner has **no Lovable subscription right now** (card declined). Work goes through GitHub + Claude Code/Codex instead.

## Owner rules
- No merge to `main`, no deploy, no live database change without owner's OK.
- Never force-push or rewrite history (Lovable sync).
- Features are settled; priority = easy for a layman, works reliably.
- One completion message; interrupt only for a blocker that needs his decision.
- Claude Code owns five-role UX; Codex owns integration, security, CI, end-to-end tests.

## State on 2 Nov
- Typecheck OK, 320/320 tests pass (`bun test src/lib`), build OK.
- Branch `claude/non-lovable-fixes` (pushed, not merged):
  - Hook-rule fix on /about, /contact, /terms.
  - `supabase/migrations/20261102010000_fk_covering_indexes.sql` — 36 indexes, additive, applied to live DB 2 Nov.
  - Full fix list: `docs/handover/NON-LOVABLE-FIXES.md`.

## Next jobs, in order
1. DONE 2 Nov: index migration applied; am_directory_editor anon access revoked then RESTORED (public directory needs it — never revoke).
2. Owner 2-minute tasks: enable Supabase leaked-password protection; save Google key (GEMMA_API_KEY) where the app runtime reads it (photo reader blocked).
3. Codex items (NON-LOVABLE-FIXES.md #6–10): review 62 SECURITY DEFINER functions + SQL tests for money/stock functions; `(select auth.uid())` in 26 RLS policies; drop duplicate bills index; confirm 17 no-policy tables; one separate `eslint --fix` commit.
4. Plan hosting the app on the Hostinger VPS instead of Lovable hosting (build is TanStack Start/nitro; `vite build` works). Ask before deploying.
5. Roadmap feature work after that: chemist capture split flows; distributor Excel import (needs sample file); GST bill generation (needs GST rules); phone OTP (needs SMS provider).

## Added 2 Nov (later)
- Branch `claude/chemist-patient-vault`: chemist Patient vault page `/shop-vault` + database migration `20261102020000_shop_patient_vault.sql` (NOT applied to live DB yet — needs owner "apply"). Vault tiles on chemist and patient homes. Distributor/doctor vault: waiting for owner to say what they should store.
