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
