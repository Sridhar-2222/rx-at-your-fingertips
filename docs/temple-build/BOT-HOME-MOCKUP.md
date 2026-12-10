# Bharose AI bot home: mockup for owner review (design only; NO bot code changed, nothing deployed)

Requested in supervisor comment 7577791430: "direct Temple AI entry to intended app home, no intermediate Work menu or redundant login; preserve identity/auth/STOP and other roles."

## Native WhatsApp controls (Cloud API limits, from Meta's interactive-message rules as I know them; re-check before building)
- Reply buttons: max 3, title max 20 characters.
- List message: one button label (max 20), up to 10 rows total, row title max 24, description max 72.
- CTA URL button: one button, label max 20, one https link.

## Screen 1: user sends "Hi"
List message, button label "మెనూ తెరవండి". Rows are the existing role rows exactly as live v108 has them (no change to other roles), with the temple row first for people who last used it:
- 🛕 Temple Circles (row title <= 24 chars, so the Telugu name goes in the description)
- (all other existing role rows unchanged)

## Screen 2: user picks the Temple row
ONE message, CTA URL button "తెరవండి": opens the one-time /go link whose destination is `/temple/space` (Temple home, the four boxes). No Work menu in between.
- Returning phone with a saved Temple device key: the link opens Temple home directly (key already stored).
- New phone: the same link signs in once (existing /go + device-key flow). No second login.
- Used/expired link: today it falls back to /work (known defect). Proposed fix (needs owner approval): fall back to `/temple/space` for this role.

## Not changed / preserved
STOP and consent handling, identity checks, other roles, HARD RULE (no medicine content), Temple public entry (/temple, no sign-in).

## Open for owner
1. Is the Temple row first for everyone or only for people who used Temple before?
2. Approve the used-link fallback change to /temple/space for Temple links only?
3. The /go destination list (`wa_go_path_ok`, GO_PATHS) must allow /temple/space; checking this needs a source read before any change.
