# Temple Circles navigation edges — one row per button (proposal v1, 9 Dec 2026)
Generated from `DOORS` in `src/lib/sanatana.ts` (static source reading; no production data, no device). Benefit = the sub-line in source where present. Back/Home targets are inferred from the shared shell and are **unverified** until a device or browser walk. Cursor stays TC-E01.

| ID | From | Button (Telugu) | Action → next screen | Back/Home | Status | Test | Live evidence |
|---|---|---|---|---|---|---|---|
| NAV-001 | Home | సనాతని | door list | Back→Home (static, unverified) | implemented | none | no device trace |
| NAV-002 | సనాతని | 🌿 జీవనం | view jeevana | Back→సనాతని list (unverified) | implemented | none | no device trace |
| NAV-003 | సనాతని | 📖 జ్ఞానం | view knowledge | Back→సనాతని list (unverified) | implemented | none | no device trace |
| NAV-004 | సనాతని | 🪷 సంప్రదింపులు | route /temple/consult | Back→సనాతని list (unverified) | implemented | none | no device trace |
| NAV-005 | సనాతని | 🔭 ఖగోళం · జ్యోతిష్యం | route /temple/jyotisha | Back→సనాతని list (unverified) | implemented | none | no device trace |
| NAV-006 | సనాతని | 🔱 మహాదేవ్ | view mahadev | Back→సనాతని list (unverified) | implemented | none | no device trace |
| NAV-007 | Home | తీర్థయాత్రలు | door list | Back→Home (static, unverified) | implemented | none | no device trace |
| NAV-008 | తీర్థయాత్రలు | 🚩 తీర్థయాత్రల సహాయం | route /temple/yatra | Back→తీర్థయాత్రలు list (unverified) | implemented | none | no device trace |
| NAV-009 | తీర్థయాత్రలు | ⭐ ప్రసిద్ధ క్షేత్రాలు | view kshetras | Back→తీర్థయాత్రలు list (unverified) | implemented | none | no device trace |
| NAV-010 | తీర్థయాత్రలు | 👣 యాత్రా బృందాలు | view ygroups | Back→తీర్థయాత్రలు list (unverified) | implemented | none | no device trace |
| NAV-011 | Home | మన గుడి | door list | Back→Home (static, unverified) | implemented | none | no device trace |
| NAV-012 | మన గుడి | 🛕 నా గుడి పేజీ | view temples | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-013 | మన గుడి | 🙏 ప్రార్థన | view live | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-014 | మన గుడి | 🗓 కార్యక్రమాలు | view daily | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-015 | మన గుడి | 🪔 ప్రత్యేక, పవిత్ర ఘట్టాలు | view special | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-016 | మన గుడి | 🧘 యోగా · ధ్యానం · భజన | view sadhana | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-017 | మన గుడి | 🤝 సేవలు / వాలంటీర్లు | view seva | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-018 | మన గుడి | 👪 విశ్వాసులు · స్నేహ వలయం | view devotees | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-019 | మన గుడి | 💬 గుడి సమూహం | view tgroup | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-020 | మన గుడి | 🪔 భక్తుల సమూహాలు | view dgroups | Back→మన గుడి list (unverified) | implemented | none | no device trace |
| NAV-021 | Home | పూజారి స్పేస్ | Pujari Space (separate door, own controls) | Back→Home (static, unverified) | implemented | none | no device trace |

**Still to enumerate (pending):** header/shell buttons (Ask, Back, Home, Help), per-view inner buttons (tabs, Join, Post, Report), Pujari Control tools, WhatsApp-side edges (Hi→list→CTA). Missing items from the owner request (no edge exists): Special events as a top-level page, My feed, Follow, event circle, alerts.

## Part 2 — shell, home extras, WhatsApp edges (static reading of `space-screen.tsx`, v2 of this file, 9 Dec 2026)
Back/Home targets are the exact code behaviour; "live evidence" is none for all rows.
| ID | From | Button | Action → next | Back/Home (code) | Benefit | Status | Missing |
|---|---|---|---|---|---|---|---|
| NAV-101 | every view | ← వెనుకకు | `window.history.back()` | browser history (leaves page if first view) | step back | implemented | no in-app parent fallback |
| NAV-102 | every view | 🏠 హోమ్ | `go("home")` → Temple Circles home | stays inside Temple Circles | return to start | implemented | Home does not reach role home / WhatsApp |
| NAV-103 | every view except support | 🛟 సహాయం | `go("support")` | Back→previous | get help, report | implemented | — |
| NAV-104 | home | 🔴 LIVE bar (when a live event exists) | `go("live")` | Back→home | one-tap darshan | implemented | cancellation state absent |
| NAV-105 | home | 🛕 నా గుడి… / 🔱 పూజారి గారూ — మీ పూజారి స్పేస్ | `go("pujari")` if admin else `go("temples")` | Back→home | own-temple page | implemented | official-claim wording needs verified role (supervisor rule) |
| NAV-106 | home | four-door grid (NAV-001/007/011/021) | `go(door)` | Back→home | see Part 1 | implemented | — |
| NAV-107 | home | సభ్యత్వం (membership) | `go("membership")` | Back→home | join as member | implemented | purpose text ? |
| NAV-108 | home | others block (`OTHERS_BLOCK`) | `go(OTHERS_BLOCK.id)` | Back→home | other items | implemented | contents unenumerated |
| NAV-109 | home | link /sanatana-drive | navigates to Drive page | browser back | saved files | implemented | — |
| NAV-110 | home | reload button | `location.reload()` | n/a | recover | implemented | — |
| NAV-111 | home | sign out (signed-in only) | `onSignOut` | stays | privacy | implemented | confirm step ? |
| NAV-112 | signed-out views | sign-in link | `spaceSignIn()` opens new tab | Back unaffected | sign in via WhatsApp code | implemented | opens a new tab, may lose context |
| NAV-113 | pujari (signed in) | 🔱 పూజారుల సమూహం | `go("pgroup")` | Back→pujari | Pujari peer group | implemented | — |
| NAV-114 | yatra | యాత్రా బృందాలు view | GroupsView kind=yatra | Back→yatra list | fellow pilgrims | implemented | help/emergency circle missing |
| NAV-115 | gudi | గుడి సమూహం / భక్తుల సమూహాలు views | GroupsView temple / devotee | Back→list | coordination | implemented | audience labels not unified |
| NAV-116 | error card | reload / report | reload; `onReport("సాంకేతిక సమస్య…")` | n/a | recoverable errors | implemented | — |
| NAV-201 | WhatsApp | Hi | role list; Work card is deliberate (v101) | 0 → list | entry | implemented | no device trace |
| NAV-202 | WhatsApp | 0 | back to list | — | escape | implemented | unverified |
| NAV-203 | WhatsApp | 🛕 సనాతన AI | /go one-time → `/temple/space` | Back→WhatsApp (back-to-whatsapp.tsx) | quick entry | implemented | name; Temple Circles row absent |
| NAV-204 | WhatsApp | Pujari row | `/temple?p=1` (old) | — | — | implemented (wrong target) | converge route |
| NAV-205 | WhatsApp | 🛕 గుడి వాకిలి | `/temple` (old) | — | — | implemented | converge route |

**Deferred/missing edges (no code):** Special events top-level, My feed, Follow, event circle, opt-in alerts, cancellation banner, help/emergency circle, one composer with audience scope, event archive.
**Inner tabs not yet enumerated:** TemplesView local/national tabs (space-views.tsx), view-internal Join/Post/Report buttons, Pujari tool screens.
