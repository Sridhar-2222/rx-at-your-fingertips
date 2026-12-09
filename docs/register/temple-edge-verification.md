# Temple Circles — edge verification (expected vs observed), slice 1 (9 Dec 2026)
Per owner clarification (7541367713): a page opening is **not** a pass if it is the wrong feature, empty/irrelevant, or a dead end. Method: static source (label → handler → rendered view); existing tests; no device. **Live: unverified for every row.** Verdict codes: PASS-static (destination right, content checked in source) · DEST-OK/CONTENT-UNREAD (destination right, content not yet read) · FAIL · QUESTION.

## A. Door item → destination (all 17 door items; destination only)
| ID | Label | Expected | Observed (code) | Verdict |
|---|---|---|---|---|
| EV-01 | జీవనం | daily-life/festivals content | `go("jeevana")` → JeevanaView | DEST-OK/CONTENT-UNREAD (S4 screenshot shows reflection screen) |
| EV-02 | జ్ఞానం | scriptures/knowledge | `go("knowledge")` → KnowledgeView | DEST-OK/CONTENT-UNREAD |
| EV-03 | సంప్రదింపులు | consultations | href `/temple/consult` (route file `temple_.consult.tsx`) | DEST-OK/CONTENT-UNREAD; opens a full page (leaves view stack) |
| EV-04 | ఖగోళం · జ్యోతిష్యం | sky + astrology advisers | href `/temple/jyotisha` | DEST-OK/CONTENT-UNREAD |
| EV-05 | మహాదేవ్ | Shiva services | `go("mahadev")` → MahadevView | **FAIL on relevance** (see B) |
| EV-06 | తీర్థయాత్రల సహాయం | yatra help | href `/temple/yatra` | DEST-OK/CONTENT-UNREAD |
| EV-07 | ప్రసిద్ధ క్షేత్రాలు | famous centres | `go("kshetras")` → KshetraList | DEST-OK/CONTENT-UNREAD |
| EV-08 | యాత్రా బృందాలు | yatra groups | `go("ygroups")` → GroupsView yatra | DEST-OK/CONTENT-UNREAD |
| EV-09 | నా గుడి పేజీ | my temple page | `go("temples")` → TemplesView (a list/chooser of temples) | QUESTION: label says "my page", view is a temple chooser |
| EV-10 | ప్రార్థన | live darshan | `go("live")` → LiveView | DEST-OK/CONTENT-UNREAD; label "prayer" vs content "live darshan" mismatch in wording |
| EV-11 | కార్యక్రమాలు | daily programmes | `go("daily")` → DailyView | DEST-OK/CONTENT-UNREAD |
| EV-12 | ప్రత్యేక, పవిత్ర ఘట్టాలు | special events | `go("special")` → SpecialView | DEST-OK/CONTENT-UNREAD |
| EV-13 | యోగా · ధ్యానం · భజన | practice | `go("sadhana")` → SadhanaView (timer + counter, phone-only) | DEST-OK; **content thin**: no bhajan content/groups link |
| EV-14 | సేవలు / వాలంటీర్లు | volunteering | `go("seva")` → SevaView | DEST-OK/CONTENT-UNREAD |
| EV-15 | విశ్వాసులు · స్నేహ వలయం | devotee circle | `go("devotees")` → DevoteesView | DEST-OK/CONTENT-UNREAD |
| EV-16 | గుడి సమూహం | temple group | `go("tgroup")` → GroupsView temple | DEST-OK/CONTENT-UNREAD |
| EV-17 | భక్తుల సమూహాలు | devotee groups | `go("dgroups")` → GroupsView devotee | DEST-OK/CONTENT-UNREAD |

