# Temple Circles design sources and decisions — v1 (8 Dec 2026)

Docs only. Source: comment 7532716370 on PR #743 ("OWNER DESIGN REQUIREMENT", no `[SUPERVISOR→CLAUDE]` label;
recorded, awaiting confirmation before code).

## Requirement
Reuse the original ChatGPT golden/maroon temple-gateway design (reference titles "Sanātana Temple Devotional
Dashboard.png" and "Telugu Temple App Interface.png": ornate gateway, pillars) together with the working temple app.
Find the real assets and owner-approved screens first; if missing, report it, never invent a replacement. Keep the golden
entrance, the functional layout and all features; add Pujari-first / events / devotee feed / pilgrimage / direct
WhatsApp entry; remove obsolete navigation obstacles. No duplicate app; a screenshot is not working code.

## Search done (8 Dec 2026)
| Where | Query | Result |
|---|---|---|
| repo files, all branches' history | names containing "Devotional", "Temple App Interface", "Telugu Temple" | **not found** |
| GitHub issues and PRs | "Devotional Dashboard", "Temple App Interface" | **not found**; "golden temple" → PR #544 |
| owner's Google Drive (connector) | titles containing "Devotional Dashboard", "Temple App Interface", "Sanātana/Sanatana Temple" | **not found** |
→ **MISSING ASSETS:** the two ChatGPT reference images. Please upload them (e.g. to `docs/sanatana/design/`) or share the
ChatGPT link; until then they are not used and nothing is invented in their place.

## Real design sources found (candidates, not confirmed as the exact approved versions)
| Source | What it shows | Status |
|---|---|---|
| PR #544 (merged 3 Dec 2026) "Sanatana home: temple doorway + three golden pillars scene (#537)" — restyled to "the owner model picture of 3 Dec 2026" | golden arch title "సనాతన", maroon arched ఆలయాలు doorway with 4 maroon tiles, golden fluted pillar with 6 coloured buttons, priest greeting card, 100-day card | screenshots `docs/evidence/537/home-412-gold.png`, `home-412-scene.png`, `home-412-model2.png`, `home-360.jpg`, `home-1024.jpg` |
| Gallery of 8 Dec (live before the rename) | "సనాతని AI" golden arch, stepped pyramid (పుణ్యక్షేత్రాలు, తీర్థయాత్రల సహాయం, మన గుడి), two golden pillars (జీవనం, జ్ఞానం), green/maroon tiles | `docs/workspace/gallery/sanatani/01-live-home.png` … `26-standin-*.png` |
| Current code (8 Dec, after "Temple Circles" rename) | four doors from `DOORS` (`src/lib/sanatana.ts`), palettes `PALETTES` (no yellow), priest image | `src/components/temple/space/space-screen.tsx` |
| PR #502 (merged; ChatGPT branch `chatgpt/temple-live-navigation`) | four shortcuts + 30 s live feed refresh on the OLD `/temple` screen (`temple-screen.tsx`) | behaviour, not a visual design |
| Old Temple Doorway `/temple` | warm marigold look | `temple-screen.tsx`, `temple-ui.tsx` |
| Posters | `public/posters/sanatana.jpg`, `public/sanatana-monogram.jpg` | bot poster / monogram |

## Design decisions (proposed; nothing changed in code)
1. **Keep the golden-gateway language** that exists in code (golden arch title, maroon doorway, golden pillars), since it
   is the closest verified match to "golden/maroon temple gateway"; adopt the ChatGPT images only once uploaded, as a
   restyle of the same screen — **no second app**.
2. Title on the arch: "Temple Circles" (owner rename 8 Dec), Telugu sub-line optional; no "AI" until a live AI feature
   is used (owner rule).
3. Inside the gateway, in this order: **పూజారి వేదిక** (first) → **ప్రత్యేక కార్యక్రమాలు** (upcoming official events) →
   మా గుడి → భక్తుల వేదిక → తీర్థయాత్రల సహాయం → సనాతని; pillars carry the secondary doors (జీవనం, జ్ఞానం).
4. Remove obstacles seen in the 8 Dec live screen: the big WhatsApp sign-in box and paste field on Home (show only when a
   protected action needs it), duplicate "Mahadev · Pujari / Admin / Refresh" chips, and the old demo card; keep Help.
5. Palette rule kept: one palette per screen, no yellow (`PALETTES`); contrast ≥ 4.5:1.
6. Before merge: screenshots at 360/412/1024 next to the PR #544 scene and (when uploaded) the ChatGPT images.
