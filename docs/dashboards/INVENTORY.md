# Dashboard screens for the WhatsApp interim launch — step 1: inventory

Directive: supervisor comment 7563641328 on PR #743. Branch `claude/dashboard-screens` (from `origin/main`). Machine-readable list: `manifest.json` (36 entries).

## What this is
A source inventory of screens that exist as routes on main. Every `route_file_exists` is true. **None was walked live**, so "functioning" is not yet established. Bot-only mode (`src/lib/bot-only.ts`) and sign-in gates decide what a visitor really sees; step 2 checks each against `KEPT_SECTIONS` and the `_authenticated` gate.

## Groups
- Entry: `/screens` (Who are you?), `/vault` (File Bank, who are you), `/dashboards` (previews only).
- Roles (`role-shell.ts`): seeker, employer, kids, circles, temple space, family, life; driver and passenger are PAUSED (`PAUSED_ROLES`).
- Role-vault pairs (`role-vault.ts`): chemist, hospital, doctor, patient, driver, passenger, business owner, customer, each with its own buttons.
- Chemist AI: `/rx-desk` and its quadrants. Temple sub-screens: consult, yatra, jyotisha. Work: `/work/me`, `/work/hire`. Other: Learn & Teach, Job Zone, My space, Transport.

## Rules taken from the directive (and where they meet existing rules)
- Telugu first, vector icons only, no yellow, no human photos. `/screens` today draws people (`components/role/art`), so the new assets must not reuse that art.
- **Dark colours.** The owner's 29 Nov rule says "do not bring back dark headers or dark bars" for the app; the 9 Dec directive asks for dark screens. I follow the newer directive for these WhatsApp image assets only, and leave the web pages' palette unchanged unless told otherwise.
- WhatsApp: image pixels cannot be clicked. An image-header reply message carries at most 3 buttons; a CTA URL message carries one link. The interactive tiles live on the web page, which the CTA opens.
- No private data in images: assets carry headings and tile names only, no counts, names or records.
- Not invented: a tile appears only if its destination exists and works; otherwise it is left out.

## Next steps
1. Walk each route (stand-in data, no production), mark what truly works, record the bot-only and sign-in behaviour.
2. For each working dashboard, build a portrait vector (SVG → PNG) asset and a responsive web tile page with real links.
3. Build the routing manifest (button → destination), run new and registered user tests, and produce a screenshot gallery.
4. Open a PR with the gallery, the mapping, test results and a rollback plan. No deploy.
