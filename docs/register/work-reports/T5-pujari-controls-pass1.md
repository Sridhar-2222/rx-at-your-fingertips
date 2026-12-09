# T5 Pujari controls — pass 1 (read-only, 9 Dec 2026; implementation hold in force)
Where: src/components/temple/space/space-pujari.tsx (997 lines), grouping in src/lib/pujari-circle.ts (PUJARI_GROUPS), server functions temple_space_* migrations. Code reading only; nothing run.
## Gate order in PujariView (UI)
1. Not signed in → greeting + "WhatsApp లో సైన్ ఇన్" (steps list). 2. Signed in but not a Pujari of the selected temple → text + "🛕 నా గుడిని చేర్చండి / పూజారిగా చేరండి" (/temple?p=1) + DelegateDesk (a delegate with a date-limited task). 3. Pujari → groups of tool rows; one tool at a time with "← పూజారి నియంత్రణ".
Tools (15): details, daily, live, programme (yoga/meditation/bhajan), media, story, notice, special, help, circle, updates (approve devotee information), sponsors, decor, repeats, delegates.
## Authorization (server, not only UI)
The `admin` flag shown in the UI is a display choice. Actions go through temple_space_do and sibling functions that re-check in the database: `temple_space_admin(v, temple)` → exception `not_pujari` / `not_admin` (e.g. 20261202170000 line 155, 20261203124234 line 69, 20261204090000 line 56, 20261207140000 lines 18/59) and `temple_space_can(v, temple, 'decorate')` for delegates (20261207160000 line 116). Pure reading only; effectiveness against a crafted client not tested here (SQL tests for these not reviewed in this pass). Delegation by date/task: UI exists (DelegatesTool, DelegateDesk); expiry enforcement in SQL not read.
## Findings (no changes made)
1. Destructive buttons without a confirm step: delete programme (:197), delete post (:678 post_del), delete daily seva (:894 seva_del), delete story (:987-991 story_del), a further delete at :532. A mis-tap by an elder removes content at once. Proposal (post-hold): confirm or a short undo.
2. A signed-in non-Pujari sees the "add my temple / become Pujari" route in the same place as a Pujari's tools — OK; the verification of who may become Pujari is not in this file (baseline T5.11: first approval owner-pending, ownership transfer/revoke unread).
3. Duplicate-temple handling and "official" labelling (T5.12) not read in this pass.
4. Event lifecycle (postpone / cancel / complete / highlights / archive, T5.5) still NOT BUILT: Special = posts, repeats tool exists (weekly/monthly) but no cancel-notice to joiners.
5. Moderation of devotee media: approve/hide via updates and media tools exist; no edit of own-media for devotees (T4.8).
## What remains for pass 2 (read-only)
SQL tests for temple_space_admin paths (which tests exist), the owner-approval and revoke flow (T5.11), duplicate-temple blocker (T5.12/T4.1.6), delegate expiry enforcement, confirm-step list.
## Conclusions
1 EXISTS: 15 tools behind a three-step gate; database re-checks authorization. 2 MISSING: event lifecycle; ownership transfer/revoke (unread). 3 DEFECTS: five deletes without confirmation. 4 LIVE: not verified. 5 OWNER: Pujari verification policy; delete-confirm decision after the hold. 6 TESTS: not reviewed. 7 FINAL: PARTIAL, pass 1 only.

## Reviewer verification (9 Dec 2026)
Source: no confirm() or dialog anywhere in space-pujari.tsx; the post-delete control (:678) is an icon with no text. Browser (4ca17dc7, stand-in Pujari role): the daily-seva delete was CONFIRMED — one tap on "తొలగించు" sends temple_web_pj_do:seva_del immediately, no dialog, no in-page confirm. The other four deletes (programme, post, story, :532) are source-confirmed only. A signed-in person without Pujari role sees the "not registered as Pujari" screen with no tools (browser-confirmed).
