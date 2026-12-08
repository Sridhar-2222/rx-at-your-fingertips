# Temple homepage + భక్తుల వేదిక common feed — plan v1 (8 Dec 2026)

Docs only. Source: comment 7532614735 on PR #743 ("OWNER REQUIREMENT", posted without the `[SUPERVISOR→CLAUDE]` label;
recorded as the latest requirement, awaiting label confirmation before any code). No code, database or deploy here.

## Requirement (as written)
1. One shared homepage per temple, **Pujari Vedika first**. Pujari + explicitly delegated managers control decoration:
   logo, cover, photos, themes, festival banners, official announcements, pinned updates, timings.
2. Independent **భక్తుల వేదిక common feed** per temple, visible to that temple's participants. Signed-in devotees post
   text, photos, permitted videos, voice updates, seva activities, questions, discussions; comments and participation.
3. Ordinary posts need **no prior Pujari approval**. Reporting, moderation with reasons and an audit trail.
4. Clear distinction: official temple announcements vs community posts. Devotees cannot edit the official homepage.
5. Temple-scoped authorisation enforced server-side.
6. Public visibility of a community post only by an explicit choice, with privacy safeguards.
7. Reuse the existing circle engine; keep in the versioned feature library.

## ⚠️ Conflict with the current rule
Today a devotee's post in a **temple group** waits for the Pujari (`temple_group_do` op `post`: `status = 'pending'`
when `kind = 'temple'` and the poster is not admin; owner's choice on 8 Dec, HANDOVER log). Requirement 3 reverses this.
Recorded as **superseded by the 8 Dec requirement, pending confirmation**. Nothing changes in code until confirmed.

## What exists (gap analysis)
| Need | Exists | Gap |
|---|---|---|
| Homepage decoration by Pujari | `temple_space_home` (boxes, tone, greeting) + `HomeDecorTool`; `temple_space_delegates` activity `decorate`/`sponsors` | no logo, cover image, festival banner or pinned item fields; delegation has no `announce`/`timings` activities |
| Official announcements / timings / programmes | `temple_space_posts` (notices, specials), daily timings, `temple_space_repeats` | no "pinned" flag; official items are not visually separated from community posts in one feed |
| Feed engine | `temple_groups` kind `temple` + `temple_group_posts` (text + photo, status shown/pending/hidden), `temple_group_reports` (3 reports hide), admin hide/show | posts pending for non-admins; **no comments, no video, no voice, no post type (seva/question/discussion), no reason or audit trail on hide, no visibility choice** |
| Members of a temple | `temple_space_circle` (Pujari's devotee circle) | the feed's audience = circle members (reuse, no new membership) |
| Server-side scope | all writes through `temple_group_do` / `temple_space_do` (device key checked), tables have no client grants | keep |
| Media rules | photos as data URL kept 3 days (groups); `temple_space_media` with rights | video/voice limits to define (size, length, storage) |

## Bounded slices (each its own branch; DB slices = additive migrations, dry run, owner OK before applying)
| Slice | What | DB? | Size |
|---|---|---|---|
| F0 | Screen order: Pujari Vedika first on the temple home; label every item "అధికారిక" (official) or "భక్తులు" (community) | no | S |
| F1 | Feed without approval: devotee posts in the temple group shown at once; Pujari/managers can hide **with a reason** (fixed list + note), stored in a new `temple_group_actions` audit table; author sees the reason | additive migration (change one `case` in `temple_group_do`, new table) | M |
| F2 | Post types + comments: `kind` (update, seva, question, discussion) on posts; `temple_group_comments` (text only, same report/hide rules) | additive migration | M |
| F3 | Voice updates (≤ 60 s) and short video (≤ 8 MB) in a private bucket, 3-day life like Groups; links to YouTube/Instagram allowed (`gr_link_ok`) | additive migration + bucket | M |
| F4 | Visibility choice per post: "this temple's devotees" (default) or "public on the temple page" with a warning (no phone, no children's faces, no family photos without consent) | additive column | S |
| F5 | Homepage fields: logo, cover, festival banner, pinned official items; delegation activities `announce`, `timings`, `banner` | additive migration | M |
| F6 | Navigation: temple home = Pujari Vedika · official updates (pinned first) · భక్తుల వేదిక feed · programmes · darshan | no | S |
Order: F0 → F1 → F2 → F6 → F4 → F5 → F3 (media last: storage cost and moderation load).

## Acceptance tests (phone viewport, stand-in data; then one real phone)
1. A devotee who is not a member sees the official homepage but not the members-only feed; a member sees both.
2. A member posts → shown at once, labelled community; the Pujari hides it with a reason → the author sees the reason, others no longer see it; the audit row records who/when/why.
3. Three reports hide a post automatically; Pujari can show it again (audit row).
4. A devotee cannot change the homepage (server refuses `decorate` without role or delegation).
5. A delegate with `decorate` until a date loses the right after that date.
6. A post marked public appears on the public temple page; a members-only post never does (also checked logged-out).
7. Temple A's members cannot read temple B's feed (server-side).
8. No regression: devotee groups, yatra groups, Pujari group behave as before (existing SQL tests 99zzk + bun tests).
