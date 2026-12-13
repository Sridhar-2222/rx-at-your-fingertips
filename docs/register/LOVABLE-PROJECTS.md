# Lovable projects — register and archive library (13 Dec 2026)

Owner instruction (13 Dec 2026, "PROJECT CLEANUP & ARCHIVE MANAGEMENT"): inspect all 26 Lovable projects, keep one
authoritative project per product, move outdated ones to an **Archive — Old App Link Library** folder, delete nothing,
disconnect no database, and point every session at the current projects only.

Workspace `dc492ee5cab7418b50d5` (owner login). Editor link of any project: `https://lovable.dev/projects/<id>`.
Preview link: `https://id-preview--<id>.lovable.app`. Source code of every project stays in Lovable's own git history
(nothing deleted, so nothing is lost). Moving a project into a folder does **not** unpublish it or change its database.

## Rule for every session and supervisor (Claude, ChatGPT/Codex, Manus, Lovable)
- Build only in the **ACTIVE** projects below. One product = one project.
- Never edit, remix, publish or send Lovable messages to an **ARCHIVED** project. Its live link may keep working; leave it.
- Before using a project not listed as ACTIVE, ask the owner.

## ACTIVE — authoritative project per product (8)
| Product | Lovable project | ID | Live address | Code | Depends on / linked from |
| --- | --- | --- | --- | --- | --- |
| Rx Fingertip — main app (chemist Rx Desk, distributor, patient, temple, jobs, seva, vault, role apps) | Rx Fingertip | f3e49536-7326-4203-921e-1eb222f08bb1 | https://rx-fingertip.lovable.app | Sridhar-2222/rx-at-your-fingertips (main) | Supabase fsftbvchnifshndssowe; WhatsApp bot v119 (21 links); push timer `rxf-push-reminders`; all role-app manifests (docs/role-apps.md) |
| Bharose AI Store (Vault) standalone | Fingertip Vault app v3 | 452e4dc9-bf6f-4abe-a79e-3ae8a30f3383 | https://fingertip-vault.lovable.app | remix of the main repo, **NOT synced: last code 29 Nov** | Same database; Supabase Auth redirect `https://fingertip-vault.lovable.app/**`; the bot only accepts it as an own host (chatonly.ts OWN_HOSTS), it sends no one there. See execution chain below |
| Karimnagar Auto — village autos, 108/102 | Karimnagar Auto | 829e4280-a103-4599-8954-be481ce2a1f4 | https://karimnagar-auto.lovable.app | Sridhar-2222/karimnagar-auto | Same database; WhatsApp bot v119 (`kajoin.ts` KA_APP); START-HERE |
| Health Jobs (Karimnagar) | Karimnagar Health Connect | 7fdd0872-8b65-4b19-a56f-02eb179d3592 | https://karimnagar-health-connect.lovable.app | (Lovable only) | WhatsApp bot v119 default `HJ_APP_URL` in handler.ts. Main app also has /jobzone — merge is a later owner decision |
| Rx Fingertip Care — dose & diet (ChatGPT lane) | Dose And Diet Companion | 35674430-10c5-46f5-967f-885fcb4bcf13 | published | rx-fingertip-care | Same PIN gate planned (HANDOVER task 12) |
| Star Circles (reel/link circles) | Star Circle Reel Club | e9d00dd2-699d-4bff-9145-c98e95fc3057 | published | (Lovable only) | Created 11 Dec, not linked from main app |
| Bharose Website Studio | Bharose Website Studio | 3b7c0a05-2e45-42b0-8b1b-91c40740bf07 | published | (Lovable only) | Created 9 Dec, not linked from main app |
| Bharose Business OS | Bharose Business OS | 140cac04-2cbe-45e5-81a4-ce5aab5cd847 | not published | (Lovable only) | Created 13 Dec. Note: Business planning in docs/projects is FROZEN |

