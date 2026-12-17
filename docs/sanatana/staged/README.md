# Staged Temple Circles knowledge records — batch 1 (9 Dec 2026)

**Status (batch 1, updated after review 7559223280): STAGED IN THE REPO ONLY. 0 records uploaded to Supabase/Drive. All records `verification: unverified`, `visibility: hidden`.**
Request: owner via supervisor comment 7559049759. Telugu is the main text, English alongside. Telugu is a drafting-quality text and needs a Telugu reviewer.

| Files | Purpose |
|---|---|
| `records.json` | 189 records (te + en, source, kind, verification, visibility) |
| `validation.json` | validation result (0 errors) and counts |
| `src/*.py`, `src/build.py` | the records as written and the validator (`cd src && python3 build.py`) |
| `preview.html` / `preview.png` | 7 sample records as a reader would see them |

## Counts by category (172)
Pilgrimage 72: Jyotirlingas 12, Char Dham 4, Chota Char Dham 4, Sapta Moksha Puri 7, Pancharamas 5, Pancha Bhuta 5, Ashtavinayak 8, Navagraha 9, Maha Shakti Peethas (the 18 of the stotra) 18. Jeevanam 100: astrology basics 57 (12 rashis, 9 grahas, 27 nakshatras, 9 concepts: bhavas, lagna, dasha, transit, panchangam, tithi, yoga, karana, muhurta), palmistry 14 (4 lines, 6 mounts, 4 hand shapes), Vastu 18 (8 directions, 5 rooms, 5 elements), Hindu/Sanatana knowledge 11.

## Not yet written (honest gaps)
108 Divya Desams, 51/108 Shakti Peeth variant lists, sacred rivers, Telangana/AP district-wise lists, India/world destinations, fingers in palmistry, Sanatana history/philosophy depth (only 11 overview records), festivals (existing library has a list). Next batches.

## Rules applied (validator-enforced where marked)
- Every record has te and en text; Telugu script checked, no Tamil letters (validator).
- Pilgrimage text has no timings, prices, travel or booking (validator regex); site disputes and list variants are stated.
- Astrology, palmistry and Vastu text carries a "traditional belief, not a scientific prediction" label (validator); no medical, financial or fatalistic claims (validator regex on a short list).
- `kind` separates tradition / history / science. Sources are named traditions or stotras only: no URL was invented and no copyrighted text copied; all summaries are original.

## Overlap with the existing library (de-duplication)
`src/lib/sanatana-content.ts` holds only one-line items (TEMPLE_FACTS, KNOWLEDGE). 19 staged ids repeat a name that is already there (Jyotirlingas, Char Dham, Chota Char Dham, some Sapta Puri): they **extend** the one-line item with a summary and should be linked by name, not shown twice. Listed in `validation.json`.

## Decisions / blockers
1. **Upload path**: `sanatana_lib_sources.licence` allows only public_domain / open_licence / written_permission. Original summaries fit none without the owner declaring an open licence for them. Owner decision needed before any load. Also `released` needs a named reviewer (existing policy).
2. **Astrology**: the 8 Dec owner correction (unlabelled comment) removed astrology from active scope; the 9 Dec request asks for astrology basics. Staged as hidden library records only, not a consultation category; confirm the 9 Dec request supersedes.
3. Telugu spelling/diction review, and fact check of every record by a named reviewer, before release.

## Update (supervisor 7559223280)
- Now 189 records: +12 individual bhava explanations, +5 palmistry fingers. Each record also has `references` (named traditional texts) and, where lists differ, `variants`; 19 overlapping records carry `extends` pointing at the existing one-line item.
- Telugu rendering checked with Noto Sans Telugu (preview.png regenerated). Licence options and reviewer requirements: `REVIEW-AND-LICENCE.md` (owner decides; the agent declares neither).
- Separate branch `claude/temple-content-b1` (off main), isolated from the entrance branch.
- Still pending: remaining categories listed above (Divya Desams, 51/108 Shakti Peetha lists, rivers, district-wise and world destinations, deeper history/philosophy/festivals).

