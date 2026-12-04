# Sanatana AI knowledge library (Stage 0A) and AI reliability (Stage 0)

Owner approval, 4 Dec 2026: "Approved — Stage 0 and Stage 0A." Objective in the owner's words: a comprehensive Sanatana
digital knowledge library, not merely a temple chatbot. Temple operations development continues in parallel.

Status words as in `docs/ops/issue-560-status.md`. Everything below is **Drafted** unless marked.

## Owner's conditions
- No new expenditure. No interference with existing Bharosa services. No unapproved production deployment.
- Existing Google Drive and Supabase only. Prefer text over scanned files wherever reliable text exists.
- Collection, classification, indexing and internal testing do NOT wait for scholars. Public release does.
- Automated, resumable cloud processing with storage and API limits; nothing depends on the owner's phone.
- Start with the Bhagavad Gita as the technical pilot; the programme is not limited to one scripture.

## The five statuses (column `sanatana_lib_passages.status`)
| # | Value | Meaning | Who moves it here |
|---|---|---|---|
| 1 | `collected` | Text stored with its source and licence | Collection job |
| 2 | `cross_referenced` | Compared with a second source or linked to parallel passages | AI job |
| 3 | `awaiting_scholar` | Ready for a person to check | AI job, after its own checks pass |
| 4 | `scholar_verified` | A named scholar confirmed it | Scholar (name and time are required by the table) |
| 5 | `released` | Approved for the public | Owner or editor |

The table itself refuses statuses 4 and 5 without `verified_by` and `verified_at`. The agent's public answers read
status 5 only. Internal testing may read every status and must show the status beside each passage.

## Tables (migration `20261204130000_sanatana_library.sql`, NOT applied)
`sanatana_lib_categories` (32 seeded), `sanatana_lib_works`, `sanatana_lib_sources` (licence is compulsory),
`sanatana_lib_passages`, `sanatana_lib_links` (cross-references), `sanatana_lib_jobs` (resumable work with a call budget),
`sanatana_ai_calls` (Stage 0 measurements; never prompts or replies). RLS on, service role only, no public function yet.
Tested 4 Dec 2026 on a local Postgres 16 in a rolled-back transaction: all objects create, 32 categories seed, a
"released" row without a scholar is refused, rollback leaves nothing. Production is Postgres 17: the coordinator repeats
the dry run there before applying.

## Categories
Owner's list: Vedas, Upanishads, Puranas, Itihasas, Dharma Shastras, Grihya Sutras, Agamas, కృతువులు, ఆచారాలు, పండుగలు,
ముహూర్తాలు, వాస్తు శాస్త్రం, జీవన విధానం, జనన వివాహ అంత్యక్రియలు, ప్రార్థనలు, మంత్రాలు.
Added (owner: "Add more"): stotras and sahasranamas, darshanas, vedangas, sthala puranas (links to the temples already in
the app), vratas and nomulu, panchanga basics, Telugu devotional literature, shatakas and niti texts, sampradayas,
acharyas and saints, deities, pilgrimage practice, dana and seva, yoga and meditation texts, children's stories, glossary.
Left out on purpose: Ayurveda and any remedy text (standing rule: nothing medicine-related).

## Source rule
A source row cannot be saved without a licence: `public_domain`, `open_licence` or `written_permission`, plus a note
saying why. Ancient originals are public domain; modern translations, commentaries and typeset editions usually are not.
When only a copyrighted Telugu meaning exists, the AI drafts its own meaning from the original (`meaning_by = 'ai_draft'`)
and that draft waits for a scholar like everything else.

## Processing (resumable, limited)
One `sanatana_lib_jobs` row per work and step (`collect`, `classify`, `cross_reference`, `draft_meaning`). A scheduled
Edge Function run takes one job, does a small batch, writes passages (duplicates refused by `content_sha`), saves the
cursor and stops. `calls_allowed` caps AI calls per job; on a 429 or at the cap the job becomes `paused_limit` and the
next run continues from the cursor. Storage guard: the run stops collecting when the database passes 350 MB of the
500 MB free-plan limit (78 MB used on 4 Dec 2026; file storage 21 MB of 1 GB).

## Answer format for the eventual agent
1. The answer in Telugu, plainly. 2. The original passage with work, chapter and verse. 3. Regional or tradition
variations where the library holds them. 4. A closing line that this is general knowledge from the named texts and that
a pujari or scholar should be asked for personal observance. For `muhurta` and `vastu` (`personal = true`) the agent
explains what the texts say and never fixes a date, reads a chart or prescribes a remedy for a person.

## Stage 0: AI reliability — finding so far
Gemini usage page, 28 days to 4 Dec 2026: 236 requests, many 400 BadRequest, some 429 and 500. Function logs older than
a day are gone, and the bot logs only the HTTP status (`voice_status`, `hj_read_status`, `photo_check_status`), not
Google's error text, so the cause of the 400s cannot be read back. One suspect, unconfirmed: `photoCheck` sends
`thinkingConfig: { thinkingLevel: "minimal" }` to every model in its fallback list.
Request to the coordinator (bot lane): where those three statuses are logged, also log the first 300 characters of the
response body, and write a `sanatana_ai_calls` row per call once the migration is live.

## Next
1. Coordinator: dry run on production, then apply the migration.
2. Bhagavad Gita pilot: 700 verses, Sanskrit original from a public-domain source, status 1.
3. Collection Edge Function with the job loop above; internal test page that shows status beside each passage.
