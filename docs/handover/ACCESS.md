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
- Live: **bot v18 = Supabase version 60** (deployed 27 Nov 2026, 09:36 IST, verify_jwt false). Source: `whatsapp/smooth-responder-v18`.
- Rollback: `whatsapp/smooth-responder-v15` folder = bot v17 = version 59 (8 files, no guard.ts).
- Deploy rule: send **all nine files in one call** — index.ts, bot.ts, handler.ts, ops.ts, seva.ts, shops.ts, autos.ts, later.ts, guard.ts. A partial set breaks the function (version 51, 26 Nov).
- After every deploy: (1) read the live files back (`get_edge_function`) and compare byte for byte with the repo folder (script below); (2) endpoint checks: wrong verify token → 403, unsigned POST → 401, wrong `x-auto-notify` → 403.
- The Claude workspace cannot reach `*.supabase.co` or `api.supabase.com` (proxy 403). Endpoint checks are run from the database with `pg_net` (no side effects):
  ```sql
  select net.http_get(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1'),
         net.http_post(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder', body := '{"entry":[]}'::jsonb),
         net.http_post(url := 'https://fsftbvchnifshndssowe.supabase.co/functions/v1/smooth-responder', body := '{}'::jsonb,
                       headers := '{"x-auto-notify":"wrong-key-wrong-key-wrong-key-wrong-key-00"}'::jsonb);
  -- a few seconds later: select id, status_code, content from net._http_response where id in (<the three ids>);
  ```
- Byte check (save the `get_edge_function` result to a file first):
  ```python
  import json, os
  d = json.load(open("live.json"))
  for f in d["files"]:
      n = os.path.basename(f["name"])
      print(n, open(f"whatsapp/smooth-responder-v18/{n}", encoding="utf-8").read() == f["content"])
  ```
- Bot files contain invisible joiner characters inside Telugu words (U+200C) and one regex with U+200B/U+200D/U+FEFF (autos.ts). Copy files exactly; the byte check catches any slip.

## Database migrations
- `wa_guard` (scam guard): live on 27 Nov 2026 (tables, functions and grants checked; function bodies match the repo file except one stripped comment line). The migration-ledger row for `20261126183000` was not recorded (it was run outside the ledger); add it only with the owner's OK.
- Rule: every live change goes through a repo migration named with the ledger version; `supabase/tests/pending-migrations.txt` lists files not yet live.

## Other places
- GitHub: `Sridhar-2222/rx-at-your-fingertips` (this app), `Sridhar-2222/fingertip-auto-dispatch` (auto driver/passenger app; APK at the `test-app` release). GitHub Actions runners do not start (billing) — run tests locally and paste results in the PR.
- Lovable: publishes the app from `main` (press Publish after merges). Since 27 Nov 2026 the owner has connected the **Lovable connector** in Claude: workspace "sridhar's Lovable" (dc492ee5cab7418b50d5), project **Rx Fingertip** `f3e49536-7326-4203-921e-1eb222f08bb1`, site https://rx-fingertip.lovable.app. After a merge, check `list_edits` shows the merge commit, then `deploy_project` (asynchronous; confirm the page afterwards). Publish only with the owner's OK.
- Google Drive (owner's): connected to Claude; use a folder (e.g. "Bill test") to hand over photos.
