# Sanatana AI ↔ Google Drive

Owner request, 4 Dec 2026. Google Drive keeps scripture documents and knowledge archives; Supabase keeps searchable
references and application data. **Deployed 4 Dec 2026 (owner: "Deploy the required Google Drive integration functions")**: migration `sanatana_drive`
applied, function `sanatana-drive` v1 live with `verify_jwt = false`. First live call answered 503 `not_configured`,
log `missing_secret_GOOGLE_DRIVE_CLIENT_SECRET`: the client ID secret is present, the client secret is not saved under
that exact name. Not yet connected to a Google account. The owner page `/sanatana-drive` is not published yet.

## The exact redirect URI for Google Cloud
```
https://fsftbvchnifshndssowe.supabase.co/functions/v1/sanatana-drive/callback
```
Authorized JavaScript origins: none needed (the browser never talks to Google's token service).

## How it works
1. Owner opens `/sanatana-drive` in the app (signed in) and taps Connect.
2. `POST sanatana-drive/start` checks `is_platform_owner()` and returns Google's sign-in address with a signed,
   10-minute `state`.
3. Google sends the owner back to `/callback`. The function checks the state, exchanges the code, checks that the
   granted scope is `drive.file`, encrypts the refresh token and stores it. The page says "connected"; no token is shown.
4. Library jobs call `put`, `list`, `folder` with the service role. The function renews the access token by itself.

## Security choices
- **Permissions:** `drive.file` (write only the app's own archive files) and `drive.readonly` (read; limited by code to
  the owner's library folder). See "Owner's own folder" below.
- **Token storage:** refresh token encrypted with AES-256-GCM; the key is a function secret, not in the database. Table
  `sanatana_drive_account` (one row) has RLS on and no client access. Access tokens live in memory only.
- **Automatic renewal:** access tokens are renewed one minute before expiry. If Google answers `invalid_grant` the row is
  marked `needs_reconnect` and the owner page says so; a Google outage is not treated as a lost grant.
- **Who may do what:** connect, status, disconnect = platform owner. Files = service role. Callback = signed state only.
- **Logs** carry event names and HTTP status numbers, never tokens, codes or file content.
- Uploads: text, markdown, CSV or JSON, up to 5 MB each.

## Secrets (Supabase → Edge Functions → Secrets)
| Name | Value |
|---|---|
| `GOOGLE_DRIVE_CLIENT_ID` | Client ID of the "Sanatana AI Drive" Web OAuth client |
| `GOOGLE_DRIVE_CLIENT_SECRET` | Its client secret |
| (none for the encryption key) | Derived inside the function from the project's service role key (SHA-256 with a fixed label). If that key is rotated, the owner connects again. `SANATANA_DRIVE_TOKEN_KEY`, if ever set, overrides it. The earlier Vault helper answered 404 through PostgREST and is no longer used; migration `20261204171500_sanatana_drive_key_cleanup.sql` removes it and is NOT applied yet (it needs the owner's confirmation in Supabase). |
Existing Gemini credentials are not read or changed by this function.

## Google Cloud settings that matter
- The OAuth consent screen must be **In production**. In "Testing", Google expires refresh tokens after 7 days and the
  library would disconnect every week.
- `drive.file` is a non-sensitive scope, so Google's app verification should not be required. Check the Data Access
  page shows only this scope.

## Android later
Everything is server side with a Web client, so an Android wrapper needs no Google SDK and no second OAuth client.
One rule: Google blocks sign-in inside an embedded WebView, so the wrapper must open the Google address in a browser
tab (Custom Tab). The app does a plain navigation, which allows that.

## Tests
`cd supabase/functions/sanatana-drive && deno test core_test.ts` → 14 pass (fake Google, fake storage): exact redirect
URI, drive.file only, encrypted round trip and tamper, forged/expired state, owner-only start, no token in page or logs,
refusal on wrong scope or missing refresh token, automatic renewal, withdrawn grant, service-only files, folder reuse,
revoke on disconnect. Table checks on local Postgres 16: one row only, plain token refused, wider scope refused, no
client read. Not tested: a real Google account, the deployed function, real phones.

## Deploy (after owner approval)
1. Apply `supabase/migrations/20261204160000_sanatana_drive.sql` (dry run first).
2. Set the three secrets. 3. Deploy `sanatana-drive` with `verify_jwt = false` (see `supabase/config.toml`; the
   function checks callers itself). 4. Owner connects at `/sanatana-drive`. 5. `POST status` must show `connected: true`.

## Owner's own folder (4 Dec 2026) — decided
The owner created "Sanatana AI Knowledge Library" by hand (folder id `1bGBS-uXUTcB9xYkkJZWAwo-wDVmFoDch`) and approved
the read-only permission ("Approved: read-only Drive"). The function now asks for `drive.file` + `drive.readonly`:
- `tree` (owner or service): every file under the library folder, sub-folders included, with path, md5 and size.
- `read` (service only): text of one document. Google Docs are exported as text; text, markdown, CSV and JSON are read
  as they are; PDFs and scans are listed but answered 415 until a text-extraction step exists.
- The code checks that a file sits under the library folder before reading it (walks up the parents) and refuses
  anything else in the Drive. Read-only means the owner's folders cannot be changed, moved or deleted.
Deployed as v3 with migration `sanatana_drive_readonly`. 17 deno tests pass.
