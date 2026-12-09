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
