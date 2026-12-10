# Full-screen WhatsApp pages (Flows) — Bharose AI

WhatsApp Flows open as a full page inside the chat (boxes, choices, a Submit button) and close back into it.
All words come from the message's `flow_action_payload.data`, so one flow serves Telugu and English.
Same account and helper as the Temple pages (WABA 1587466106402736, +91 78424 49808; `temple-whatsapp-router`).

| Page | Flow name | id (DRAFT) | Opened by | Answer token → bot |
|---|---|---|---|---|
| Job seeker card | bharose_job_profile | 2139632049991155 | HEALTH JOBS / RESUME / Jobs menu 1 | `hj:profile` → hjres.ts (summary, 1 = yes, then proof) |
| Post a job | bharose_job_post | 1715438009924033 | POST JOB / Jobs menu 3 | `wj:post` → wajobs.ts (draft, 1 Post / 2 Cancel) |
| Kids' game | bharose_kids_play | 1291094836560562 | 🧩 Riddle / 🔢 Maths in KIDS | `kids:r:<i>` / `kids:m:<i>` → kids.ts (checked like a typed answer) |
| Circle post | bharose_circle_post | 1860553054949175 | ✍️ Post in CIRCLES | `ic:post` → circles.ts (words + video link) |
| Ask to join a class | bharose_class_ask | 1752493739791406 | 🙋 Ask to join in CLASSES | `lt:ask:<post id>` → classes.ts |
| Teacher card | bharose_teach_card | 2133945481328121 | TEACH (first time) / TEACH CARD | `lt:card` → classes.ts |
| Shop hours | bharose_shop_hours | (not created on Meta yet) | SHOP HOURS / షాప్ సమయాలు | `sh:hours` → shophoursbot.ts (regular hours = owner/admin, closed/open now = any member; via wa_set_shop_hours / wa_set_shop_now) |

- Build JSON: `node build.mjs` → `bharose_*.json` (all six created on Meta with 0 validation errors, 1 Dec 2026).
- The bot (v52) reads `public.temple_flows` (name → flow_id, `enabled`; names temple_* / bharose_* / auto_*). A page is
  offered only when its row is enabled; otherwise (and on any lookup error) the typed chat steps run, and they always
  keep working next to a page. Answers are routed by token straight to their module and checked like typed answers.
- Admin calls run from SQL through `temple-whatsapp-router` (v5 accepts temple_* and bharose_* names); the Vault holds
  the key, so nothing secret is typed. Pattern (see temple-doorway repo flows/sql.mjs): `{"op":"publish","flow_id":"…"}`.

## Status (1 Dec 2026)
- All six are DRAFT. **Publishing is blocked by Meta**: 139000 / 4233020 "Blocked by Integrity" — the phone number's
  display name ("Rx Fingertip") is not approved (name_status AVAILABLE_WITHOUT_REVIEW, can_send_message LIMITED).
  The owner submits the display name for review in WhatsApp Manager → Phone numbers.
- After approval: publish each id with op `publish`, then
  `update temple_flows set enabled = true where name like 'bharose_%';` (off again = `enabled = false`, ≤1 minute).
- A published flow cannot be edited; a change means a new flow (create → publish → update its row's flow_id).
