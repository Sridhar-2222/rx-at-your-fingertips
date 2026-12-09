# Knowledge (జ్ఞానం) — source, rights and wiring audit (9 Dec 2026)
Requested by supervisor 7542028486. Read-only: source, migrations and docs; **no production query**, so whether the database objects are live is **unverified**. No content added; no citation invented.

## Correction to my own T2.2 report
I wrote "no search within Knowledge". **Wrong.** `space-screen.tsx` mounts `<LibrarySearch />` above `<KnowledgeView />` on the జ్ఞానం view. It is a search box (typed or spoken) calling the RPC `sanatana_lib_search`; hits show work, reference, original text, meaning, source (publisher, year, licence, link) and the verifier's name. If the RPC does not exist the page says "గ్రంథాలయ శోధన ఇంకా ప్రారంభం కాలేదు"; if nothing is released it says no scholar-checked passage was found yet. Baseline T2.2.9 is corrected (search exists; data availability unverified).

## What exists
| Piece | Where | State |
|---|---|---|
| Search UI | `LibrarySearch` in `space-app-tools.tsx` | in code; tested only indirectly |
| Search RPC | `public.sanatana_lib_search` in `supabase/migrations/20261205120000_sanatani_roles_library.sql` — returns **only** `status = 'released'` passages with source and licence | migration file exists; **applied live? unknown** (generated `src/integrations/supabase/types.ts` mentions the function, indirect hint only) |
| Tables | `20261204130000_sanatana_library.sql` (categories 32, works, sources with compulsory licence, passages, links, jobs, ai_calls); doc `docs/sanatana/knowledge-library.md` says "NOT applied" at writing (4 Dec) | status now unverified |
| Status rule | five statuses collected → cross_referenced → awaiting_scholar → scholar_verified → released; table refuses scholar_verified/released without `verified_by` and `verified_at` | designed and locally tested in a rolled-back Postgres 16 dry run (per doc) |
| Gita seed | `scripts/sanatana-gita-seed.ts` prints SQL from `supabase/library/gita/verses.json` (701 [ref, Sanskrit original] pairs taken 4 Dec 2026 from the `text` field of github.com/gita/gita `data/verse.json`, Unlicense) | generator only; **not wired to the UI**; every row starts `collected` |

## Rights and provenance
- Only the ancient Sanskrit original is used. That dataset's transliteration, word meanings, translations and commentaries are **not** copied because their rights are unclear (script header). So there is **no** rights-cleared meaning or application text in the repo today.
- Public answers read `released` only; `released` needs a named scholar. No passage is known to be released.
- Static Knowledge sections and the six reading links come from owner-approved text in `sanatana-content.ts`; link targets are https (tested).

## Smallest useful, source-backed slice (for approval — nothing built)
1. **Owner/coordinator facts first:** confirm whether both library migrations are applied and the search RPC exists (needs coordinator's authorised read; I did not query).
2. **One named scholar** verifies a short pilot from the 701 collected verses (suggest 5–10 verses, the owner chooses which) and the owner or an editor releases them. Search then shows them with source, licence and verifier — no code change needed.
3. Meaning/application text only from a source whose licence is confirmed in writing (record in `sanatana_lib_sources.licence`); until then show original verse + external link, not a paraphrase.
4. Minimal alternative with no scholar: leave Knowledge as is (links + six static sections) and make the empty search message say the library is being prepared (already the behaviour).

## Open questions for the owner/supervisor
Which scholar? Which verses first? Is the library migration live? Are Sanskrit originals from that dataset acceptable to display (Unlicense = yes, but scholars must verify text).
