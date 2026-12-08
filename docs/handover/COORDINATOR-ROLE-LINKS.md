# For the Coordinator: every role link signs the person in (owner, 7 Dec 2026)

Owner: "Send all role links with sign-in to the Coordinator." Rule: the first tap is in WhatsApp; everything after
happens in the app, with no second sign-in. The app side is LIVE: after the first `/go` entry the person sets a
4-digit PIN; later the WhatsApp number + PIN opens the app anywhere (migration 20261207161554_wa_pin, PR #721).

## Why people get stuck today (bot v103/v104)
`homemenu.ts roleScreen()` sends a PLAIN page link (`LIVE_APP + path`), so the page does not know the person and asks
for sign-in. Only the Jobs/Employers card, Business and MY CHEMIST use `jobLink()` (wa_go_create → `/go/<code>`).

## Change (one place): roleScreen uses the signed-in link
In `handler.ts`, where `roleScreen(rid, lang, appUrl)` is used (around line 548 and 559), build the button URL with
`deps.jobLink(m.from, spec.path)`; fall back to the plain link only if it returns null. `jobLink` already makes the
WhatsApp-only account first. Keep it a `cta` button (chatonly.ts only cuts links in message TEXT).

| Hi-list row | Path the /go link opens | In wa_go_path_ok today |
|---|---|---|
| 💊 Chemist AI | /rx-desk | yes |
| 💼 Jobs | /work/me (already /go) | yes |
| 🏢 Employers | /work/hire (already /go) | yes |
| 🏪 Business | /business-app (already /go) | yes |
| 🎉 Youth / Circles | /screens (and /circles) | NO → migration below |
| Jobs zone fallback | /jobzone | NO → migration below |
| 🛕 Sanatana AI | /temple/space | NO → migration below (its own temple key link may stay; /go adds the account sign-in) |
| 🪔 Pujari | /temple?p=1 | keeps its temple one-time code (temple_web_claim), no change |
| MY CHEMIST | /my-shops (already /go) | yes |

## MOCK
Reply with one `/go` link to `/work/me` and the line "సిద్ధం అవ్వండి → మాక్ ఇంటర్వ్యూ" instead of the chat quiz
(the app screen is live at /work/me?p=A3.1; query strings are not in wa_go_path_ok). The friend link `wa.me?text=MOCK`
then also lands in the app.

## Database (prepared, NOT applied)
`supabase/migrations/20261207170000_wa_go_role_screens.sql` adds /jobzone, /screens, /circles, /temple/space to
wa_go_path_ok (GO_PATHS in src/lib/wa-go.ts updated; wa-go.test.ts passes). Apply it in the same release, after the
owner's OK. Reserve the bot version number in docs/RELEASE-REGISTER.md first.

## Rule 00 unchanged
The bot sends only the link; nothing medicine-related goes into the chat.
