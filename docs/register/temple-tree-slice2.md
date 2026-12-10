# Temple Circles — hierarchical tree, slice 2: My Temple → Special / Daily / Live (9 Dec 2026)
IDs: `T3` = door మన గుడి; `T3.<item>`; deeper children `.n`. Method: static source (`space-views.tsx` SpecialView/DailyView/LiveView, `src/lib/temple-space.ts` SUBS); existing tests; live unverified for every row. Status: **S** static · **W** working op · **E** empty-state shown when no data. "Exists?" separates real screens from proposals.

## Correction to my earlier inventory (FN-14)
I wrote that Special events have "no dedicated type for annadanam / mala dharana". **That was wrong.** `SUBS` defines five sub-kinds: 📿 మాల దీక్షలు (mala), 🍚 భిక్ష (bhiksha), 🍛 అన్నదానం (annadanam), 🤲 సేవా కార్యక్రమాలు (seva), 🪔 ప్రత్యేక పూజలు (pooja). What is genuinely missing: Karthika Pournami / festivals have no sub-kind (nearest: ప్రత్యేక పూజలు), and there is no per-event details page.

## T3.4 ప్రత్యేక, పవిత్ర ఘట్టాలు (SpecialView)
| ID | Parent | Label | Exists? | Click → expected | Observed (code) | Content / terminal result | Back | Status |
|---|---|---|---|---|---|---|---|---|
| T3.4 | T3 | ప్రత్యేక, పవిత్ర ఘట్టాలు | yes | list of special categories | six rows (five SUBS + notices), each with a count of posts | count text only; counts come from public posts | shell Back | W/read |
| T3.4.1 | T3.4 | 📿 మాల దీక్షలు | yes | mala dharana/deeksha events | `setSub("mala")` → list of special posts with sub=mala | empty state `Empty` if none; no deeksha-tracking | in-view "←" `setSub(null)` | S/E |
| T3.4.2 | T3.4 | 🍚 భిక్ష | yes | bhiksha events | same, sub=bhiksha | same | `setSub(null)` | S/E |
| T3.4.3 | T3.4 | 🍛 అన్నదానం | yes | annadanam events | same, sub=annadanam | same | `setSub(null)` | S/E |
| T3.4.4 | T3.4 | 🤲 సేవా కార్యక్రమాలు | yes | seva events | same, sub=seva | same | `setSub(null)` | S/E |
| T3.4.5 | T3.4 | 🪔 ప్రత్యేక పూజలు | yes | special poojas / festivals | same, sub=pooja | festivals (Karthika Pournami) have no own category | `setSub(null)` | S/E |
| T3.4.6 | T3.4 | 📢 రాబోయే ప్రకటనలు | yes | upcoming notices | `setSub("notice")` → posts of kind=notice | notices, not events | `setSub(null)` | S/E |
| T3.4.7 | T3.4 | 🧭 తీర్థయాత్రల సహాయం | yes (row inside this page) | pilgrimage help | `go("pilgrimage")` → PilgrimageView | **wrong-parent placement?** a pilgrimage link inside Special events duplicates door తీర్థయాత్రలు | shell Back | QUESTION |
| T3.4.x.1 | each post card | 🙏 పాల్గొంటాను / ✓ వస్తున్నాను | yes (only for kind=special) | toggle participation | `act("rsvp"/"unrsvp",{post})`; shows "N మంది" | working op; **no event circle, no reminder, no cancel notice** | stays | W |
| T3.4.x.2 | each post card | షేర్ (aria-label) | yes | share the post | opens share handler (text of share not read) | content of shared text unread | stays | DEST-OK/CONTENT-UNREAD |
| T3.4.x.3 | each post card | details page | **no** | — | no child screen: card is the terminal view | missing child | — | MISSING |
| T3.4.x.4 | event | join event circle | **no** | — | — | proposal only | — | PROPOSED |

## T3.3 కార్యక్రమాలు (DailyView)
| ID | Parent | Label | Exists? | Observed | Terminal result | Status |
|---|---|---|---|---|---|---|
| T3.3 | T3 | కార్యక్రమాలు | yes | list of recurring programmes for the chosen temple; `Empty` "నిత్య సేవల సమయాలు ఇంకా ఇవ్వలేదు" when none | read-only; no child screens | R/E |
| T3.3.1 | T3.3 | share / map buttons per card | partly | map link for temples that have coordinates | opens external map | DEST-OK |
| T3.3.2 | T3.3 | notify me / follow | **no** | — | — | PROPOSED |

## T3.2 ప్రార్థన (LiveView; heading "గర్భగుడి దర్శనం")
| ID | Parent | Label | Exists? | Observed | Terminal result | Status |
|---|---|---|---|---|---|---|
| T3.2 | T3 | ప్రార్థన | yes | shows temple's live / recorded / photo darshan; `Empty` if the Pujari has not put one: "ఈ ఆలయంలో ఇంకా దర్శనం పెట్టలేదు…" | read-only video/photo | R/E |
| T3.2.1 | T3.2 | notice line "కుటుంబ పూజలు, స్నేహితుల దర్శనాలు ఇక్కడ కనిపించవు." | yes (static text) | tells users family poojas are not shown here | — | S |
| T3.2.2 | T3.2 | map link | yes | `mapsLink(lat,lng)` | external map | DEST-OK |
**Label vs content:** door label ప్రార్థన ("prayer") but heading గర్భగుడి దర్శనం ("sanctum darshan") — wording mismatch (EV-10 stands).

## Counts, slice 2
Edges listed: 22 (T3.4: 6 + 4 per-card + 1 misplaced link ≈ 11; T3.3: 3; T3.2: 3; plus rows). Exists: 15; MISSING child: 1 (event details); PROPOSED: 3 (event circle, notify/follow, and Karthika Pournami category); QUESTION: 1 (misplaced pilgrimage link); live verified 0. Cumulative with slice 1: 43 edges examined.

## Next slice
T3.1 నా గుడి పేజీ (TemplesView: local/national tabs, choose, suggest/add), then the four Groups views.
