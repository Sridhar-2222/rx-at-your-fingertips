# Sanatani AI: master plan vs repository (7 Dec 2026)

**Sources of the master plan:**
- GitHub issue #537: first launch.
- GitHub issue #560: master mandate. Its comments of 3–4 Dec add the temple directory, current information, social, conversational AI and knowledge library.
- GitHub issue #593: AI for Sanatani app and Temple Space.
- Chat additions: consultations (6 Dec), జీవనం / జ్ఞానం content (6 Dec), the name సనాతని AI (6 Dec), and the Pujari-controlled home page (7 Dec).

A "need-centric architecture" document was not found in this repository, its issues or this session's conversation. If it exists elsewhere (ChatGPT, Manus, a Doc), it has to be added here before it can be compared.

**Status words:**
- **LIVE**: in production. No real-phone verification unless stated.
- **BUILT**: merged or on a branch, not live.
- **PARTIAL**: some of it exists.
- **NOT STARTED**
- **BLOCKED**

## A. Identity, sign-in, roles
| Requirement | Status | Evidence |
|---|---|---|
| Sign-in from WhatsApp (SANATANA → one-time link → device key) | LIVE | `src/lib/temple-space.ts` (SPACE_KEYWORD), `temple_web_claim`, tables `temple_web_codes` / `temple_web_devices` (migration 20261130141821) |
| Paste the WhatsApp link inside the app | LIVE | `src/lib/sanatani-app.ts` codeFromPaste, `SignInBox` in `space-app-tools.tsx` |
| Verified archaka at the top; appoint administrators; delegate appointment rights | LIVE (no Pujari approved yet) | `temple_member_roles`, `temple_owner_verified`, `temple_web_roles_do` (20261205120000); `RolesPanel` |
| Committee edits official page and services | PARTIAL | label "committee" exists; services/offerings editor not separate |
| Admin power limited to own temple; private conversations out of reach | LIVE | `temple_space_admin` rule; groups are separate (`gr_*`) |
| Central editors | LIVE (1 editor) | `temple_space_editors` |
| One identity, activity-based role switching (#560 shared operations) | PARTIAL | `src/lib/role-shell.ts` registry; the temple sign-in key is separate from the app's email sign-in |

## B. Home and design (#537, #560 layout comment)
| Requirement | Status | Evidence |
|---|---|---|
| Temple-shaped home, A and I of real buttons, pillars, own palette per screen, no yellow | LIVE | `src/lib/sanatana.ts` (TEMPLE_BLOCKS, PALETTES), `space-screen.tsx` |
| Name సనాతని AI | LIVE (6 Dec) | PR #665 |
| Only Bharose Store keeps Bharose branding (SX 7 Dec) | BUILT (this PR) | "ఇతర భరోసే సేవలు" → "ఇతర సేవలు" |
| Licensed/public-domain heritage imagery with provenance | NOT STARTED | drawn shapes only |
| 100-day demo count from registration; footer copy; payment disabled | PARTIAL | `temple_space_since` (20261203100000). The footer is now the owner's later "demo" wording (`DEMO_COPY`); ₹100 lifetime text removed on owner request; payment off |
| Other services through the central registry, no repeated registration | LIVE | `OTHER_SERVICES` from `role-shell.ts` |

## C. Temples, darshan, programmes
| Requirement | Status | Evidence |
|---|---|---|
| Live darshan (authorised YouTube embeds), recorded fallback labelled | LIVE | `LiveView`, `temple_events`; "రికార్డ్" label |
| Daily programmes; recurring schedules entered once | LIVE (batch 3, published 7 Dec; migration 20261207140000 LIVE 7 Dec 2026) | `DailyTool` (daily timings); `RepeatsTool` + repeating list with next date (`space-updates.tsx`, `src/lib/temple-updates.ts`), table `temple_space_repeats` |
| Special programmes (bhiksha, seva, mala deeksha, annadanam, special pooja) with RSVP | LIVE | `temple_space_posts`, `temple_space_rsvp` |
| Stale information marked (14 days / date passed); reconfirmation | PARTIAL | stale labels live (#562); no "reconfirm" prompt to admins |
| Voice-drafted announcements, confirmed before publishing | BUILT (this PR) | `draftFromSpeech` (sanatana.ts) + 🎤 in `PostsTool` |
| Private home-pooja invitations | LIVE | Temple Doorway family_pooja events + invites (`temple_invites`) |
| Devotee photos/videos with approval and photo rights | LIVE | `temple_space_media` (+rights) |
| Temple stories (history needs a source) | LIVE (0 stories) | `temple_space_story` |
| Verified local contributions, corrections, reports (3 hide) | LIVE (batch 3, published 7 Dec) | "✏️ తప్పు సరిచేయండి" on the temple page sends a marked request into the live help queue (`correctionBody`); Pujari sees it under భక్తుల అభ్యర్థనలు |

## D. Temple directory, pilgrimage, current information (#560 comments 4 Dec)
| Requirement | Status | Evidence |
|---|---|---|
| Nationwide searchable directory (Telugu/English, state/district, deity, location) | PARTIAL | `src/lib/sanatana-kshetras.ts` built-in list + editors' list (`temple_space_kshetras`); search by text |
| Seed from Wikidata (CC0) + OSM (ODbL) with attribution, deduplication | NOT STARTED | no importer; needs a download outside this container and a table |
| Temple page: source-backed timings, official links | PARTIAL | timings/about/festivals typed by the Pujari; no source field |
| Timestamped official vs visitor updates, crowd/wait, expiry, moderation | LIVE (batch 3, published 7 Dec) | correction to the earlier report: the table `temple_space_reports` + add/mod functions were already LIVE (20261204043231) but no screen used them. Now: `TempleUpdates` on the temple page (source, age, wait), "Tell others", and the Pujari approval queue `UpdatesQueueTool` (needs `temple_space_report_queue`, migration 20261207140000, waiting for owner OK) |
| Local guides / purohits (opt-in, verified contacts) | NOT STARTED | (consultants cover advisors, not local guides) |
| Lodging / food / transport / accessibility info | NOT STARTED | |
| Directions and nearby temples | LIVE (batch 2, published 7 Dec) | map + directions on temple page; `NearbyTemples` (space-views.tsx) lists temples with a location within 100 km of the temple or of the phone (asked on tap, never saved); `nearby` in `src/lib/yatra.ts` |
| Multi-stop pilgrimage itinerary, share via WhatsApp | LIVE (batch 2, published 7 Dec) | `YatraPlan` in `PilgrimageView`; `src/lib/yatra.ts` (up to 10 stops, kept on the phone in `rxf-yatra`, WhatsApp text + Google Maps route) |
| Pilgrimage help request | LIVE | `PilgrimageView` → help queue |

## E. Knowledge and AI answers (#560 4 Dec, #593)
| Requirement | Status | Evidence |
|---|---|---|
| Library tables with 5 verification statuses | LIVE | `sanatana_lib_*` (20261204130000) |
| Public search returns only released passages with sources | LIVE (0 released) | `sanatana_lib_search` (20261205120000); `LibrarySearch` |
| Bhagavad Gita pilot loaded | LIVE as "collected" (706 rows), 0 released | Edge Function `sanatana-library` |
| Named scholar review → release | BLOCKED | no verifier named |
| Domains beyond Gita (Vedas, Upanishads, Puranas, Itihasas, Jyotisha, temples, Jeevana Vidhanalu) | NOT STARTED as records | source catalogue only in `docs/sanatana/knowledge-library.md` |
| Six difficulty groups / 600 questions (research seed) | NOT STARTED (draft-only by owner rule) | |
| Rights evidence per source; metadata-only queue for unknown rights | PARTIAL | `sanatana_lib_sources` has licence columns; no queue screen |
| Conversational AI: answers only from supplied facts, citation check, Telugu/Hindi/English | PARTIAL | rules `src/lib/sanatana-ask.ts` (tests). Edge Function `sanatana-ask` is deployed (version 7) but **its source is not in this repository** and no screen calls it |
| Distress guard (person in crisis → people first) | LIVE (batch 2, published 7 Dec) | scope "distress" checked first in `scopeOf` (`src/lib/sanatana-ask.ts`); fixed te/hi/en reply with Tele-MANAS 14416 and 108; also in the consultant AI box and `/api/sanatani-assist` (no model call) |
| Fixed జ్ఞానం / జీవనం content + free reference links | LIVE (6 Dec) | `src/lib/sanatana-content.ts` |
| Google Drive for heavy files | LIVE | Edge Function `sanatana-drive` |

## F. Devotee space, family, Ananda Vedika (#560, #593)
| Requirement | Status | Evidence |
|---|---|---|
| Independent devotee login, uploads, circles, events, seva without priest approval | PARTIAL | uploads go to the Pujari for approval; circles exist as Groups (`gr_*`, /vault/groups) and Youth circles (/circle), linked from Family |
| Bhaktula Vedika independently reachable (SX 7 Dec) | LIVE | `devotees` view (`DevoteesView`) |
| Ananda Vedika: 100-game catalogue, first 10 games, engines, rooms, invites, WhatsApp keywords | LIVE (two-phone test not reported) | `src/components/ananda/*`, bot v79/v80 |
| Guardian-supervised children's circles | PARTIAL | Kids' Corner + Learn & Teach kids rules; no temple-side kids circle |

## G. App, voice, media
| Requirement | Status | Evidence |
|---|---|---|
| Installable PWA (role-devotee manifest) | LIVE | `public/apps/role-devotee.webmanifest` |
| Separate Android test APK (com.rxfingertip.sanatani) | BUILT (debug APK by CI, run 47501279276 on main, 5 Dec) | `android-sanatani/`, `.github/workflows/android-sanatani-apk.yml` |
| iPhone configuration / store | BLOCKED (Apple membership, owner gate) | |
| Telugu-first elder voice commands that run real actions | LIVE | `VOICE_RULES` in `sanatani-app.ts`, `VoiceBar` |
| Consent-based live location (15/60/240 min) | LIVE | `LocationShare` |
| Downloads | LIVE | `saveFile` |
| Live video (own) | BLOCKED by owner rule (no new live video infrastructure) | YouTube Live only |

## H. Social (#560 comments 4 Dec)
| Requirement | Status | Evidence |
|---|---|---|
| WhatsApp entry to the bot with the Sanatana keyword | LIVE | `spaceSignIn` |
| Instagram/Facebook view-only links, configurable, hidden when not set | NOT STARTED | |
| One central Instagram account; temple admins approve content via WhatsApp; publishing disabled until Meta set-up | NOT STARTED / BLOCKED (Meta account + approval) | |

## I. Operations and control room (#560)
| Requirement | Status | Evidence |
|---|---|---|
| Help button, ticket id, privacy-safe error note | LIVE | `ticketId`, `errorNote` (sanatana.ts); `temple_space_help` |
| Central complaint queue for complaints with no temple | LIVE (6 Dec) | `temple_central_help` (20261206120000), `CentralHelpPanel` |
| Complaint status + redaction + one exception dashboard | NOT STARTED | separate pages exist (/bot-activity, finish-verify board) |
| Recovery drill, backups documented, cost alerts | NOT STARTED | |
| Pilot 3 temples / 10 families, founder-minutes measure | NOT STARTED (no temple signed up) | |

## J. Consultations (6 Dec)
| Requirement | Status | Evidence |
|---|---|---|
| 13 categories, Vedas/Sanskrit/Agama refused, consultant desk, bookings, circle posts, AI assistant with limits | LIVE (0 consultants) | migration 20261206130000, `src/lib/consultations.ts`, `/temple/consult` |

## K. Pujari-controlled home page and sponsorship box (SX 7 Dec)
| Requirement | Status | Evidence |
|---|---|---|
| Pujari decorates fixed feature boxes; per-activity delegation with end date | LIVE (batch 4, 7 Dec) | `HomeDecorTool`, `DelegatesTool`, `DelegateDesk`, `TempleHomeTop` (`space-home-box.tsx`), rules `src/lib/temple-home.ts`, migration 20261207160000 (`temple_space_home`, `temple_space_delegates`) |
| Advertisement / sponsorship box, approach-the-Pujari form, approval, expiry, revenue to temple | LIVE (batch 4, 7 Dec) | `SponsorsTool` + sponsor box with approach form; `temple_space_sponsors`; commercial items need top person / committee OK (`temple_commercial_ok`); text-only cards, ≤6 shown, ≤90 days; no money in the app |

## Next batches (proposed; no new expense; any database change shown before applying)
1. **This PR:** branding, voice-drafted announcements, and this status file. No database change.
2. **Done (batch 2):** multi-stop pilgrimage itinerary with WhatsApp share, a nearby-temples list, and a distress guard in the answer rules. No database change.
3. **Built (batch 3), migration 20261207140000 LIVE 7 Dec 2026:** visitor and official updates (crowd/wait, expiry, moderation), suggest-a-correction, and recurring programme schedules.
4. **Done (batch 4), owner "You decide" 7 Dec:** Pujari home boxes, per-activity delegation and the sponsorship box.
5. **Owner set-up needed:** Wikidata/OSM directory import (download and licence check), a named library verifier, social links, and bringing the `sanatana-ask` source into the repository.
