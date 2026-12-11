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