## OWNER TO CONFIRM — kept where they are until the owner says (3)
| Project | ID | Published | Why not archived yet |
| --- | --- | --- | --- |
| Temple Doorway Darshan Circle | 0ece176e-f32d-47bb-abbf-6c5be45cbd62 | yes | Temple Circles now lives in the main app (/temple/space). Not linked from code or bot, but it is live and was used for darshan links; owner confirms if any shared links are still in use |
| Pocketkeeper Insight Hub | ecce95b3-0489-40c6-9719-4bcf53c3d3a4 | yes | Oldest project (Sep). Main app keeps an unused constant `POCKETKEEPER_URL` (src/lib/vault-hub.ts), shown on no screen. May still receive WhatsApp data; owner confirms |
| Sai Stock (4SAI Stock Manager) | d825006e-f0d5-4934-856c-7c8c452d66d0 | yes | Its database zpbpacxsmztxtgnvigto is PAUSED (HANDOVER task 8); owner decides restore or archive |

## ARCHIVE — Old App Link Library (15, confirmed outdated)
None of these is linked from the main app's code or from the live WhatsApp bot (v119), checked 13 Dec 2026 on main `d37b4ad5`.
| Project | ID | Published | Kind | Replaced by |
| --- | --- | --- | --- | --- |
| Fingertip Vault (fingertip-vault-old) | 8d284332-c12f-4b29-96a5-47d9a0c6f90c | yes | duplicate | Fingertip Vault app v3 (HANDOVER 30 Nov: "owner may delete") |
| Fingertip Vault app (fingertip-vault-prev) | 54586ca4-f9ed-4bd5-9377-9aa3b9299b25 | yes | duplicate | Fingertip Vault app v3 |
| Fingertip 1 Patient | 19108a98-72a0-4269-9b39-6b5f6306fb5f | yes | role copy (29 Nov) | Rx Fingertip role screens |
| Fingertip 2 Chemist | 82504fde-350e-478b-a7f9-88e3067a8ce3 | yes | role copy (29 Nov) | Rx Fingertip /rx-desk |
| Fingertip 3 Distributor | f5c6dcd3-21c9-4a54-afa9-86ba6db2d972 | no | role copy | Rx Fingertip |
| Fingertip 4 Doctor Clinic | b8e5c65a-c225-4569-81ce-32084d6862a4 | no | role copy | Rx Fingertip |
| Fingertip 5 Hospital | 12cfe6b9-b78c-4941-b96a-76c7f1867b40 | no | role copy | Rx Fingertip |
| Fingertip 6 Other Business | d3e77f10-dd57-41ac-9438-c1ca57051faf | no | role copy | Rx Fingertip |
| Fingertip 7 Hospital Ambulance | e50cf9cc-76c7-4a6f-a81c-6e90a1c40204 | no | role copy | Karimnagar Auto (108/102) |
| Fingertip 8 Seva | 47e9f88a-c1ae-4791-9f40-45b7ba9fc9e6 | no | role copy | Rx Fingertip /seva |
| Fingertip 9 Jobs | 1654c2a5-81e7-4c63-9257-a26b5f78651e | no | role copy | Rx Fingertip /jobzone, Karimnagar Health Connect |
| CareChain Connect | debd4e2b-c21a-442b-b2da-431fb9cad719 | no | experiment (synthetic demo data) | Rx Fingertip |
| CareFlow Finance | bad9fcee-5c17-4672-a9ad-5a544c70885a | no | experiment (hospital finance) | — |
| Chemist Clip Circle | b0de5013-6ca5-4e31-b9d5-26744f10573c | no | experiment (distributor clips) | docs/CLIPS.md in main repo |
| Prompt Flow Studio | 39947d70-2875-437f-872c-355ca5355540 | no | experiment (prompt pipelines) | — |

Published archive copies (Vault old/prev, Fingertip 1 Patient, Fingertip 2 Chemist) stay live so that any old link a
person saved still opens. Unpublishing them is a separate owner decision.

