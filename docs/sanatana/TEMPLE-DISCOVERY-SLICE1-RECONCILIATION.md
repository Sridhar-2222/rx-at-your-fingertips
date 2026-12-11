# Temple discovery slice 1: reconciliation (12 Dec 2026)
Job: supervisor #TEMPLE-DISCOVERY-20261212 (comments 7633178757, 7633245001). Source only; no import, no production write, no deploy, no merge.

## Sources reconciled
- PR #779 head 69531879: pilot JSON, 17 temples, 13 groups, all `public:false`, `review_status` pending, no photo, no coordinates.
- PR #748 (branch `claude/temple-content-b1`): canonical records `jl-*` (12), `pancharama-1..5`, `shakti18-1..18`, all `verification: unverified`, `visibility: hidden`.

## ID map (#779 id -> canonical #748 id)
somnath→jl-somnath, srisailam→jl-mallikarjuna, mahakaleshwar→jl-mahakaleshwar, omkareshwar→jl-omkareshwar, baidyanath-deoghar→jl-vaidyanath, bhimashankar→jl-bhimashankar, ramanathaswamy→jl-rameshwaram, nageshwar-dwarka→jl-nageshwar, kashi-vishwanath→jl-kashi, trimbakeshwar→jl-trimbakeshwar, kedarnath→jl-kedarnath, grishneshwar→jl-grishneshwar, amararama→pancharama-1, draksharama→pancharama-2, somarama→pancharama-3, ksheerarama→pancharama-4, kumararama→pancharama-5.

## Differences found (not silently resolved)
- Amararama district: #779 says Palnadu; #748 says Guntur district (the town was in Guntur before the 2022 district change). Needs an authoritative source before publishing either.
- Vaidyanath and Nageshwar have alternative sites in other traditional lists; the screen shows the list as "widely used", not universal.
- #748 records carry Telugu/English summaries; this slice shows names, state, district, locality only. Summaries stay in #748 until reviewed.
- #779 names the devotee section "మా గుడి – మా సర్కిల్"; the owner's correction is "మా గుడి – మా దైవం – మా అనుభవాలు" (`MA_GUDI_NAME`), kept exact. No UI for that section in this slice.

## What this slice adds
`src/lib/temple-discovery-data.ts` (staged copy + canonical ids), `src/lib/temple-discovery.ts` (search, validation, map/route/photo URLs), tests, `/temple/discover` screen. Counts: 17 temples, 13 groups, 0 verified, 17 staged. No licensed photo exists, so a tap shows a plain placeholder and a Wikimedia Commons search link. Map and route open by place name; no distance or time is claimed.

## Not built yet
Shakti Peethas (next slice), voice input, nearby temples, itineraries and route providers, saving/sharing, photo licensing pipeline, 100/1000 group expansion, import into the database.

## Slice 2: Ashtadasa Shakti Peethas (owner "Continue with Shakti Peethas slice", 11 Dec 2026)

- Source: PR #748 `docs/sanatana/staged/records.json`, `shakti18-1` … `shakti18-18`. Every record is `unverified` and `hidden` there; here `public: false`.
- 18 records added. 13 are `pending_field_review`. 5 are `pending_list_variant`, because the record itself says the place depends on which list is used: shakti18-1 (Trincomalee), -3 (Pradyumna Nagaram), -4 (Mysuru / Krauncha), -11 (Jajpur), -18 (Kashmir). The screen shows a "depends on the list" note for these. Districts for -3 and -18 are left empty, not guessed.
- The list is the Ashtadasa list attributed to Adi Shankara. The 51/52/108 lists differ; none is presented as universal.
- Groups added, each with member ids, not permutations: `shakti18` (traditional, 18), `shakti18-andhra` (3), `shakti18-telugu-states` (4), `shakti18-maharashtra` (2), `shakti18-up` (2), `shiva-shakti-same-place` (curated, 8).
- One place, many views: Bhramaramba ↔ Srisailam Mallikarjuna, Mahakali ↔ Mahakaleshwar (Ujjain), Vishalakshi ↔ Kashi Vishwanath, Manikyamba ↔ Draksharama (`samePlace`; links both ways on the detail screen).
- Search: shakti / peetha / శక్తి / పీఠం words reach only this list; Telugu names for the 9 new states added. Shakti records never match "jyotirlinga".
- Totals now: 35 staged temples, 19 groups, 0 verified, 0 public, 0 licensed photos, 0 coordinates, 0 measured routes.
- Not done: field review, licensed photos, coordinates, routes, district checks, any database or bot change.

## Corrections after supervisor review 7634853342

- Preview gate, default OFF: `VITE_TEMPLE_DISCOVERY_PREVIEW` (vite.config.ts) is "off" unless a build sets it to "on". When off, /temple/discover shows only "under review" and a Home link; the list module is not imported and staged names are absent from the build output (`scripts/discovery-gate-check.sh`: default build 0 files, preview build 2). Page has robots noindex.
- Back on the list goes to the parent /temple/space (no history.back), also on direct entry; Home goes to the same place.
- Map and route are not offered for the 5 list-variant records.
- Licensed-photo branch removed: the screen always shows the "no licensed photo yet" note until a photo with licence and attribution exists.
- Validator checks each canonical id against the exact 35-id #748 fixture and group-id uniqueness.
- Counts: 35 records, 31 physical destinations (4 same-place pairs).
- The unconditional "Back / Home always work" text was removed.
- Still open: Amararama district (Palnadu) and the variant places rest on PR links only, not on authoritative record-level evidence.
