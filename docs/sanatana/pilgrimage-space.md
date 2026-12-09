# తీర్థయాత్రల సహాయం — open cross-temple pilgrimage space, plan v1 (8 Dec 2026)

Docs only. Source: comment 7532637827 on PR #743 ("OWNER REQUIREMENT", posted without the `[SUPERVISOR→CLAUDE]` label;
recorded as the latest requirement, awaiting label confirmation before code). No code, database or deploy here.

## Requirement (as written)
- Independent, **cross-temple** pilgrimage information and help space, open to everyone; **public reading needs no
  temple membership and no sign-in**.
- Signed-in people post updates, experiences, questions, help offers/requests, and create pilgrimage circles, **without
  prior Pujari approval**.
- Covers sacred places, travel, accommodation, darshan, annadanam, companions, local help, accessibility, verified contacts.
- A Pujari is only an authorised administrator/moderator inside an assigned scope — not a gatekeeper; no control over
  unrelated temples or private data.
- Official verified information vs community reports kept apart; update dates shown; reporting + moderation audit trail;
  privacy safeguards. Reuse the circle engine.

## What exists
| Need | Exists | Gap |
|---|---|---|
| Public pilgrimage page | `/temple/yatra` (no sign-in): multi-stop plan on the phone, WhatsApp share, Maps route, nearby temples, help request | no community posts; help request goes to a queue, not to other pilgrims |
| Official vs visitor updates with dates | `temple_space_reports` + `TempleUpdates` (source, age, wait, expiry, moderation) — **per temple** | not cross-temple; no topic (accommodation, food, access) |
| Pilgrimage circles | yatra groups in `temple_groups` (kind `yatra`; anyone signed in creates; organiser accepts; trip-day location) | already need no Pujari ✔; members-only by design (keep: private trips) |
| Open circles | devotee groups (kind `devotee`, anyone joins) | reading needs membership + sign-in; not tied to a sacred place |
| Sacred places list | `sanatana-kshetras.ts` + `temple_space_kshetras` (editors) | no per-place page with community posts |
| Verified contacts / local helpers | consultants (`/temple/consult`) only | no verified local contact list |

## Design (reuse, no fourth circle system)
- A **place board** per sacred place (kshetra) or temple: one open `temple_groups` row of a new kind `place`
  (additive check change), auto-created for each kshetra/temple. Read: **public** (logged-out read through a new
  read-only function returning only shown posts, names as display names, never phones). Write: any signed-in person,
  shown at once.
- Each post has a **topic** (travel, stay, darshan, annadanam, companions, local help, accessibility, experience,
  question, help offer, help request) and is labelled **community**; official items come from the temple's own
  verified updates (`temple_space_reports` official / Pujari notices) and are labelled **official, verified, date**.
- Moderation: 3 reports hide; moderators = central editors + Pujari/admin **of that temple's board only**; every hide
  needs a reason and writes an audit row (shared `temple_group_actions` table from the feed plan F1).
- Privacy: no phone numbers or exact home addresses in posts (`gr_text_problem` rule reused); companions/help requests
  are answered inside the app first, phone shared only by the person's own choice; photos without other people's faces
  by default warning; location only inside yatra groups on trip days (existing rule).
- Verified contacts: separate list (lodges, annadanam halls, transport desks, helplines) added by central editors with
  a source and a "checked on" date; shown as official; never user-submitted without review.

## Bounded slices (each its own branch; DB = additive migration, dry run, owner OK before applying)
| Slice | What | DB? |
|---|---|---|
| P0 | Navigation: తీర్థయాత్రల సహాయం as its own door, open to all; inside: plan · nearby · place boards · yatra groups · help | no |
| P1 | Place board read (public) + post (signed in, no approval) + report/hide-with-reason, text only, topics | additive (kind `place`, public read function, audit table shared with F1) |
| P2 | Official vs community on each board: pull the temple's verified updates in, with dates | no (read existing) |
| P3 | Help offer/request matching inside a board (reply privately; share phone only by choice) | additive |
| P4 | Verified contacts list (editor-entered, source + checked date) | additive |
| P5 | Photos on place posts (3-day life like Groups) | reuse groups storage rules |

## Acceptance tests
1. Logged out: open `/temple/yatra` and a place board → posts readable, no sign-in prompt to read; no phone numbers shown.
2. Signed in: post a question with topic "stay" → shown at once, labelled community, dated.
3. A Pujari of temple A can hide posts only on A's board (server refuses on B), and must give a reason → audit row.
4. 3 reports hide a post; a central editor can show it again (audit row).
5. Official update from temple A shows as official with its date, separate from community posts.
6. A yatra group is still private (members only), creation still needs no Pujari.
7. No regression on temple feed, devotee groups, Pujari group (SQL test 99zzk + bun tests).
