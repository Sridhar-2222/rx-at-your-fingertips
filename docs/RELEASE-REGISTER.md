# Release register — the one record of what is live

Every session writes here **before** it builds a bot version or a migration, and again when it goes live.
The owner's approval is needed for every production deployment, migration and publish.

## Rules

1. **Reserve first.** Before building a bot version, add a "reserved" line with the next free number and your
   lane. Two sessions never build the same number.
2. **Build on what is live.** Check this file, `select id, updated_at from bot_code_store order by updated_at desc`
   and the live loader (get_edge_function smooth-responder) before building. If they disagree, stop and fix this
   file first.
3. **One deployer.** Only the coordinator deploys the bot, unless the owner directly orders a session to.
4. **Record live state the same hour**: version, Edge Function version, code id, sha, client name, rollback.
5. **Repo loader file follows live.** `whatsapp/smooth-responder-v36/loader/index.js` must carry the live
   constants within one PR after a deploy.

## Live now (checked 7 Dec 2026, about 18:30 IST)

| Part | Live | Detail | Rollback |
| --- | --- | --- | --- |
| WhatsApp bot | **v102** (Dept 02 Business menu) | smooth-responder version 162; CODE_ID v102_b64; sha dff8f9b5…; client "Sg"; bundle row 7 Dec 12:32 UTC | v101: v101_b64, 8f0cb7e5…, "lg" (version 161) |
| App (Lovable) | Published 7 Dec 2026 ~18:50 IST from main 4c21f08 (includes #702, #703, #701) | Deployment 716a7f2a-6b6e-5fd1-b387-7ec6e92ccc0b; checked live: sign-in page code carries the masked PIN bar | Previous deployment in Lovable |

## Conflicts found (7 Dec 2026)

- `whatsapp/smooth-responder-v36/loader/index.js` on main still describes **v101**, but **v102** is live.
- v102 adds khata, open orders and catalogue to the chat Business menu. The owner's later decision the same day
  says Business is for additional sales, not administration (docs/requirements/APPROVED.md §6). The next bot
  release should replace it, with the owner's approval.

## Lanes (owner, 7 Dec 2026)

| Lane | Owns |
| --- | --- |
| Coordinator (సూత్రధారి) | Bot deploys, this register |
| Chemist / Patient / Distributor session | Bharose pharma |
| Business AI — Department 02 | Business operations, voice AI for businesses |
| Sanatani session | సనాతని AI |
| Jobs / architecture session | Jobs, Employers, purpose sheets, participant registry |

## History (newest first)

| Date (IST) | What | Who | Approved by owner |
| --- | --- | --- | --- |
| 7 Dec 2026 ~18:50 | App published: masked PIN bar and admin gate (#703), patients join their chemist (#701, owner "Approve G") | Jobs / architecture session | "publish" |
| 7 Dec 2026 ~18:02 | Bot v102 live (Business menu in chat) | Not recorded (built by Dept 02) | Not found: docs/HANDOVER.md still says "WAITING-OWNER: one approval for the coordinator to deploy". Owner to confirm |
| 7 Dec 2026 ~11:56 | Bot v101 live (work card, Business door) | Jobs session | "make bot v101" |
| 6 Dec 2026 | Bot v100 live (job doors to /work/me, /work/hire) | Jobs session | "Deploy bot V100" |
