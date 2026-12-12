# Temple Knowledge DB v1 (12 Dec 2026)

One database for all Temple information collected so far. Owner session "TEMPLE AI — EXCLUSIVE DEVELOPMENT", 12 Dec 2026.

## What is in it
| | Count | Source |
|---|---|---|
| Places (temples, shrines, confluences, jatara) | 281 | PR #748 staged records (213 after merging 19 duplicates) + expansion batch 1 (68) |
| Lists and circuits (groups) | 44 | 11 PR #748 lists, 16 PR #780 groups (3 identical ones skipped), 17 new |
| Memberships (place in a list) | 332 | one place may be in many lists |
| Topics (festivals, vratas, deekshas, poojas, rivers, philosophy, knowledge) | 166 | PR #748 + 13 new |
| Place–topic links | 26 | new |
| Readings (mantra, shloka, stotra, ashtakam, mangalam, suprabhatam) | 21 texts, 48 verses | readings batch 1, into the existing Sanatana library tables |
| Works listed, text still to collect (sahasranamas, ashtottarams …) | 27 | readings batch 1 catalogue |
| Verified / public / licensed photos / coordinates | 0 / 0 / 0 / 0 | |

Duplicates merged (same physical temple under several lists): Badrinath (Char Dham, Chota Char Dham, Divya Desam), Dwarka, Kedarnath, Rameswaram, Ayodhya, Mathura, Puri, and the ten Shakti Peethas that are in both the 18 and the 51 lists. The database also refuses a second row with the same English name in the same state.

## Files
- `sources/expansion-20261212.json`: new places, lists, topics and links (AI-written from general knowledge; every row unverified).
- `sources/readings-batch1.json`: readings in Devanagari + short Telugu meanings (AI drafts) + catalogue of works still to collect.
- `sources/from-pr780.json`: PR #780 discovery data exported as JSON (districts, groups).
- `temple-knowledge.json`, `build-report.json`, `readings-batch1.te.json` (Telugu letters, in the PR #781 reader's import format): generated.
- Build: `bun scripts/temple-kb-build.ts` → also writes `supabase/migrations/20261212233100_temple_knowledge_seed.sql`.

## Live state (12 Dec 2026)
- Schema and main seed are LIVE (ledger 20261212233000, 20261212233100). The main seed carries names, places, deities, lists, links, short Telugu topic notes and the readings. English summaries, provenance and the 117 general knowledge notes are in `supabase/pending/20261212233200_temple_knowledge_seed_texts.sql` (fill-empty only), not applied yet.

## Rules
- Everything arrives `unverified` + `hidden`. Devotees see a row only after a central editor (temple_space_editors) enters a source (official https page or named book) and publishes it, on the screen "క్షేత్ర సముదాయాలు · మార్గాలు".
- Readings stay `collected` in the library until a named scholar verifies them (owner rule, 4 Dec 2026).
- Maps, road routes and photos are links (Google Maps by name; legs of 4 places; Wikimedia Commons search). No distance, time or photo is claimed by us.
- Nothing existing is deleted or overwritten: the seed only inserts, "on conflict do nothing".
