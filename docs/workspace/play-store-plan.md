# Play Store plan, shared by every department

Written by 🟩 Bharose Health, 8 Dec 2026, from the owner's words in that chat. This is a plan for all departments
to read; it changes no other department's work. Each department packages and lists its own app.

## Owner decisions (8 Dec 2026)
- "Of course, ultimately we will pay for Google Play Store" → "Now today we will process for WhatsApp login, Play
  Store app." He asked how Temple and Jobs fit ("What about the other temple circles? Bharose, jobs.").
- One **Organization** account (D-U-N-S number, one fee). Business: the site's registered operator, Sri Vasudeva
  Medical Agencies (`src/lib/business-identity.ts`), unless the owner chooses otherwise (he asked "Mega's or
  Sri Vasudeva's"; one business only). Google requires an
  organization account for health / medical apps, and organization accounts skip the 12-tester, 14-day closed test.
- People are never installed on silently: a person taps once ("Install"). Links reach them only after they write
  to the bot first (QR at the counter, "Sign in with WhatsApp"), so the bot's reply is expected, not a cold message.

## Apps on the account
| App | Package | Department | State |
|---|---|---|---|
| భరోసే మెడిసిన్ · Bharose Medicine | `com.bharose.medicine` | Bharose Health | code ready (`docs/launch/MEDICINE-PLAY.md`) |
| Bharosa AI Jobs | `com.rxfingertip.jobs` (debug APK exists) | Jobs | to package by Jobs |
| AI for Sanatani | `com.rxfingertip.sanatani` (debug APK exists) | Sanatani | to package by Sanatani |

- Circles are features inside each app, not separate apps.
- The store shows that business as the verified owner of every app on the account; app names stay their own.
- A package name can never change after the first upload: each department fixes its own before uploading.
- Jobs and Temple are not health apps; a personal account would also work but means a second fee and a
  12-tester, 14-day test per app.

## Shared pieces
- `public/.well-known/assetlinks.json`: ONE file listing every app's package and SHA-256 numbers (template
  `docs/launch/assetlinks.template.json`). Add your entry next to the others; never replace the file.
- Signing keys stay with the owner (his Google Drive). Never in chat, the repo or a workflow log.
- Each app's Data safety answers must match its privacy page.

## Open points for the coordinator
- The bot number's WhatsApp profile name and logo (it serves Jobs, Temple and Medicine); owner's call.
- Whether Jobs and Temple keep `com.rxfingertip.*` package names or move to their own brand before first upload.
