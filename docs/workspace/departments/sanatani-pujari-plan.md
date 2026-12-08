# 🟤 సనాతని AI: Pujari at the centre (plan, 8 Dec 2026)

**What the owner asked, 8 Dec 2026:**
- "make it Pujari centric now, the whole plan, with circles for bugs and one open page where pilgrimages will have help, and another for astronomy, astrology"
- Circles means **both**: the Pujari's devotee circle, and red circles marking bugs on the pictures.
- Deliverable: **plan, then build on a branch.**

**Where it is:**
- **Code:** branch `claude/sx-pujari-centric`, in its own PR. Not merged, not published.
- **Database:** the circle needs a new migration, `20261208100000_temple_pujari_circle`. It is reserved in the release register but **not applied**. Until it is applied, the circle screens hide themselves and nothing breaks.
- **This plan and the pictures:** PR #716 (docs only).

Pictures: `../gallery/sanatani/bugs/` (red circles) and `../gallery/sanatani/plan/` (new screens, stand-in data).

---

## 1. The idea: everything turns around the Pujari

The temple is the Pujari's. Everything a devotee sees about a temple (darshan, sevas, announcements, programmes, photos, help) comes from its Pujari or the people he appoints. So the department is now built in three rings:

| Ring | Who | What they get |
|---|---|---|
| **Centre** | **Pujari** of a temple, and the helpers he appoints until a date | His temple's control on his phone: live darshan, daily sevas, announcements by voice, special programmes, devotees' requests, his circle, photos, history, home page look, sponsors, helpers |
| **Circle** | **Devotees who join his circle** | His temple first on their Home: live now, next programme, latest announcement |
| **Open** | **Anyone**, signed in or not | Two open pages: Pilgrimage help and Astronomy · Astrology, plus every public temple page |

The central help team (central editors) covers places with no Pujari yet. Their queue already exists (`temple_central_help`).

## 2. What each person sees now