## B. Nested buttons — Mahadev view (fully read)
Content: 🔱 heading, "శ్రీ పరమేశ్వరుని సేవల సమాహారం" ("collection of Lord Shiva's services"), then four rows. Back/Home: shell Back = history.back; Home = Temple Circles home.
| ID | Label | Expected | Observed | Relevance / completeness | Verdict |
|---|---|---|---|---|---|
| EV-21 | 🛕 ఆలయ హోమ్ (Temple Home) | a temple's home | `go("temples")` → temple chooser | not a home page; not Shiva-specific | QUESTION |
| EV-22 | 📺 ప్రత్యక్ష దర్శనం | Shiva live darshan | `go("live")` → all-temples LiveView | no Shiva/temple filter | FAIL on relevance (generic) |
| EV-23 | 🗓 నిత్య కార్యక్రమాలు | Shiva temple's daily programmes | `go("daily")` → DailyView (any temple) | generic | FAIL on relevance (generic) |
| EV-24 | 🕉️/🔒 పూజారి నియంత్రణ | Pujari Control (admin only) | `go("pujari")` for everyone; non-admin sees lock icon and sub-text "only this temple's Pujari" / "after Pujari WhatsApp sign-in" | the click still navigates; what a non-admin sees afterwards is **unverified** (Guard) | QUESTION (permission preserved by RLS, UI behaviour unread) |
**Slice finding:** the Mahadev page promises "Lord Shiva's services" but has no Shiva-specific content: three of four buttons open the same generic views as other doors, and none carries a Shiva filter. Recommendation (proposal): either label it "Shiva temples" and filter by deity, or remove the door item until content exists. Owner decision.

## C. Counts, slice 1
Edges examined: 21 (17 door items + 4 Mahadev nested). Destination right: 18; destination right but content unread: 15; confirmed relevance FAIL: 3 (EV-05, EV-22, EV-23); QUESTION: 4 (EV-09, EV-21, EV-24, and EV-10 wording); thin content: 1 (EV-13). Live verified: 0.

## D. Next slices (recursive, one row per nested button)
1. SpecialView + DailyView + LiveView (event cards, RSVP, empty states). 2. TemplesView (tabs, choose, suggest/add). 3. GroupsView ×4 (create/join/post/report). 4. Sadhana, Seva, Devotees. 5. Knowledge, Jeevana, Kshetras. 6. Consult / Jyotisha / Yatra routes (own screens). 7. Pujari tools, last per owner.

## E. Mahadev fix (9 Dec 2026, branch `claude/temple-mahadev-fix`, not merged, not live)
EV-05/21/22/23 addressed: Mahadev now opens Shiva pages drawn only from the owner-approved lists in `sanatana-content.ts` (ద్వాదశ జ్యోతిర్లింగాలు, పంచభూత లింగ స్థలాలు without the Char Dham row, మహాశివరాత్రి · కార్తీక మాసం), each with an in-view ← back; the four general rows are relabelled with "అన్ని ఆలయాలు" so they no longer pretend to be Shiva-specific; the Pujari row is unchanged. Tests: `src/lib/mahadev.test.ts` (5) + `sanatana.test.ts`; `tsc` clean for the touched files. Not yet verified: rendered view in a browser, Back/Home on a device. Remaining gap: a deity-filtered Shiva temple list (T2.5.5).

## F. Corrections to my own earlier findings (9 Dec 2026, second commit on `claude/temple-mahadev-fix`)
Reading `space-screen.tsx` again: `TEMPLE_VIEWS` (temples, live, sadhana, seva, daily, special, pilgrimage, devotees, jeevana, pujari, mahadev) all act on ONE selected temple, with a temple dropdown above them when the person is linked to more than one. So:
- EV-22/EV-23 were **mis-stated** ("generic all-temples views"): live darshan and daily programmes show the **selected temple**. The Mahadev sub-labels I wrote ("అన్ని ఆలయాలు") were therefore inaccurate; they now read "మీ ఆలయం" (your temple). The real gap stays: there is no Shiva/deity filter.
- EV-09 (నా గుడి పేజీ): the view shows the selected temple's page (details, photos) with a local/national tab pair — not merely a chooser. Downgraded from QUESTION to DEST-OK; the "which temple when the person has none linked" default is unread (open question).
- EV-10 fixed: the Live view heading is now "ప్రార్థన · గర్భగుడి దర్శనం", matching the door label ప్రార్థన.
