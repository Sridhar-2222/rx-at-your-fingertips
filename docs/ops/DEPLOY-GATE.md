# Deploy gate — mandatory before EVERY deployment (owner instruction, CLAUDE X, 13 Dec 2026)

Applies to: Lovable publish of any project, WhatsApp bot (smooth-responder loader or `bot_code_store` row), any other
Supabase edge function, production database migrations, Android/APK releases. No exception for "small" changes.

## The four gates (all must pass, in this order)
1. **Source on GitHub main first.** The exact code to be deployed is merged on `main` of the product's repository
   (for the bot: source + `bundle/vNNN.js` + `bundle/vNNN.b64`). Deploying from a branch, a draft or a Lovable chat
   edit is not allowed.
2. **Reproducible build + checksum.** Rebuild from that main commit and record the checksum in the PR:
   - Bot: `node scripts/bundle-bot.mjs whatsapp/smooth-responder-v36` then `node scripts/pack-bot.mjs … vNNN`;
     the `CODE_SHA256` must equal the loader's pin; the `.b64` md5 must equal the database row.
   - Web app: Lovable latest commit (`list_edits`) must equal the main SHA.
   - Migration: file in `supabase/migrations`, rolled-back dry run first, test in `supabase/tests`.
3. **Independent review.** A different session or person (ChatGPT supervisor, reviewer session) reads the diff and
   writes "reviewed: <SHA>" on the PR. The author never reviews their own deploy.
4. **Tests.** `bun test src/lib`, `npx tsc --noEmit`, bot `deno test` (scripts/bot-test.sh) and the database tests
   pass on that SHA (known unrelated failures listed by name in the PR).

Then the owner's explicit approval for that deploy (standing consent does NOT cover deploys, production migrations,
spending or new projects — see START-HERE and HANDOVER).

## After the deploy (same day)
- Record in the PR / `docs/RELEASE-REGISTER.md`: what was deployed, main SHA, checksum, function version, time.
- Verify live: for the bot, read the loader (`CODE_ID`, `CODE_SHA256`) and re-check the row checksum; for the web app,
  check that a string from the newest change is in the live assets.

## Why (13 Dec 2026 findings)
- The live bot ran v129 for a day while GitHub main held only v119; the v129 source existed only on branch
  `claude/bot-live-source` with no PR.
- `fingertip-vault.lovable.app` is a remix that stopped following GitHub on 29 Nov.
- The business-opportunities migration was applied live as `20261212130238` while its file on the branch is named `20261212220000`: ledger version and file name must match.