### 2.1 The Pujari (Home)
![](../gallery/sanatani/plan/n1-home-pujari.png)
- Under the approved temple-shaped home, the priest card shows **"🛕 పూజారి గారూ — మీ గుడి నియంత్రణ"** (Pujari, your temple's control).
- A new card follows it: **"పూజారి గారూ, నమస్కారం · <temple> · మీ వలయం: 37 మంది భక్తులు"** (namaskaram, Pujari; your circle has 37 devotees). It has two buttons: **పూజారి నియంత్రణ** (Pujari control) and **నా గుడి పేజీ** (my temple page).
- The bottom row has **one** "🛕 పూజారి నియంత్రణ" button. It used to have two that went to the same place (bug B3).

### 2.2 Pujari Control: four groups instead of one list of 15
![](../gallery/sanatani/plan/n4-pujari-control-groups.png)
1. **ఈ రోజు** (today): live darshan, daily sevas, announcements, special programmes, devotees' requests.
2. **నా భక్తులు** (my devotees): **my circle** (new), devotees' updates to approve, sponsors.
3. **నా గుడి** (my temple): details, history and legend, photos, home page look, yoga/meditation/bhajan, weekly/monthly programmes.
4. **సహాయకులు** (helpers): give a job until a date.

The colours are light now (bug B9). The owner asked for no dark screens on 29 Nov.

### 2.3 The Pujari's circle (Pujari Control → నా భక్తుల వలయం)
![](../gallery/sanatani/plan/n5-pujari-circle-tool.png)
- Shows how many devotees are in the circle, how many joined this week, and their names.
- **Never phone numbers.** The Pujari reaches devotees through what he posts; a devotee reaches him through help requests.

### 2.4 A Pujari who is not signed in yet
![](../gallery/sanatani/plan/n6-pujari-not-signed-in-steps.png)
- Before, the page showed one line and a dark empty screen (bug B10). Now it greets the Pujari and gives three steps:
  1. Send **పూజారి** to Bharose AI on WhatsApp.
  2. Add his temple.
  3. After approval, the control opens on this page.

### 2.5 A devotee (Home)
![](../gallery/sanatani/plan/n2-home-devotee-circles.png)
- **"👪 నా పూజారుల వలయాలు"** (my Pujaris' circles): each joined temple with one line. Live darshan shows first, then the next programme, otherwise "no new announcements". One tap opens it.
- A devotee in no circle sees "join your temple Pujari's circle" with one button.
- The priest card opens **his temple's page** (it used to open Pujari Control for everyone).

### 2.6 The temple page: join the circle
![](../gallery/sanatani/plan/n3-temple-page-join-circle.png)
- **"👪 పూజారి వలయం · 37 మంది భక్తులు"** (Pujari's circle, 37 devotees) with **పూజారి వలయంలో చేరండి** (join the circle). It turns into "✓ in the circle · leave".
- The Pujari himself sees "ఇది మీ గుడి 🙏" (this is your temple).
- When the Pujari has not given the deity or timings, the card now says so (bug B7) instead of showing only an English name.

### 2.7 Open page 1: Pilgrimage help (`/temple/yatra`)
![](../gallery/sanatani/plan/n7-open-yatra.png)
- Opens for anyone, with no sign-in.
- **Contents:** what you can do here, the yatra plan (kept on the phone, shared on WhatsApp, route in Maps), temples near me, the famous kshetras list, and the help request.
- **Who answers a request:** the temple's Pujari, or the Sanatani AI help team where there is no Pujari. Sending needs the WhatsApp sign-in, and the page says so (bug B8: it used to promise "the Pujari will call" when no Pujari is approved).
- Tickets and rooms are booked only on the temple's official site. No money is taken.
- Linked from the home (new tile 🚩 తీర్థయాత్రల సహాయం). The in-page pilgrimage screen stays as it was.

### 2.8 Open page 2: Astronomy · Astrology (`/temple/jyotisha`)
![](../gallery/sanatani/plan/n8-open-jyotisha.png)
- **Today's sky** for a chosen town, or "📍 near me" (location used once, never saved):
  - sunrise, sunset, length of the day;
  - the moon: waxing or waning fortnight, and how much of it is lit;
  - the next full moon and new moon.
- These are worked out on the phone. The checks compare them with known sunrise/sunset times (within 4 minutes) and the January 2024 full and new moons (within 3 hours).
- **No Panchangam yet.** Tithi, nakshatra and Rahu kalam are shown only after a scholar checks the rules; the page says so.
- **Consultants:** jyotisha, astronomy, muhurta and panchangam consultants from the public consultation list. Each opens his own public page. Links: **all consultations** and **I am a consultant**.
- **Note on the page:** astrology is a matter of belief. For health, money or legal decisions, see an expert. Charges are paid to the consultant directly.
- Linked from the home (new tile 🔭 ఖగోళం · జ్యోతిష్యం).

## 3. Bugs, circled in red

| # | Bug | Picture | Status |
|---|---|---|---|
| B1 | The "Edit with Lovable" badge covers buttons on every live page (consultations tile, "correct a mistake", భక్తి సంగీతం) | [home](../gallery/sanatani/bugs/01-live-home-bugs.png), [temples](../gallery/sanatani/bugs/02-live-temples-bugs.png), [consult](../gallery/sanatani/bugs/18-live-consult-bugs.png) | **Owner:** Lovable project setting "hide badge". It may need a paid Lovable plan, so it is not done without approval |
| B2 | Three sign-ins on Home (top లాగిన్, a WhatsApp button in the priest card, the paste box) | [home](../gallery/sanatani/bugs/01-live-home-bugs.png) | **Fixed on the branch:** the priest-card button removed. The top లాగిన్ is the site-wide email sign-in, a separate identity (S6, Jobs/architecture) |
| B3 | "అడ్మిన్" and "మహాదేవ్ · పూజారి" both go to Pujari Control | [home](../gallery/sanatani/bugs/01-live-home-bugs.png) | **Fixed:** one "🛕 పూజారి నియంత్రణ", and "🔱 మహాదేవ్" |
| B4 | The hint says "నిత్య కార్యక్రమాలు" but the tile is "కార్యక్రమాలు" | [home](../gallery/sanatani/bugs/01-live-home-bugs.png) | **Fixed** |
| B6 | The voice bar and "send my location" fill the top of every page | [temples](../gallery/sanatani/bugs/02-live-temples-bugs.png), [pilgrimage](../gallery/sanatani/bugs/08-live-pilgrimage-bugs.png) | **Owner decision.** It was approved on every screen (#593). Suggestion: keep the voice bar, and show location only on Home, Pilgrimage and Temples |
| B7 | The temple card shows only "Thirumala", with no deity or timings | [temples](../gallery/sanatani/bugs/02-live-temples-bugs.png) | **Fixed on screen** (says the Pujari hasn't added them). The real cure is the first approved Pujari (S1) |
| B8 | Pilgrimage promises "the Pujari will contact you", but 0 Pujaris are approved and sending needs sign-in | [pilgrimage](../gallery/sanatani/bugs/08-live-pilgrimage-bugs.png) | **Fixed:** Pujari or help team; sign-in said |
| B9 | Pujari Control in dark navy | [pujari](../gallery/sanatani/bugs/17-live-pujari-bugs.png), [menu](../gallery/sanatani/bugs/21-standin-pujari-control-menu-bugs.png) | **Fixed:** its own light palette (Mahadev's own screen keeps its approved colours) |
| B10 | Pujari page when not signed in: one line, then an empty dark screen | [pujari](../gallery/sanatani/bugs/17-live-pujari-bugs.png) | **Fixed:** greeting and three steps |
| B11 | 15 Pujari tools in one long list | [menu](../gallery/sanatani/bugs/21-standin-pujari-control-menu-bugs.png) | **Fixed:** four groups |
| B12 | The bot says "సనాతన AI"; the approved name is "సనాతని AI" | [WhatsApp](../gallery/sanatani/bugs/wa-01-hi-role-list-bugs.png) | **Coordinator**, next bot release (W1) |
| B13 | The Lovable badge hides the భక్తి సంగీతం tile | [consult](../gallery/sanatani/bugs/18-live-consult-bugs.png) | Same as B1 |

(B5, the large demo banner on Home, was left out. It is the owner's approved DEMO_COPY, not a bug.)

## 4. Waiting for the owner

1. **Apply the circle migration** `20261208100000_temple_pujari_circle`. It is additive: one table and two functions, rollback lines in the file, and a dry run is done first. Without it, the circle screens stay hidden.
2. **Merge and publish** the branch PR. Nothing goes live before that.
3. **B1:** may we hide the Lovable badge? It may need a paid plan.
4. **B6:** voice bar and location on every page, or only where useful?
5. **Approve the first Pujari.** The whole Pujari-centred design shows only when one temple is run by its Pujari.
6. **A scholar for Panchangam rules**, before tithi, nakshatra or Rahu kalam appear on the astronomy page.

## 5. Overlaps checked (no other department's work changed)

- **Circles:** this is a fourth circle-like list (with gr_*, ic_* and the consultant circle sc_*), see overlaps.md item 18. It is kept as the temple's own, with no phone numbers, so it can be folded into one circle model if the owner chooses one.
- **Consultations** are reused, not copied: the astronomy page reads the same public list (sc_browse).
- **Learn & Teach, Groups, Jobs, Business:** untouched.
- **Bot:** untouched (only the coordinator deploys it).
