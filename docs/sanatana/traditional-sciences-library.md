# Temple Circles knowledge & utility library: Panchangam, astronomy, palmistry, Vastu (astrology excluded) — v1 (8 Dec 2026)

Docs only (supervisor round #1 addendum, PR #743 comments 7532527690 and 7532553919). No code, no data, no deploy.
Rule for everything here: **unverified material stays unpublished**; science and tradition are labelled separately;
no daily value is ever invented — values come from a tested, deterministic calculation with the location, date and
convention shown, compared against reference panchangams before release.

## Scope decision (latest first)
- 8 Dec 2026, comment 7532553919 ("OWNER CORRECTION", posted without the channel label): **astrology (జ్యోతిష్యం)
  removed from active scope** — no horoscope, birth chart, prediction tools, navigation item, consultation category or
  new content. Recorded as EXCLUDED; existing data and code are not deleted. Keep Panchangam, scientific astronomy,
  traditional palmistry and Vastu. *Applied here as the latest instruction; awaiting the owner's/supervisor's confirmation
  because the comment had no `[SUPERVISOR→CLAUDE]` label.*
- 8 Dec 2026, comment 7532527690 (supervisor addendum): full foundational library for Panchangam, astronomy, palmistry,
  astrology and Vastu. Astrology part superseded by the line above.

## What exists today (code on `main`)
| Item | Where | State |
|---|---|---|
| Sunrise, sunset, moon phase, next full/new moon (low precision: minutes for sun, ~1 h for full/new moon; screen says "సుమారు") | `src/lib/sky.ts`, `sky.test.ts`, page `/temple/jyotisha` | LIVE |
| Statement that tithi, nakshatra and Rahu kalam are NOT shown until a scholar checks them | header of `src/lib/sky.ts` | LIVE rule |
| Consultation categories vastu, jyotisha, khagola, muhurta, panchanga | `src/lib/consultations.ts` = SQL `sc_cats()` | LIVE (0 consultants). `jyotisha` must leave active navigation (code change later) |
| Knowledge library with 5 verification statuses, released passages only | `sanatana_lib_*` (migration 20261204130000), `LibrarySearch` | LIVE, 0 released |
| Panchangam basics text | `sanatana-content.ts` (జ్ఞానం) | LIVE (fixed text) |

## Calculation libraries checked (no paid API)
| Library | Licence | Use | Verdict |
|---|---|---|---|
| `astronomy-engine` 2.1.19 (npm, Don Cross) | MIT | Sun/Moon/planet positions, rise/set, moon phases, eclipses, seasons; documented accuracy ~1 arcminute, tested against NOVAS / JPL | **Recommended** base for every number. 1.8 MB unpacked; load only on the Panchangam/astronomy screens (lazy import) |
| `suncalc` 2.1.4 | BSD-2 (in repo text) | sunrise/sunset, moon phase | Not needed if astronomy-engine is used |
| Swiss Ephemeris (`sweph` 2.10.4) | AGPL-3.0 / LGPL-3.0 or paid licence | high-precision ephemeris | **Avoid**: AGPL obligations for a hosted app; size; licence review needed |
| Own `src/lib/sky.ts` | ours | low-precision sun/moon | Keep for the current page; replace by astronomy-engine for Panchangam (tithi end times need minute accuracy) |

## Panchangam: how each value would be computed (utility, deterministic)
Inputs always shown: **date, place (lat/lng, town), time zone (IST), convention (amanta, Lahiri/Chitrapaksha ayanamsa,
day begins at local sunrise)**.
| Value | Method | Verification |
|---|---|---|
| Sunrise / sunset | astronomy-engine `SearchRiseSet`, upper limb, standard refraction | compare 30 days × 3 towns with a published panchangam (manual, no scraping) |
| Vara (weekday) | weekday at local sunrise | trivial; test |
| Tithi (1–30) + end time | (Moon λ − Sun λ) / 12°; end = time the angle crosses the next 12° multiple (root search) | reference comparison; tolerance ≤ 2 min |
| Nakshatra + end time | sidereal Moon λ / 13°20′ (Lahiri ayanamsa) | same |
| Yoga | (sidereal Sun λ + sidereal Moon λ) / 13°20′ | same |
| Karana | half-tithi (60 per lunar month, fixed + movable) | same |
| Rahu kalam, Yamagandam, Gulika | day (sunrise→sunset) split in 8; fixed part per weekday | table test per weekday |
| Durmuhurtham | day split in 15 muhurtas; fixed muhurta(s) per weekday | table test; scholar check of the table |
| Varjyam | nakshatra-specific ghati offset × nakshatra duration | **scholar must verify the offset table** before release |
| Telugu lunar month, samvatsara, paksha, Shaka year | amanta month from new moon + Sun's rashi; 60-year cycle names | fixed tables + test against known years |
| Ekadashi, Amavasya, Purnima | tithi at sunrise (with the standard viddha rules for Ekadashi) | scholar check of the rule; reference dates for 12 months |
| Festivals | per-festival rule (tithi + month + time window) | **each festival released one by one** after a scholar + reference check; until then shown from the temple's own notices only |
| Muhurtam | conventions vary by tradition and purpose | **educational only**; no "good time for you" tool; refer to consultants/Pujari |

## Topic inventory (bilingual lessons; status = draft until verified)
Columns: ID · topic (te / en) · type (U = utility calculation, E = educational lesson) · science or tradition ·
beginner lessons · source / licence candidates · verification status · reviewer.

| ID | Topic | Type | Kind | Beginner lessons | Source / licence candidates | Status | Reviewer |
|---|---|---|---|---|---|---|---|
| PA-01 | పంచాంగం పంచ అంగాలు / Five angas | U+E | tradition (calendar) | what tithi, vara, nakshatra, yoga, karana mean | own text from standard definitions; IAU/astronomy for the sky part | draft | scholar (to name) |
| PA-02 | సూర్యోదయం, సూర్యాస్తమయం / Sunrise, sunset by place | U | science | why times change with place and season | astronomy-engine (MIT) | ready to build | developer tests |
| PA-03 | రాహుకాలం, యమగండం, గుళిక / Rahu, Yama, Gulika | U+E | tradition | how the day is divided | standard weekday tables | draft | scholar |
| PA-04 | దుర్ముహూర్తం, వర్జ్యం / Durmuhurtham, Varjyam | U+E | tradition | muhurta, ghati | tables need a cited source | draft, blocked on source | scholar |
| PA-05 | తెలుగు కాలెండర్: మాసాలు, సంవత్సరాలు / Telugu calendar, lunar months, samvatsaras | U+E | tradition | amanta month, 60-year cycle | public-domain lists | draft | scholar |
| PA-06 | ఏకాదశి, పౌర్ణమి, అమావాస్య / Ekadashi, full and new moon | U+E | tradition + science | why the moon's angle sets the tithi | astronomy-engine + rule text | draft | scholar |
| PA-07 | పండుగలు / Festivals | U+E | tradition | how a festival date is fixed | per festival rule | deferred (one by one) | scholar |
| PA-08 | ముహూర్త సంప్రదాయాలు / Muhurtam conventions | E | tradition | what a muhurtam is; why it differs by tradition | own text | draft (educational only) | scholar |
| AS-01 | సౌర కుటుంబం / Solar system | E | science | planets, orbits, distances | NASA (public domain), Wikipedia CC BY-SA (attribution) | draft | science teacher |
| AS-02 | చంద్ర కళలు / Moon phases | U+E | science | why phases happen | NASA PD; `sky.ts` | LIVE (utility), lesson draft | science teacher |
| AS-03 | గ్రహణాలు / Eclipses | U+E | science | sun/moon/earth line-up; safe viewing | astronomy-engine eclipse search; NASA PD | draft | science teacher |
| AS-04 | నక్షత్రాలు, రాశి మండలాలు (ఖగోళ) / Stars and constellations | E | science | IAU constellations vs traditional nakshatras (clearly separated) | IAU (open), Stellarium data GPL (check before use) | draft | science teacher |
| AS-05 | గ్రహ గమనం, ఋతువులు / Planetary motion, seasons | E | science | axial tilt, equinox, solstice | NASA PD | draft | science teacher |
| AS-06 | భారతీయ ఖగోళ శాస్త్రం / Indian astronomy history | E | history of science | Aryabhata, Varahamihira, Surya Siddhanta (as history) | public-domain translations (rights check) | draft | historian |
| AS-07 | కాలెండర్ గణితం / Calendar maths | E | science | solar vs lunar year, adhika masa | own text | draft | science teacher |
| AS-08 | ఆకాశ పరిశీలన / Observation | E | science | naked-eye watching, light pollution | own text | draft | science teacher |
| PL-01 | హస్తరేఖలు: రేఖలు / Palmistry: main lines | E | tradition (no scientific basis) | names and traditional meanings of the lines | own drawings (no copied images); older public-domain books (rights check) | draft | tradition reviewer |
| PL-02 | పర్వతాలు, ఆకారాలు, వేళ్ళు / Mounts, hand shapes, fingers | E | tradition | glossary with drawings | same | draft | tradition reviewer |
| PL-03 | హస్తరేఖ పదకోశం / Glossary and learning path | E | tradition | 10 short lessons | same | draft | tradition reviewer |
| PL-rule | Never: lifespan, health, disease, death, guaranteed future, paid remedies | — | — | shown on every palmistry page | — | rule | — |
| VA-01 | దిక్కులు / Directions | E | tradition + science (compass) | eight directions; compass use | own text | draft | Vastu consultant |
| VA-02 | ఇంటి నమూనా, గదులు / Layout and rooms | E | tradition | traditional room placements | own drawings | draft | Vastu consultant |
| VA-03 | ఆచారాలు / Customs (gruhapravesham etc.) | E | tradition | what is done and why | own text | draft | Vastu consultant + Pujari |
| VA-rule | "For structure, safety and permits follow a licensed engineer and local rules" on every Vastu page | — | science vs tradition | — | — | rule | — |
| AST-X | జ్యోతిష్యం: rashis, nakshatras (astrological), navagrahas, bhavas, lagna, charts, dasha, gochara | — | — | — | — | **EXCLUDED 8 Dec 2026** (comment 7532553919); not published, not deleted | — |

## Bounded implementation slices (proposed; each on its own branch, ₹0, no DB change unless marked)
1. **S1 Sunrise/sunset + Rahu/Yamagandam/Gulika for a chosen town** — astronomy-engine (lazy), pure `panchanga.ts`
   with tests (weekday tables, 3 towns × 30 days reference values typed in by hand from a published panchangam),
   screen labelled "లెక్క: సూర్యోదయం–సూర్యాస్తమయం ఆధారంగా · IST · <town>". Unpublished behind a flag until checked.
2. **S2 Tithi, nakshatra, yoga, karana with end times** — same module, ayanamsa constant documented; 12 months of
   reference comparisons in tests; tolerance 2 min. Flag stays off until a scholar signs the comparison sheet.
3. **S3 Astronomy lessons AS-01…AS-08** as fixed bilingual text with NASA public-domain facts (no images until licence
   checked). Science label.
4. **S4 Palmistry and Vastu beginner lessons** as fixed text + own simple SVG drawings, with the PL-rule / VA-rule
   banners; kept in the existing library flow (status "draft" → reviewer → release). Needs a reviewer name.
5. **S5 Remove astrology from active navigation** (consultations category hidden, `/temple/jyotisha` renamed to the
   astronomy page; data kept) — code change, only after the exclusion is confirmed.
6. Deferred: Varjyam table, festivals engine, muhurtam tools (scholar first).

## Open needs (owner)
Named Panchangam scholar; reviewer for palmistry/Vastu lessons; confirmation of the astrology exclusion; which reference
panchangam the owner trusts for comparisons (e.g. TTD or a Telangana temple panchangam) — values are typed in by hand,
never scraped.
