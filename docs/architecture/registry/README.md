# Participant architecture registry

The complete picture asked for by the owner on 7 Dec 2026: every role from the first Meta WhatsApp message to the
final outcome, compared with what the code and database hold today.

- `registry.py` — the ONE source. Edit it, then run `python3 docs/architecture/registry/registry.py`.
- `roles.csv` — participant-role registry (who, problem, why they come and return, opportunity for others,
  entry, home, permissions, outcome, status, evidence).
- `screens.csv` — screen registry, common journeys (C1–C10: entry, registration, sign-in, PIN, role switching,
  voice, notifications, privacy, emergency, support) and each role's screens with buttons and destinations.
- `gaps.csv` — missing connections (G…) and unnecessary features (U…).
- `readiness.csv` — department-wise readiness.
- `pilot.csv` — recommended pilot sequence with reasons.
- `tests.csv` — acceptance tests for each participant journey (run on real phones).

Status words: LIVE (in production, not phone-verified unless stated), BUILT (merged but hidden/off/tester-only),
PARTIAL, MISSING, PAUSED, CONFLICT (built against an approved requirement). No department is WORKING yet: that
needs a complete journey passed on a real phone.

Facts checked 7 Dec 2026 against main (48711fb), the live database and the live bot loader. Approved requirements:
`docs/requirements/APPROVED.md`. Live versions: `docs/RELEASE-REGISTER.md`.