## Chemist App — current structure (GitHub main `d37b4ad5`, 13 Dec 2026)
- Lives inside **Rx Fingertip** (not a separate project). Home `/rx-desk` (buttons: Patient Connect, shop stock,
  stock records, purchase invoice, shortages, patient orders, talk). `RX_DESK_OPEN = true`, `BOT_ONLY = true`
  (src/lib/bot-only.ts): Rx Desk, /talk and chemist screens open; /learn and /doctors stay WhatsApp-only.
- 24 Rx Desk routes `src/routes/_authenticated/rx-desk*.tsx`; quadrant entries in `src/lib/chemist-quadrants.ts`
  (walk-in, reach-out, stock-now, stock-in, income, spend, my-tools + my-network on one page). My tools grouped into
  4 sections (PR #805, `src/lib/my-tools-groups.ts`).
- Chemist screens: orders, patient-orders, shortages (to be rebuilt fresh — HANDOVER task 13, waiting), simple,
  stock-book/import/moves/records/report/review, expiry-register, today, purchase-invoice, rx-reading, photo-*.
- Android wrapper `android-rx-desk/` (Capacitor, `com.rxfingertip.rxdesk`), APK from the GitHub workflow.

## Execution chain check (13 Dec 2026, ~10:00 UTC)
| Link in the chain | Found | Verdict |
| --- | --- | --- |
| GitHub main | `e8a68399` (#806) | source of truth |
| Lovable "Rx Fingertip" latest commit | `e8a68399` (list_edits) | **in sync with main** |
| Live https://rx-fingertip.lovable.app | serves code of `adf1119d` (#804, 12 Dec 18:31 UTC): has the Temple "సమీక్షలో" text, lacks #805 My tools groups | **one app change behind** (#805 not published yet). Not an old version |
| Live https://fingertip-vault.lovable.app | separate remix project, last edit 29 Nov | **stale 2 weeks**; main app /vault is current. Owner: keep (and re-sync) or archive |
| Lovable drafts on "Rx Fingertip" | 2 open drafts from 18 Nov ("Feature checks index", "Refresh feature checks index") | old; never merge them. Owner may reject |
| Live WhatsApp bot | edge function smooth-responder v191 = loader; runs code `v129_b64` from table `bot_code_store` (12 Dec 17:20 UTC) | **repo has bundles only up to v119** (whatsapp/smooth-responder-v36/bundle). v120–v129 were deployed from source not stored as bundles on main. Source on main sends people only to rx-fingertip.lovable.app, plus Karimnagar Auto (kajoin.ts), Health Connect (`HJ_APP_URL` default) and the hotel app `fingertip-easy-hotel.sridharrenukunta91.chatgpt.site` (bot.ts, ChatGPT-hosted). No archived project is linked |
| Other WhatsApp functions | ride-whatsapp v22, temple-whatsapp-router v10, temple-card v6, pilot-access v45 (retired, 410) | no app links to old projects |
| Android Rx Desk app | capacitor `server.url` = https://rx-fingertip.lovable.app/rx-desk | follows the live site |
| Browser cache / service worker | public/sw.js: pages always from network, only hashed /assets/ files cached, old caches deleted on update | **cannot show old screens while online**; offline shows an offline page |
| GitHub branches | 674 branches on origin; Lovable builds only from main | old branches are harmless unless a session works on one: always branch from latest main |

## Remaining work
1. **Owner:** create the folder "Archive — Old App Link Library" in Lovable (the Lovable connector has no
   create-folder action) and drag any one archive project into it. A session then moves the other 14 with one call.
2. **Owner:** decide the 3 "owner to confirm" projects.
3. Later: move bot `HJ_APP_URL` to the main app /jobzone if Health Jobs is merged; drop the unused
   `POCKETKEEPER_URL` once Pocketkeeper is decided.
4. Optional, owner decision: unpublish the 4 published archive copies.
5. Publish the main project so live = main (#805).
6. Bot: every deploy must also commit its bundle (vNNN.js/.b64) to main, so GitHub holds what is live (now v129 live, v119 in repo).
7. Decide fingertip-vault.lovable.app (stale since 29 Nov): archive, or re-sync it from main.
8. Optional: reject the 2 old Lovable drafts from 18 Nov.
