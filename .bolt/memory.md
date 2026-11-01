# Project memory

## Product intent & audience

- Vite + React app (vite-react framework) with role-based routing and a Supabase-backed "real data" mode.
- Includes a synthetic demo mode (`/demo`, `/demo/$role`) intended for guest/preview access without credentials.
- Roles include at least `patient`; a general role features page exists at `/roles/$role`.

## Brand personality & voice

- Not yet inferred in detail.

## Visual design & UX direction

- Home page (`/`) shows role cards linking to `/roles/$role` (e.g., Patient → `/roles/patient`) plus a separate "Open guest demo" button to `/demo`.
- Demo route `/demo/$role` renders fixed synthetic content from `src/lib/demo-content.ts`; does not touch Supabase.
- Auth prompts in demo are optional task tiles ("Sign in to use with real data") linking to `/auth?next=…` — intentional, not gates.

## Decisions, constraints & rationale

- Demo routes (`/demo`, `/demo/$role`) must remain public; no auth guard, no Supabase reads/writes.
- Real-data authentication via Supabase must be preserved.
- No edits were made this turn: public Patient demo already opens without sign-in; home Patient card intentionally points to `/roles/patient`, not `/demo/patient`.
- `npm run build` passes. `bun` not available; dev preview could not start in this environment.
- Do not inspect `.env`/secrets; do not publish/merge; do not change the database.

## Open questions & assumptions

- Should the home Patient card link directly to `/demo/patient` instead of `/roles/patient`? Left as a product decision, not made.
- Cannot verify refresh behavior in-browser due to dev-server/preview being blocked in this environment.
- Full brand voice, color, typography, and spacing direction not yet established.