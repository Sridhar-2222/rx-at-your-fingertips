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

## Live now (checked 7 Dec 2026, about 18:50 IST)

| Part | Live | Detail | Rollback |
| --- | --- | --- | --- |
| WhatsApp bot | **v103** (v102 + MY CHEMIST word) | smooth-responder version 163; CODE_ID v103_b64; sha 8aff3a5e…84cf; client "Tg"; bundle row 7 Dec 13:19 UTC (md5 d08280b7…7b7b) | v102: v102_b64, dff8f9b5…, "Sg" (version 162) |
| App (Lovable) | main 4c21f08 (PR #701 one loop) | Lovable deployment 77332664-c889-547a-9c1b-a4aad8e28fad, 7 Dec ~18:45 IST; bundle index-CJQSimeH.js | Previous deployment e52a8b5a-6c01-5f49-945e-6a4ed385783c (Stage 1, ~18:08 IST) |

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
| 7 Dec 2026 ~18:50 | Bot v103 live (MY CHEMIST / నా కెమిస్ట్ → signed-in /go link to /my-shops). Base 2b1fa08 rebuilt to live v102 sha exactly, so only this word is new. Row fetched by pg_net from the branch commit and md5-checked; smoke 403/200/401/403; live 403/401/403 | Bharose Health (Chemist / Patient / Distributor) session | "deploy the mychemist word" (18:46) |
| 7 Dec 2026 ~18:45 | App publish: PR #701 one loop (join + My shops open, weekly count) | Bharose Health session | "Approve G — open the loop" |
| 7 Dec 2026 ~18:08 | App publish: Stage 1 (Available / Can arrange / Not available, price, collect time) + #692 gallery + #697 | Bharose Health session | "Approve F — publish Stage 1" |
| 7 Dec 2026 ~18:02 | Bot v102 live (Business menu in chat) | Not recorded (built by Dept 02) | Not found: docs/HANDOVER.md still says "WAITING-OWNER: one approval for the coordinator to deploy". Owner to confirm |
| 7 Dec 2026 ~11:56 | Bot v101 live (work card, Business door) | Jobs session | "make bot v101" |
| 6 Dec 2026 | Bot v100 live (job doors to /work/me, /work/hire) | Jobs session | "Deploy bot V100" |
