# Temple Circles — consolidated master baseline (permanent register, v1, 9 Dec 2026)
Source: supervisor/owner list in comment 7541421633. **Proposed baseline items are not all approved or existing.** Data file: `docs/register/data/temple-baseline.txt` (id|label|status|evidence); this table is generated from it. Live evidence = none for every row except owner screenshots S1–S5 (visible only). Parent = ID prefix. Expected = label; observed = per `temple-edge-verification.md`, `temple-tree-slice2.md` and the functional inventory; Back/Home = shell (Back = history.back, Home = Temple Circles home). Order of work: navigation first, content next, security/moderation then Pujari controls last.

| ID | Label | Status | Evidence / note |
|---|---|---|---|
| T0 | WhatsApp entrance | **group**  |  |
| T0.1 | Hi → role list (Work card is deliberate v101) | exists E | bot homemenu; owner S1 |
| T0.2 | 0 → back to list (bot) | exists, U | bot-side WhatsApp behaviour; not examinable from page code in this repository; needs owner phone check |
| T0.3 | Role: 🛕 సనాతన AI → /temple/space | exists E | bot; S1 |
| T0.4 | Role: Pujari → /temple?p=1 (old screen) | partial P | wrong target; R5 proposal |
| T0.5 | Role: 🛕 గుడి వాకిలి → /temple (old) | partial P | duplicate entrance |
| T0.6 | Visible "Temple Circles" row + aliases | missing M | supervisor ruling: propose, no deploy |
| T0.7 | Native CTA button | exists E | S1 |
| T0.8 | Login via /go one-time code, PIN after first entry | exists E | 99zp/99zq tests; Android route unverified |
| T1 | Home and shell | **group**  |  |
| T1.1 | Four-door grid | exists E | S2 |
| T1.2 | Door సనాతని | exists E | DOORS |
| T1.3 | Door తీర్థయాత్రలు | exists E | DOORS |
| T1.4 | Door మన గుడి | exists E | DOORS |
| T1.5 | Door పూజారి స్పేస్ | exists E | DOORS |
| T1.6 | Ask the temple (cited) | exists E | AskTemple typed or spoken, api temple-ask, sign-in needed, cited or no-checked-answer plus ask-Pujari, read aloud; 8 rule tests; live model answers unverified |
| T1.7 | Notifications (temple) | missing M | shell bell = shop pre-orders, not temple |
| T1.8 | Profile (shell AccountMenu) | partial P | shell, not temple-specific |
| T1.9 | Language toggle (shell useLang) | partial P | shell, Telugu-first page text |
| T1.10 | Settings icon (shell) | partial P | no settings icon on Temple Circles; shell shows Supabase Sign in or AccountMenu, which do not apply to the bot device-key sign-in (confusing) |
| T1.11 | Back = history.back | exists E | space-screen |
| T1.12 | Home = Temple Circles home only | partial P | never reaches role home |
| T1.13 | Help → support view | exists E | space-screen |
| T1.14 | Sign-in link (new tab) | partial P | can drop context |
| T1.15 | Sign out | partial P | clears the temple device key locally at once, no confirm, ZERO server call: key stays valid 90 days (temple_web_signout exists, unused by space-screen); security finding, fix held (O18) |
| T2 | Sanatani | **group**  |  |
| T2.1 | Living (Jeevana) | partial P | S4; JeevanaView |
| T2.1.1 | Daily reflection 'నిత్య చింతన' (day n of 15, IST day from start) | exists E | space-reference.tsx Chintana + lib/chintana.ts; chintana.test.ts 3 pass; S4 matches |
| T2.1.2 | Previous / next day (‹ ముందు రోజు / తరువాత రోజు ›, limited to days reached) | exists E | Chintana; same source |
| T2.1.3 | Completion toggle 'ఈ రోజు చేశాను' + 'పూర్తయినవి n / 15' | exists E | persisted only in this phone's localStorage key rxf-chintana (no account, no sync) |
| T2.1.4 | Progress view (count n/15, finished message, restart) | partial P | count and finish card exist; no history or streak view |
| T2.1.5 | Life lessons | exists E | JEEVANA: purusharthas, ashramas, pancha yajnas, yama-niyama, 16 samskaras (static text, no sources shown) |
| T2.1.6 | Daily practices (routine) | exists E | sanatana-content day routine |
| T2.1.7 | Prayer | partial P | tools only; no prayer/sloka text until pandit review (reviewer, 9 Dec); NityaBhakti card renamed నిత్య భక్తి |
| T2.1.8 | Family (FamilyView) | exists E | separate view under the family links (/family, /kids, /circle, /learn-teach, /life), all stay open (temple-links test); not inside Jeevana |
| T2.1.9 | Festivals by tithi rule | exists E | sanatana-content Jeevanam |
| T2.1.10 | Customs | partial P | 16 samskaras + daily routine + festival rules only; no regional or family customs content |
| T2.1.11 | Charity / service | partial P | only teaching (pancha yajna, practices); no action: Seva view has no volunteer or donation flow |
| T2.1.12 | Fun activities (FUN_ACTIVITIES) | exists E | sanatana-content |
| T2.1.13 | Ask / share | missing M | none found in Jeevana |
| T2.2 | Knowledge (KnowledgeView) | exists E | 6 teaching sections + free-reading links + link to /learn-teach; static |
| T2.2.1 | Gita chapter/verse/meaning in the page | missing M | only an external link (Gita Supersite); scripts/sanatana-gita-seed.ts is an unwired SQL generator (701 original Sanskrit verses, status 'collected') |
| T2.2.2 | Gita application | missing M | none found |
| T2.2.3 | Puranas / Itihasas section 'ఇతిహాసాలు, పురాణాలు' | exists E | KNOWLEDGE static |
| T2.2.4 | Epics (same section + Valmiki Ramayana link) | exists E | KNOWLEDGE + KNOWLEDGE_REFS |
| T2.2.5 | Teachers: 'తెలుగు నేల భక్త కవులు, వాగ్గేయకారులు' section | partial P | poets/composers only; acharyas not listed |
| T2.2.6 | Philosophies: 'షడ్దర్శనాలు' section | exists E | KNOWLEDGE static |
| T2.2.7 | History | missing M | no history section found |
| T2.2.8 | Panchatantra | missing M | not found in Knowledge |
| T2.2.9 | Search in Knowledge (LibrarySearch mounted above KnowledgeView, space-screen.tsx:335; sanatana_lib_search; typed + voice) | exists E | built; live content unverified (reviewer, 9 Dec) |
| T2.2.10 | Cited AI answer | partial P | Ask the temple only (temple facts), not scriptures |
| T2.2.11 | References: free-reading links (6 sites, https, Telugu notes) | exists E | KNOWLEDGE_REFS; test: https links once each; no share button |
| T2.3 | Consultations /temple/consult | exists E | 99zzf; 13 categories |
| T2.3.1 | Vastu | exists E | CATEGORIES |
| T2.3.2 | Astrology (jyotisha) | exists E | CATEGORIES |
| T2.3.3 | Muhurta | exists E | CATEGORIES |
| T2.3.4 | Customs (dharma) | exists E | CATEGORIES |
| T2.3.5 | Worship (puja) | exists E | CATEGORIES |
| T2.3.6 | Questions / human guidance (book, My circle) | exists E | sc_do |
| T2.3.7 | Consultant desk (profile, services, bookings, AI assistant) | exists E | consultations.ts |
| T2.4 | Astronomy /temple/jyotisha | exists E | open-pages.tsx JyotishaPage; sky.test.ts 6 pass |
| T2.4.1 | Sky today: sunrise, sunset, day length for nearest listed town | exists E | sky.ts sunTimes (tested within 4 min); computed on phone |
| T2.4.2 | Moon: waxing/waning, % lit, next full and new moon | exists E | sky.ts moonNow (tested within 3 h; screen says సుమారు) |
| T2.4.3 | Tithi | missing M | deliberately not shown until a pandit verifies (page note; sky.ts comment) |
| T2.4.4 | Nakshatra of the day / Rahu kalam | missing M | deliberately not shown until a pandit verifies (the 27 nakshatras and 12 rashis ARE listed as static reference in పంచాంగం ప్రాథమికాలు) |
| T2.4.5 | Panchang / questions via consultants list (jyotisha, astronomy, muhurta, panchanga) | exists E | SkyConsultants (scBrowse); fee paid directly; disclaimer shown |
| T2.5 | Mahadev | partial P | fixed on branch claude/temple-mahadev-fix (not merged, not live) |
| T2.5.1 | ఆలయాలు row (relabelled: your temple) | exists E | branch fix; lib/mahadev.ts MAHADEV_LINKS |
| T2.5.2 | Live darshan row (your temple) | exists E | branch fix |
| T2.5.3 | Daily programmes row (your temple) | exists E | branch fix |
| T2.5.4 | Pujari Control row | partial P | lock icon, click navigates |
| T2.5.5 | Shiva temples list filtered by deity | missing M | still missing: needs temple deity data check |
| T2.5.6 | ద్వాదశ జ్యోతిర్లింగాలు page | exists E | branch fix; approved TEMPLE_FACTS text |
| T2.5.7 | Prayers | missing M | none found |
| T2.5.8 | మహాశివరాత్రి · కార్తీక మాసం page | exists E | branch fix; approved FESTIVALS text |
| T2.5.9 | మాల దీక్షలు · ప్రత్యేక పూజలు row → Special | exists E | branch fix (general screen, labelled) |
| T2.6 | Voice bar (rules, no AI) | exists E | sanatani-app.ts voiceAction; fixes on branch, report T2.6 |
| T2.6.1 | Microphone / online-speech consent | exists E | OnlineAsk one-time choice + browser mic prompt |
| T2.6.2 | Recognition (browser, Telugu) | exists E | useListen('te'); device-dependent, untestable here |
| T2.6.3 | Interpretation: ordered word rules → one action or 'not understood' | exists E | 4 misroutes fixed on branch; 24 tests |
| T2.6.4 | Spoken response | exists E | SpeechSynthesis te-IN |
| T2.6.5 | Follow-up question | missing M | not designed |
| T2.6.6 | Location consent | exists E | showLocation card |
| T3 | Pilgrimage | **group**  |  |
| T3.1 | Pilgrimage help /temple/yatra | exists E | yatra.test.ts |
| T3.1.1 | Discovery by state/region/category | partial P | no chips; typed search matches state; kshetra card now has add-to-plan; rows only from DB; Telugu/Latin scripts not cross-matched |
| T3.1.2 | Search | exists E | filterKshetras: name, place, state, deity, known; every word must match; tested |
| T3.1.3 | Origin/destination/date plan | partial P | YatraPlan: ordered stops + Maps route; no dates (T3.1-3.2 report) |
| T3.1.4 | Train/bus/road info | missing M | none beyond a Maps route link; needs approved source or owner choice (guidance only, no booking) |
| T3.1.5 | Accommodation / food guidance | missing M | none; official-sites note only; owner/source decision |
| T3.1.6 | Nearby temples | exists E | NearbyTemples; geolocation; reviewer walk 16/16 on yatra |
| T3.1.7 | Save | exists E | plan saved in localStorage (phone-only); earlier "none found" was wrong |
| T3.1.8 | Share | exists E | wa.me share of plan, reviewer-verified clean |
| T3.2 | Famous kshetras | exists E | sanatana-kshetras test; editor list |
| T3.2.1 | Temple detail / history / map | partial P | detail unread |
| T3.2.2 | Timings / services / entry / accessibility / contact | partial P | timings, festivals, about, updates, daily sevas shown (Pujari-entered); no entry-rules, accessibility or phone fields; phones hidden by design |
| T3.2.3 | Official booking links | missing M | none found |
| T3.3 | Yatra groups | exists E | temple-groups.test |
| T3.3.1 | Create group | exists E | GroupsView yatra |
| T3.3.2 | Join by code | exists E | GroupsView |
| T3.3.3 | Organiser accepts | exists E | GroupsView |
| T3.3.4 | Trip-day location | exists E | tap-to-send, window start-1..end+1 day, stop button, names only; reviewer walk pending |
| T3.3.5 | Fellow pilgrims / request / offer | partial P | group posts only |
| T3.3.6 | Emergency / help circle | missing M | only help_add topic pilgrimage |
| T3.3.7 | Completion / experience sharing | missing M | none found |
| T4 | My Temple | **group**  |  |
| T4.1 | My temple page (TemplesView: selected temple page + local/national tabs) | exists E | corrected: not a mere chooser; default temple when none linked unread |
| T4.1.1 | Search / choose | partial P | national tab has search (space-views KshetraList); local tab = choose only; empty state now links (T4.1 fix) |
| T4.1.2 | Profile (deity, timings, about) | exists E | temple_space_public |
| T4.1.2 | Remembered default temple (browser pick kept) | exists E | branch fix; report T4.1.2 |
| T4.1.3 | Follow / unfollow | missing M | no follow concept |
| T4.1.4 | Contact / directions | exists E | maps link |
| T4.1.5 | Share (temple page) | missing M | no share button in TemplesView (T4.1 report); share exists in Devotees and darshan cards |
| T4.1.6 | Suggest / add temple | partial P | only in the Pujari zone (space-pujari.tsx:106); devotees cannot suggest from TemplesView; duplicate blocker unread |
| T4.2 | Live darshan | exists E | LiveView |
| T4.3 | Daily programmes (pooja, aarti, abhishekam, archana, prasadam, annadanam, bhajan, satsang, service) | partial P | DailyView read-only; per-type labels unread |
| T4.4 | Special events | partial P | SpecialView |
| T4.4.1 | Mala deekshas | exists E | SUBS |
| T4.4.2 | Bhiksha | exists E | SUBS |
| T4.4.3 | Annadanam | exists E | SUBS |
| T4.4.4 | Seva programmes | exists E | SUBS |
| T4.4.5 | Special poojas | exists E | SUBS |
| T4.4.6 | Upcoming notices | exists E | SPECIAL notice |
| T4.4.7 | Named festival categories (Kartika Pournami, Shivaratri, Brahmotsavam, Ugadi, Dasara, Vinayaka Chavithi, Hanuman Jayanti, Rama Navami) | missing M | no festival sub-kind |
| T4.4.8 | Event detail page | missing M | none |
| T4.4.9 | Join / participate (RSVP toggle) | exists E | act rsvp |
| T4.4.10 | Reminder | missing M | none |
| T4.4.11 | Volunteer for event | partial P | Seva view separate |
| T4.4.12 | Event circle | missing M | none |
| T4.4.13 | Share event | exists E | share button, text unread |
| T4.4.14 | Update / cancel notice | missing M | none to joiners |
| T4.4.15 | Archive | missing M | none |
| T4.4.17 | Misplaced 🧭 pilgrimage-help row (removed on branch) | exists E | branch fix; report T3.4.7 |
| T4.4.16 | Event media | partial P | Pujari media_add generic |
| T4.5 | Mala dharana / deeksha (Ayyappa/Shiva/Hanuman/Bhavani) | partial P | only Special mala category |
| T4.5.1 | Instructions / register / circle / guidance | missing M | none |
| T4.5.2 | Ask pujari | partial P | help_add |
| T4.5.3 | Completion / experience | missing M | none |
| T4.6 | Yoga, meditation, bhajan | partial P | SadhanaView phone-only |
| T4.7 | Seva / volunteers | partial P | tabs fixed (c383fc7f, 4d8e62fc); volunteer sign-up NOT BUILT |
| T4.8 | Devotee pictures wall | partial P | door renamed (0918a89f); media wall + send; own-media delete missing |
| T4.9 | Temple group (tgroup) | exists E | temple_group_do |
| T4.9.1 | Compose text | exists E | GroupsView |
| T4.9.2 | Photo (one per post; video/voice not offered) | partial P | Composer: text up to 1000 chars + optional photo; no video or voice in temple groups |
| T4.9.3 | Comment / reply | missing M | no comment or reply control in GroupsView |
| T4.9.4 | Delete own post (🗑); edit own post | partial P | delete exists (p.mine); no edit |
| T4.9.5 | Report | exists E | 3 reports hide (groups) |
| T4.10 | Devotee groups (dgroups) | exists E | temple_group_do |
| T5 | Pujari space | **group**  |  |
| T5.1 | Profile / temple | exists E | PUJARI_GROUPS temple |
| T5.2 | Today (live, daily, notice, special, help) | exists E | PUJARI_GROUPS |
| T5.3 | Announcements voice/text | exists E | PostsTool |
| T5.4 | Special event create | partial P | special posts, not a full event form |
| T5.5 | Participants / circle / postpone / cancel / complete / highlights / archive | missing M | none found |
| T5.6 | Daily mantra / photo / live darshan / video | exists E | media_add, LiveTool |
| T5.7 | Questions / answers (help queue) | exists E | temple_space_help |
| T5.8 | Devotee circle | exists E | pujari-circle |
| T5.9 | Delegates | exists E | DelegatesTool |
| T5.10 | Sponsors / decor / repeats | exists E | tools |
| T5.11 | Verification / approval / ownership / transfer / revoke | partial P | roles panel; first approval owner-pending |
| T5.12 | Official labelling / moderation / duplicate handling | partial P | blockers: added_by, duplicate temples |
| T6 | Universal posting | **group**  |  |
| T6.1 | One composer with audience (universal/temple/circle) | missing M | proposal |
| T6.2 | Text post | partial P | group posts |
| T6.3 | Photo / video / voice | partial P | group media rules |
| T6.4 | Preview / publish | partial P | Pujari OK gate for temple |
| T6.5 | Comment / reply / save (same as T4.9.3) | missing M | source-confirmed missing: temple_group_do has no reply op, temple_group_posts no parent column, space-groups.tsx no control |
| T6.6 | Report | exists E | group report |
| T6.7 | Block / filter | missing M | none found |
| T7 | Circles | **group**  |  |
| T7.1 | Discovery / search | partial P | group lists |
| T7.2 | Create / name / purpose / category / privacy | partial P | group create (3/day) |
| T7.3 | Join / invite / members / leave | exists E | GroupsView |
| T7.4 | Posts / questions / replies | partial P | text posts |
| T7.5 | Request / offer help | missing M | none |
| T7.6 | Notifications / mute | missing M | none |
| T7.7 | Report | exists E | groups |
| T8 | Notifications | **group**  |  |
| T8.1 | Deep link for temple/event/change/cancel/circle/journey/reflection | missing M | no temple notification channel |
| T8.2 | Preferences / disable | missing M | none |
| T2.5.10 | పంచభూత లింగ స్థలాలు page (3 rows, no Char Dham) | exists E | branch fix; approved TEMPLE_FACTS text |
| T2.6.7 | Voice word for astronomy page | missing M | 'తిథి ఏమిటి' → not understood |
| T4.9.6 | Admin: approve / show / hide a post; accept or remove members | exists E | space-groups.tsx act approve|show|hide, members accept|remove |
| T4.9.7 | Report (⚑ సరిగా లేదు) with confirm; three reports hide | exists E | shown only to non-author non-admin |
| T4.9.8 | Leave group; yatra trip-day locate / stop_locate | exists E | space-groups.tsx leave, locate, stop_locate |
| T4.9.9 | Search / invite link / mute / block in groups | missing M | none found |

## Coverage counts
Rows: 177 (plus 9 group headings).
- exists (static-read): **94**
- partial / wrong place / thin: **44**
- exists, unexamined: **1**
- missing / proposed: **38**
- Live verified: **0**. Locally tested: areas with existing unit tests only (see functional inventory); no per-row synthetic walk yet.
- Missing/wrong/incomplete: missing 38; partial/wrong-place 44; unexamined 1. Blocked: official publishing (added_by, duplicate temples); Gate 1 URL/container and Cloudflare logs. Deferred (owner order): security/moderation and Pujari controls last.

## Cursor
**Next single examination: T4.1 TemplesView (tabs, search/choose, suggest/add, duplicate-temple blocker)**, then T4.9/T4.10 group views (T4.9.2–T4.9.4), then T2.1.1–T2.1.3 (find day counter source), T2.4 astronomy, T2.2 knowledge content. All U rows are queued in that order.
