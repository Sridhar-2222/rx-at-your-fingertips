# RX·Villa style — the design standard for new screens

Owner, 13 Dec 2026: **"Use these screens, colours, letter, layout for designs."**
Reference screens (owner's phone, RX·Villa Stockroom): `docs/design/rx-villa/`
- `01-orders-home.jpg` — workspace home: title, main button, 4 number cards, filter pills, search
- `02-orders-empty.jpg` — empty state
- `03-new-shortage-list.jpg` — "give us the whole shortage": photo / camera / voice / type, then product rows
- `04-business-profile.jpg` — profile: "I am a" choice cards, labelled inputs

Every NEW screen (and every screen we rebuild, starting with the Shortage list, HANDOVER task 13) follows this page.
Existing screens are changed only when the owner asks for that screen. Not applied to the live app yet.

**Exception, owner 13 Dec 2026: "This bharose app for health employment is good as it is."**
BharoSearch Health Jobs (Karimnagar hospital & pharmacy jobs: home with "ఉద్యోగం కావాలి / సిబ్బంది కావాలి" cards,
"నేను ఇప్పుడు సిద్ధంగా ఉన్నాను", urgent shifts, member card PA-xxx, join form) keeps its OWN look:
light cream page, teal-green primary, brown "I need staff" accent, Telugu-first, emoji role cards.
Do NOT restyle it to RX·Villa. Change it only when the owner asks for a specific change.

## Colours (read from the screenshots)
| token | value | use |
|---|---|---|
| `page` | `#101828` | page background (deep navy, faint dot grid) |
| `card` | `#13213a` | cards, inputs, tab bar |
| `line` | `#284060` | card / input borders (1 px), header divider |
| `text` | `#f1f5f9` | titles, values |
| `muted` | `#94a3b8` | body text, placeholders, labels |
| `mint` | `#88e8a8` | main action, selected tab/pill, selected card border, "all / done" numbers |
| `on-mint` | `#0b1a14` | text on mint buttons |
| `amber` | `#f0c868` | drafts / waiting numbers |
| `sky` | `#88c0f8` | "with distributor" / in-progress numbers |
| `coral` | `#e88070` | pending / shortfall numbers, warnings |
| `mint-tint` | `#203a47` | background of a selected choice card |

One accent only (mint) for actions. Amber / sky / coral are for NUMBERS and status, never for buttons.

## Letters
- Body and titles: **Manrope** (already the app's body font), with **Noto Sans Telugu** for Telugu.
  - Page title: 34–36 px, weight 700, tight (letter-spacing −0.01em).
  - Card title: 22 px, 700. Body: 16–17 px, 400–500, `muted`.
- Small labels above titles, cards and inputs: **UPPERCASE, 12–13 px, weight 600, letter-spacing 0.2em, `muted`**
  (e.g. `CHEMIST WORKSPACE`, `DRAFTS TO SEND`, `MEDICAL / PHARMACY NAME *`). Telugu labels: same size, no uppercase, spacing 0.05em.
- Numbers on cards: **JetBrains Mono** (dotted zero), 40–44 px, coloured by meaning.

## Layout
- Phone first, 16–20 px side padding, one column; 2-column grid only for number cards.
- **Header**: logo tile (rounded square, mint icon on dark green) + product name (bold) with a spaced small sub-name
  (`STOCKROOM`); on the right a pill with the shop / person name. 1 px divider below.
- **Section start**: small spaced label, then the page title, then ONE mint pill button (`+ New shortage list`).
- **Cards**: radius 20 px, 1 px `line` border, `card` fill, 24 px padding; label on top, big number below.
- **Filter pills**: one rounded bar; selected = mint pill with dark text, others muted text.
- **Search**: full-width, 1 px border, search icon left, placeholder names what can be searched.
- **Empty state**: dashed-border box, line icon, bold one-line title, one muted sentence, one mint button.
- **Input area**: dashed mint border box for "give us everything" (photo, camera, voice, type) — buttons are pills:
  the primary one filled mint, the others outlined.
- **Choice cards** ("I am a"): two side by side; selected = mint 2 px border + `mint-tint` fill; the other dimmed.
  Under them one muted line saying what it means ("Account type is fixed after setup").
- **Bottom tab bar**: 4 tabs, line icon + label, selected = mint; a sticky action bar above it when a form has a
  count + main action (`0 products` · `Forward shortage`).
- Buttons ≥ 48 px tall, radius full (pill). Inputs 56 px tall, radius 12 px.

## Rules carried over from earlier owner decisions
- Telugu first where the screen is for Telugu users; one action per screen; no screen for things chat can do.
- No "Made with …" badges or third-party branding on our screens.
- Dark theme is the default for these work screens (owner's choice by example); text contrast ≥ 4.5:1.