## Batch 2 (user: "go ahead", 9 Dec 2026) — written from the agent's own knowledge, NOT from a fetched source
Web search returned only partial pages and the Wikipedia host is blocked by the session's network policy (fetch failed: DNS not allowed), so nothing below was copied or checked against a source.
- **Rivers: 10 records** (Ganga, Yamuna, Godavari, Krishna, Tungabhadra, Narmada, Kaveri, Sindhu, Saraswati with its debated identification, and the Sapta Nadi verse).
- **Shakti Peethas: 51 records** in the conventional "51" form (place, state/country, body part, Shakti, Bhairava). Lists differ (51/52/64/108) and which part fell where varies; several rows are lower-confidence and each carries that warning. Needs reviewer checking row by row.
- **Divya Desams: 27 of 108 only** (famous ones); the other 81 are NOT written. The numbering/order of the traditional 108 is not asserted.
- Total now **277 records** (validator: 0 structural errors; still no factual/linguistic review). Telugu text for Shakti Peethas names the body part in English inside the Telugu sentence — to be translated by the Telugu reviewer.

## Scope decision (owner, 9 Dec 2026, in chat)
District-wise Telangana/AP lists: **not required**. India and world destinations: **leave it** (dropped). Remaining content scope: the other 81 Divya Desams, deeper history/philosophy/festivals, and reviewer/licence steps.

## Batch 3 (supervisor 7560236840; fix/rewrite) — 313 records
- Body parts, Shakti and Bhairava names in the Shakti Peetha records are now natural Telugu (validator rejects Latin words in any Telugu field).
- Divya Desams 27 → **63 of 108**; **45 still not written** and will not be guessed. No numbering of the traditional 108 is asserted.
- Every record has `provenance` (method, sources_fetched [], accessed null, rights, human_review null) and `uncertainty`. Shakti Peetha variants are described as list differences, not one universal list; per-row check against named primary texts is for the reviewer (SOURCES-TO-CHECK.md).
- New validator checks: unique ids, no duplicate destination within a category, Telugu completeness (no Latin words), counts by category.
- Not done (conflict, flagged to the owner): the supervisor comment asks for district-wise Telangana/AP temples and India/world pilgrimage; the owner said in chat on 9 Dec that these are not required / to leave. Not written until the owner confirms.
- Rivers were NOT source-checked (no external access); they are marked uncertainty low-medium. Nothing is live: all records are unverified/hidden; no upload.

## Seed batch 3 — supervisor place list (comment 7561151574 on #743)
`records-seed-places.json` (45 new hidden/unverified place records, category `seed-places`, with `entity_type` city/temple/site and multi-tags) and `seed-places-report.json` (45 names already staged → merge tags into the existing id; list in the report). Builder: `src/seed_hindu_sites.py`. Names come from the supervisor's list; the supervisor reported viewing the Wikipedia article, this session did not. No article text copied; no timings, fees or booking links. A city is only a duplicate of a city record (e.g. Nashik city is new, Bhramari temple stays separate). Not written: circuit membership for Rama, Krishna, Kumbh, six Murugan abodes, Paadal Petra Sthalam; Nepal/disputed geography; the 45 Divya Desams.

## Puri Jagannatha Temple (supervisor comment 7561198547)
`records-puri-jagannatha.json` — one record `temple-puri-jagannatha` (hidden, unverified), the single Puri temple entry; `chardham-3` and the seed duplicate point to it. Facts come from the government tourism page as relayed by the supervisor; visitor timings/fee are marked reported-not-live, accommodation, accessibility and booking are empty (not verified). The owner's short link is recorded as unresolved, not used.

## Decision and batch 4 (festivals and philosophy)
Owner (chat, 9 Dec 2026): **skip district lists** — final; India/world destinations stay out too. `records-festivals-philosophy.json`: 26 hidden/unverified overview records (18 festivals, 8 philosophy ideas), original wording, no dates (lunar, vary by region/year). Builder `src/festivals_philosophy.py`.

## Tag merges (supervisor 7571213532)
`src/apply_tag_merges.py` adds the seed list's tags to 42 existing records (identity check on the name; provenance records each merge). 3 are reported as conflicts and NOT merged because the spellings differ and an owner/reviewer must confirm they are the same entity: Nageshvara↔Nageshwar, Pithapuram↔Puruhutika, Baidyanath, Deoghar↔Vaidyanath (`tag-merges-report.json`). `build.py` regenerates `records.json` from sources, so re-run the seed and merge scripts after any rebuild. Puri reported timings and fee stay marked reported-not-live and hidden until verified.
