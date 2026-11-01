# Project memory

## Product intent & audience

- Vite + React app (vite-react framework) with role-based routing and a Supabase-backed "real data" mode.
- Includes a synthetic demo mode (`/demo`, `/demo/$role`) intended for guest/preview access without credentials.
- Roles include at least `patient`; a general role features page exists at `/roles/$role`.
- Pilot decision: home page Patient card now opens `/demo/patient` directly (credential-free patient browsing). Owner explicitly wants direct demo access during pilot.

## Brand personality & voice

- Not yet inferred in detail.

## Visual design & UX direction

- Home page (`/`) shows role cards linking to `/roles/$role`, except Patient card which now links to `/demo/patient`.
- A separate "Open guest demo" button to `/demo` remains on home page.
- Demo route `/demo/$role` renders fixed synthetic content from `src/lib/demo-content.ts`; does not touch Supabase.
- Auth prompts in demo are optional task tiles ("Sign in to use with real data") linking to `/auth?next=…` — intentional, not gates.
- Telugu/English bilingual text preserved across changes.

## Decisions, constraints & rationale

- Demo routes (`/demo`, `/demo/$role`) must remain public; no auth guard, no Supabase reads/writes.
- Real-data authentication via Supabase must be preserved.
- Home Patient card changed: `/roles/patient` → `/demo/patient` (`src/routes/index.tsx`, role cards loop). Other four role cards still link to `/roles/$role`.
- `/roles/patient` page untouched and still reachable at its existing URL.
- No edits to Supabase, other roles, or auth logic; no auth bypasses added.
- `npm run build` passes; type check clean.
- Tests are written for `bun`; neither `bun` nor `vitest` installed in this environment — unit tests could not run.
- `npm run dev`/preview server blocked in this environment; click-through not browser-verified.
- Do not inspect `.env`/secrets; do not publish/merge; do not change the database.

## Open questions & assumptions

- Should the other role cards also link directly to their demo pages during pilot, or is Patient-only intentional?
- Cannot verify refresh/click-through behavior in-browser due to dev-server/preview being blocked.
- Full brand voice, color, typography, and spacing direction not yet established.