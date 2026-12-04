# Access map — where everything lives and how a helper gets in

Read this before any database change or deploy. No secrets here: keys stay in Supabase / Lovable / GitHub secret stores.
Keep it current: whoever changes an account, project or deploy step updates this file in the same pull request.

## Supabase

| Supabase organisation | Project | What it is |
| --- | --- | --- |
| **sridharrenukunta91@gmail.com's Org** (`togyancjchczxkqmjcxa`) | **`fsftbvchnifshndssowe`** ("sridharrenukunta91@gmail.com's Project", ap-southeast-1) | **Rx Fingertip live project.** App, Vault, WhatsApp bot (`smooth-responder`), `read-bill`, and the Fingertip Auto app tables (same database). |
| sridharrenukunta91@gmail.com's Org | `xeedfxkxecegmkxuqpti` (`rx-fingertip-care`, ap-south-1) | Care app (ChatGPT/Codex lane). |
| sri vasudevava services (`cnbvuvptvnvmsvnkxnfh`) | `zpbpacxsmztxtgnvigto` (`ai-in-the-racks`, paused) | Old Sai Stock. Owner, 27 Nov 2026: data is in Google Drive, no value now; leave it paused. |
| Fingertip.com (`bnfwlrwodxpyrcmcqopt`) | none | Empty organisation. |

Repo pointer: `supabase/config.toml` → `project_id = "fsftbvchnifshndssowe"`.

### Connecting Claude's Supabase connector (the step that kept failing on 26–27 Nov)
1. claude.ai → connectors → Supabase → disconnect, then connect.
2. On Supabase's "Authorize Claude" page, open **ORGANIZATION** and pick **sridharrenukunta91@gmail.com's Org** (the third entry, not Fingertip.com, not sri vasudevava services). Only the picked organisation is visible to Claude.
3. Let the page return to claude.ai (on a phone it sometimes stops; a laptop browser finishes it).
4. Check: `list_projects` must show `fsftbvchnifshndssowe`. If it is empty or shows `ai-in-the-racks`, the wrong organisation was picked.
5. A chat that started before the connection may not see the new tools; start a new chat if `RefreshMcpTools` does not list Supabase.

## WhatsApp bot (Edge Function `smooth-responder`)
- Live: **bot v34 = Supabase version 89** (deployed 29 Nov 2026 ~23:35 IST, verify_jwt false). Since v28 the function is a small LOADER (`whatsapp/smooth-responder-vNN/loader/index.js`) that reads the gzip+base64 bundle from `public.bot_code_store` (row `vNN_b64`) and runs it only if its SHA-256 matches the pinned hash. Deploy = (1) build the bundle, pack it (drop the comment line and the `import{createClient as X}` line, sha256, gzip, base64), (2) upload the row in ~9,000-character length-gated appends, checking md5 after each, (3) deploy the loader with the new CODE_ID / CODE_SHA256 / CLIENT_NAME, (4) live checks 403/401/403. Rollback = redeploy the loader with an older row (lines in the loader). Details per version in whatsapp/AGENTS.md. (The older single-bundle steps below are kept for history.)
- Rollback: the v21 bundle `whatsapp/smooth-responder-v21/bundle/index.js` = version 63 (before that: v20 bundle = version 62, v18 folder = version 61).
- Deploy = one bundled file (since 27 Nov 2026). The bot's source files (~230 KB) are too big to send in one deploy call from a Claude session, and a partial set breaks the function (version 51, 26 Nov). Build the bundle and deploy only it:
  1. `node scripts/bundle-bot.mjs whatsapp/smooth-responder-vNN` (esbuild; same code, minified, invisible characters written as `\uXXXX`) → `whatsapp/smooth-responder-vNN/bundle/index.js` (~95 000 characters).
  2. Run the Deno tests on the source folder (copy to /tmp, replace `jsr:@std/assert@1` with a small local assert file) and a smoke test of the bundle (stub `Deno.serve`, expect 403 / 200 / 401 / 403).
  3. `deploy_edge_function` name `smooth-responder`, entrypoint `index.js`, verify_jwt **false**, files = only `index.js` with the bundle text.
  4. Commit the `bundle/index.js` that went live, so the repo always holds the exact live code.
- After every deploy: (1) `get_edge_function` (the tool saves the large result to a file) and `python3 scripts/check-bot-live.py <that file> whatsapp/smooth-responder-vNN/bundle/index.js` → MATCH (the deploy tool turns the `\uXXXX` escapes back into the characters; the script compares with them decoded); (2) endpoint checks: wrong verify token → 403, unsigned POST → 401, wrong `x-auto-notify` → 403.
- The Claude workspace cannot reach `*.supabase.co` or `api.supabase.com` (proxy 403). Endpoint checks are run from the database with `pg_net` (no side effects):
  ```sql
  select net.http_get(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1'),
         net.http_post(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder', body := '{"entry":[]}'::jsonb),
         net.http_post(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder', body := '{}'::jsonb,
                       headers := '{"x-auto-notify":"wrong-key-wrong-key-wrong-key-wrong-key-00"}'::jsonb);
  -- a few seconds later: select id, status_code, content from net._http_response where id in (<the three ids>);
  ```
- Source files contain invisible joiner characters inside Telugu words (U+200C) and one regex with U+200B/U+200D/U+FEFF (autos.ts); the bundle writes them as escapes so nothing invisible has to be copied by hand.

## Database migrations
- `wa_guard` (scam guard): live on 27 Nov 2026 (tables, functions and grants checked; function bodies match the repo file except one stripped comment line). The migration-ledger row for `20261126183000` was not recorded (it was run outside the ledger); add it only with the owner's OK.
- Rule: every live change goes through a repo migration named with the ledger version; `supabase/tests/pending-migrations.txt` lists files not yet live.

## Other places
- GitHub: `Sridhar-2222/rx-at-your-fingertips` (this app), `Sridhar-2222/fingertip-auto-dispatch` (auto driver/passenger app; APK at the `test-app` release). GitHub Actions runners do not start (billing) — run tests locally and paste results in the PR.
- Lovable: publishes the app from `main` (press Publish after merges). Since 27 Nov 2026 the owner has connected the **Lovable connector** in Claude: workspace "sridhar's Lovable" (dc492ee5cab7418b50d5), project **Rx Fingertip** `f3e49536-7326-4203-921e-1eb222f08bb1`, site https://rx-fingertip.lovable.app. After a merge, check `list_edits` shows the merge commit, then `deploy_project` (asynchronous; confirm the page afterwards). Publish only with the owner's OK.
- Google Drive (owner's): connected to Claude; use a folder (e.g. "Bill test") to hand over photos.
