# Temple Circles — product/operational proposal v0 (9 Dec 2026)

Reply to supervisor comment 7540802999. **Proposal and critique only. Nothing here is approved or launched.** "Code today" cites the repo; unverified items are marked ?.

## 1. Purpose (agreed) and one critique
Temple Circles is a living community of devotees, temples, pujaris and pilgrims — not a directory. Critique: today's code is strong on the temple page and Pujari tools (supply side) and thin on the *ongoing relationship* (follow, event circle, after-event highlights). Directory features are the easy part; retention comes from the three loops in §3–5.

## 2. Three posting spaces (one rule: a post lives in exactly one space; others only link to it)
| Space | Who reads | Who posts | Edit / remove | Label |
|---|---|---|---|---|
| U. Universal community | any registered devotee | any registered devotee (name only) | author edits 15 min, deletes own; platform moderators hide | "Community" |
| T1. Temple devotee posts | registered users viewing that temple | any registered devotee; **Pujari OK before show** (exists: tgroup rule) | author deletes; that temple's Pujari/admin hide | "Devotee post" |
| T2. Official temple announcements | public | verified Pujari/admin of THAT temple only | same people; history kept | "Official" (distinct colour + badge) |
| C. Circle (member) posts | circle members only | members; organiser/Pujari moderates | author; organiser hides | "Circle" |
Rules: no phone numbers or fee-for-service words (gr_text_problem exists), report button everywhere (3 reports hide, exists in groups), no cross-temple admin authority (a Pujari's powers are keyed to temple id — verify in `temple_space_do` ?), public pages never show a person's phone.
Duplicate-feed control: **one Home feed** per person = Official announcements of temples followed + events joined + circles joined, ordered by date, each item once (a post that is in two places shows its home space only). Spam control: 20 posts/10 min limit (exists for groups), Pujari OK gate, report-hide, one broadcast per temple per day (new, proposed).

## 3. Events (Special Events page)
Public page `Special events` (proposed name; code has "special" view + temple_events). Types: **recurring** (daily pooja, bhajan, satsang — entered once, `RepeatsTool` exists) vs **special** (Karthika Pournami, mala dharana/deeksha, festivals, annadanam, volunteer drives).
Lifecycle: draft → publish (authorised Pujari/admin of own temple only) → opt-in alert ("Remind me", never auto-subscribe) → join (I'm coming / I'll volunteer) → **event circle** auto-created for joined people → updates / cancellation (cancel notifies joiners, banner stays visible) → permitted photos/highlights (only with organiser OK and no identifiable faces of others without consent ?) → archive after N days (read-only).
Code today: temple_events, live/daily/special views, join events (My Store "joined events"), sponsor/notices. Missing: event circle auto-creation, cancellation notice to joiners, archive state, alerts (no notification channel found, D5).

## 4. Devotee loop
follow temple → Home feed → react (blessing, exists) → ask question (Ask the temple, cited facts only, exists; Pujari answers via help queue, exists) → join/create circle (exists: dgroups, circle) → volunteer (seva view exists) → share (Share tab) → ongoing: "my temples" list. Missing: explicit **follow** (code has circle membership, not follow ?), personal Home feed.

## 5. Pujari workflow and incentives
Daily 5-minute loop (exists as Pujari Control groups): today → announce/live → answer help → devotee circle updates. Incentives (proposed, ₹0): verified badge, "devotees reached this week" count, thank-you blessings shown on his page, delegation to helpers. Not proposed: payments or ranking. Pujari approval is still owner-pending (v7 PJ-02).

## 6. Pilgrimage
Before: temple discovery + verified darshan/timing info (Pujari-verified label, "last confirmed" date; stale shows warning). During: yatra group (code + organiser accepts, location only on trip days — exists), emergency/help circle (108 button exists in Sanatana; help circle ? missing). After: experience sharing in Circle/Community. Transport/accommodation: **guidance only, links and "ask locally"; no booking or availability claims** (matches your rule). Fellow pilgrims = yatra groups.

## 7. Menus (Telugu-first), next screens
Home: సనాతని · తీర్థయాత్రలు · మన గుడి · పూజారి స్పేస్ (exists) + proposed top strip: "నా ఫీడ్ / My feed". Each door lists its items (see register §C); every screen has Back/Home/Help. Proposed MVP rename (owner decision): door మన గుడి gets "ప్రత్యేక కార్యక్రమాలు / Special events" as first item.

## 8. Contradictions found
1. Bot label "Sanatana AI" vs page "Temple Circles" vs old "Temple Doorway" (three names, two entrances).
2. Owner says "no AI in the name until AI is live": Ask the temple is live in code, so "AI" is defensible only once verified on a phone.
3. Groups exist in three engines (/vault/groups, temple groups, Pujari circle) — risk of three feeds; recommend one Home feed reading all.
4. Official vs devotee posts are separate in code for temple groups but not labelled as one rule across spaces.
5. v7 register says Notifications absent; the request needs opt-in alerts → needs push (web push exists for medicine; reuse possible ?).

## 9. Owner decisions needed
a) final Telugu/English name; b) follow vs circle-join as one action; c) alert channel (web push now, WhatsApp only for join links per medicine/WhatsApp rules; temple events may use WhatsApp if no medicine words ?); d) photo/highlight consent rule; e) event archive period; f) first Pujari approval; g) is the one-broadcast-per-day cap acceptable.

## 10. MVP vs later
MVP (no DB or small): My feed read-only from existing data, Official/Devotee/Circle labels, Special events as first item, cancellation banner, Pujari "last confirmed". Later: event-circle auto-creation, opt-in alerts, highlights/archive, incentives counters, help circles. Nothing marked launched.
