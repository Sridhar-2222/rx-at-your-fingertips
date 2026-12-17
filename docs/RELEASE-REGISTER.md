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

## Live: migration 20261217114251_one_pin_signin (Claude, chemist-ai-data-base channel, 17 Dec 2026): owner "Put it live". One PIN sign-in steps 1 to 3 (check_own_pin, wa_go_peek, wa_pin_check_user, WhatsApp number -> account phone + trigger wa_links_set_phone). Rolled-back live dry run first (all checks passed, nothing kept), then applied; ledger 20261217114251. Checked: functions present, anon cannot run check_own_pin, signed-in users cannot run wa_go_peek, trigger on, 2 of 3 WhatsApp numbers now on their accounts (the third number already belongs to another account, left alone). App: branch claude/one-pin-signin merged to main and published. Rollback in the file header.

## Live: migrations 20261217170000_temple_kb_sec16 + 20261217170100_temple_kb_sec16_seed (CLAUDE Temple session, 17 Dec 2026): SEC-16 Sanatani Yatra Sahayak / Kshetra Packages 1.1-phase2 — 8 new tables (circuits, travel, start plans, route segments, waters, rituals, services, phrases), 112 rows linked to existing temple_kb places/groups (0 new places, 0 existing rows changed), public read via temple_kb_pack only. Branch claude/sec16-kshetra-packages. Owner final approval 17 Dec 2026 ("Yes, merge and publish"); applied with ledger rows; checked live: 112 rows, 281 places unchanged, Kedarnath 3 circuits, Puri not shown in Sapta Puri, anon cannot read tables. Rollback in the file header.

## Live: migration 20261212235500_temple_knowledge_public (CLAUDE Temple-only session, 12 Dec 2026): owner "అన్నీ పబ్లిష్ చేసేసాయి, అన్నీ లైవ్ చేసేసాయి" (no review needed). Dropped the hidden-until-verified checks; 281 places, 44 lists, 49 topics now public, all still unverified and marked "సమీక్షలో" on screen. Applied with ledger row; checked as anon (Karimnagar list = 8 places). Rollback in the file header.

## Live: migrations 20261212233000_temple_knowledge + 20261212233100_temple_knowledge_seed (CLAUDE Temple-only session, 12 Dec 2026). Owner "Yes, please go ahead" in chat, 12 Dec 2026, 23:09 IST. Schema applied in one all-or-nothing statement, 7 function md5s equal to the repo file; seed loaded in packed parts, row fingerprints (places, groups, members, topics, place_topics, library works/sources/passages/categories) equal to a local run of the repo files; ledger rows 20261212233000 and 20261212233100. Live counts: 281 places, 44 lists, 332 memberships, 49 topics, 26 links, 48 works + 21 sources + 48 verses (status collected); verified 0, public 0. Checked as anon: tables closed, nothing staged public, Ma Gudi feed answers. App PR #800 merged (70630e06) and published earlier. Long texts (summaries, provenance, 117 knowledge notes) stay in supabase/pending/20261212233200_temple_knowledge_seed_texts.sql, NOT applied. Rollback: header of 20261212233000.

## Reserved: bot v113 (X session, 11 Dec 2026): v112 + PR #773 fixes only (source = v112 commit d57ab47b + #773 patch; no shop-hours code). Row v113_b64 sha (of the decoded code) 225976a2…f9fc, client "Xg", md5 0e0fea39799df7728d71f70bebc9a204. Rollback v112 = v112_b64 (sha c67a8a24…82ad), v111 = version 171. Owner "deploy." in chat 11 Dec 2026. LIVE 11 Dec 2026 = smooth-responder version 175 (first deploy, version 173, pinned the hash of the compressed bytes by mistake and failed to boot; rolled back to v112 as version 174 within a minute, then redeployed correctly). Endpoint checks 403/401. Not yet checked on a phone.

## Reserved: bot v112 (X session, 11 Dec 2026): v111 + fast entry (PR #766 commits + #770 fixes; no shop-hours code): Hi/0/Menu answered by the role list before legacy steps, Temple tap opens /temple/space at once, role log fire-and-forget, button "Temple తెరవండి". Row v112_b64 sha c67a8a24…82ad, client "Xg", md5 d0b3db4c5acc4897f6ba219c15b46e0c. Rollback v111 = smooth-responder version 171 (v111_b64, sha 70b435c5…3b53). Owner OK in chat 11 Dec 2026. Becomes "live" when deployed.

## Reserved: bot v111 (X session, 10 Dec 2026): v110 + remaining "Sanatana AI screen" texts changed to "Temple". Row v111_b64 sha 70b435c5…6b53, client "Xg", md5 abd4108cf2f1f137fca174b19813acb1. Rollback v110 = smooth-responder version 170 (v110_b64, sha 94a1acc5…b33a). App: /go page no longer redirects used/expired links to /work. Becomes "live" when deployed.

## Reserved: bot v110 (X session, 10 Dec 2026): v109 + name shortened to "Temple" (Hi row, button, app Home title). Row v110_b64 sha 94a1acc5…b33a, client "Xg", md5 97fb7961c689c22808c5f3254f6a3cdc. Rollback v109 = version 169 (v109_b64, sha e60a680e…3ee2). Becomes "live" when deployed.

## Reserved: bot v109 (X session, 10 Dec 2026): v108 + Temple AI entry text only; App main 11de44b published (Lovable deployment 091d8e3b-2571-5dfc-bead-a2937f1e92c7). Row v109_b64 sha e60a680e…3ee2, client "Xg". Becomes "live" below when deployed.

## Live now (bot checked 10 Dec 2026, about 10:40 IST)

| Part | Live | Detail | Rollback |
| --- | --- | --- | --- |
| WhatsApp bot | **v108** (v107 + Hi opens the list of every role; deployed by the Coordinator session 10 Dec 2026 ~10:40 IST on the owner's order "Now I am making you a coordinator. Go ahead, do everything required") | smooth-responder version 168; CODE_ID v108_b64; sha d14cc1ff…66fb; client "Xg"; row loaded by pg_net from commit 343c38f raw file, md5 19d91185… checked; live 403/401/403 | v107: v107_b64, 4eb628d4…6f7a, "bg" (version 167) |
| App (Lovable) | main 4c21f08 (PR #701 one loop; also carries SX batch 4 #700, BX #697, docs #702, security #703) | Lovable deployment 77332664-c889-547a-9c1b-a4aad8e28fad, 7 Dec ~18:45 IST, published right after c8eb7a2d (main 1321508c); live bundle index-CJQSimeH.js checked 18:55 IST. Same commit published again ~18:50 IST as deployment 716a7f2a (Jobs / architecture session, owner "publish"); masked PIN bar checked live | Previous deployment c8eb7a2d (SX session) |

## Conflicts found (7 Dec 2026)

- `whatsapp/smooth-responder-v36/loader/index.js` described **v101** while **v102** was live. Fixed in #703 (record only).
- v102 adds khata, open orders and catalogue to the chat Business menu. The owner's later decision the same day
  says Business is for additional sales, not administration (docs/requirements/APPROVED.md §6). Owner, 7 Dec 2026
  19:04 IST: v102 approved; its khata menu is to be replaced in the next Business bot release (queued below).

## Queued (approved, not built)

| Item | Approved | Notes |
| --- | --- | --- |
| Every Hi-list role button sends a signed-in /go link (PIN screen follows), MOCK replies with a link to /work/me?p=A3.1 | 7 Dec 2026, owner "Send all role links with sign-in to the Coordinator" | Spec: docs/handover/COORDINATOR-ROLE-LINKS.md. Migration 20261208054413_wa_go_role_screens LIVE 8 Dec 2026 for /jobzone, /screens, /circles, /temple/space |
| **Universal Hi button (was "v104 reserved"; v104 was taken by My chemist, 7 Dec)** (Jobs & Employers session, 8 Dec 2026): universal Hi entry — Hi (any number, new or existing, any saved role) sends ONE native cta_url button "భరోసే AI తెరవండి" → signed-in /go link to /work (Bharose AI home); no raw link in the text; link failure → same button opens public /work. /go with a used/expired/bad code now opens /work instead of a dead end | 8 Dec 2026, owner "Universal WhatsApp entry correction" | SUPERSEDED for the Hi reply by the role-list change below; its /go fallback (old links open /work) and /work in wa_go_path_ok stay live. Built on branch claude/global-design-all-roles-iemewc on top of live v103 source. Migration and app publish DONE 8 Dec 2026; only the bot deploy remains. Deno 397/397, bun 1811/1811. Coordinator deploys; then test from a brand-new number |
| **Proposed for the next bot version** (🟩 Bharose Health, branch claude/bot-shop-status, built on the live v108 source): the My chemist reply shows each joined shop's open/closed status above the link ("Mega Pharmacy: 🟢 Open now · closes 10:30 pm"); needs migration 20261210120000_wa_shop_hours (wa_my_shops_hours, service role only; NOT applied). Without the migration the reply is unchanged. Deno 415/415, bun 1965/1965, SQL 6 new | Owner 10 Dec 2026: "make this … also through WhatsApp bot" | Coordinator numbers and deploys; apply the migration first |
| **v108 LIVE 10 Dec 2026** (Coordinator — owner made this session coordinator, 10 Dec 2026 10:17 IST "Now I am making you a coordinator. Go ahead, do everything required"): live v107 source (PR #719 branch, X1 Business door) + main up to 2eba586 (PR #751 Hi → list of every role; universal-entry source cac81e9 whose Hi reply is now replaced; Rx Desk a434da7; Temple groups bot code dc86276 — its migration 20261209120000 is NOT applied, so group words answer with an error line until it is) | 10 Dec 2026 | Branch claude/bot-v108. Deno 412/412; local smoke 403/200/401/403. CODE_ID v108_b64, CODE_SHA256 d14cc1ff…66fb, CLIENT_NAME "Xg", b64 241,728 chars md5 19d91185…12f5 |
| Replace the v102 chat Business menu's khata (and orders) with offer posting | 7 Dec 2026 19:04 IST, "replace its khata menu next" | Needs offer posting built first (registry gap G1); reserve a version number here before building |
| **LIVE** migration 20261208060648_temple_groups (was reserved as 20261208120000) (Temple Circles groups: temple, devotee, pilgrimage and Pujari groups; posts, reports, trip-day location) | Owner 8 Dec 2026: "create space for postings … pilgrimage groups, temple groups, devotees and pujari group", then "Open groups, location yes, build all four" | Sanatani session (🟤 SX), branch claude/sx-temple-groups; LIVE 8 Dec 2026 on owner "Yes, go ahead" after a rolled-back live dry run (11/11); ledger 20261208060648 |
| **LIVE** migration 20261210013608_temple_groups_bot (reserved as 20261209120000) + bot module tgroups.ts (Temple Circles groups inside the WhatsApp bot: my groups, read, post, Pujari approve, start a devotee group, YATRA code join, organiser accept, trip-day location; free replies only, no pushed alerts) | Owner 9 Dec 2026: "Yes, build it and open a PR" after the bot demo | Sanatani session (🟤 SX), branch claude/sx-temple-groups-bot; PR #749 merged; migration LIVE 10 Dec 2026 on owner "Merge PR #749 and apply the groups migration" (rolled-back live trial first, grants verified); tgroups.ts LIVE in bot v108 (coordinator, 10 Dec 2026, after the migration) — the coordinator numbers and deploys the next bot version |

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
| 8 Dec 2026 ~21:15 IST | Publish (Lovable deployment 2ebf5d86) of main at 54d26b6: merged #711, #723 (records), #730 Bharose Medicine install app (manifest, icons, install button first on /my-shops), #732 shop open/closed status screens. Checked live: /apps/medicine.webmanifest 200 with the Telugu name, /icons/medicine-192.png 200 image/png | Bharose Health (🟩) | "publish" + "Merge all 4 and publish" |
| 8 Dec 2026 ~11:38 IST | Migration shop_hours (repo file 20261208060825, ledger 20261208060825): shop open/closed status, table shop_hours + set_shop_hours / set_shop_now / get_shop_hours / my_shops_hours; additive, rolled-back live dry run first (stranger refused, anon nothing); rollback lines in the file header. Verified: RLS on, no table grants for anon/authenticated, 4 functions SECURITY DEFINER, authenticated only, 0 rows. App screens are in PR #732 (not published) | Bharose Health (🟩) | "Apply shop hours migration" |
| 8 Dec 2026 ~11:30 IST | Migration wa_go_role_screens LIVE (ledger 20261208054413; rolled-back dry run first; verified /work allowed, unknown path refused, anon cannot execute) + app published (Lovable deployment c8f301ae, main b55aa7e, PR #731): /go with a used/expired/bad code opens /work. Checked live: /go/x and an unknown code both open /work (భరోసే AI). Bot v104 (Hi → native button) NOT deployed — Coordinator | Jobs & Employers session | "apply the migration and publish" |
| 8 Dec 2026 ~08:58 IST | Published (Lovable deployment 8a500938) main 306161a: PR #724 Sanatani AI Pujari at the centre (devotee circle screens, open pages /temple/yatra and /temple/jyotisha, bug fixes B2 B3 B4 B7 B8 B9 B10 B11) + PR #725 docs. Checked live: /temple/yatra, /temple/jyotisha, /temple/space render | Sanatani session (🟤 SX) | "Apply the migration, merge and publish" |
| 8 Dec 2026 ~08:45 IST | Migration temple_pujari_circle (repo file 20261208031325, ledger 20261208031325): Pujari's devotee circle, table temple_space_circle + temple_space_circle_public / temple_space_circle_do; additive, rolled-back dry run first; rollback lines in the file header. Verified: RLS on, no table grants for anon/authenticated, count works | Sanatani session (🟤 SX) | "Apply the migration, merge and publish" |
| 7 Dec 2026 ~23:15 | **Bot v107 DEPLOYED** (smooth-responder version 167; not yet phone-verified; first reserved as v105 at ~20:00 on its branch; that number was then used by the VOICE TEST release) — X1 safety correction: Business door = one link; v102 chat menu (catalogue, orders, khata) retired; old biz.* buttons and waiting catalogue steps get the link. Rebuilt on live v106 source (branch claude/bot-v105-biz-door, commit 4e48e6d); keeps VOICE TEST. CODE_ID v107_b64, sha 4eb628d4…6f7a, client "bg"; live 403/401/401. Rollback v106 (v106_b64, 59fb50ea…, "Lg", version 166) | 🟣 Dept 02 | "Approve V105" 23:09 IST + "deploy v107." 23:29 IST |
| 7 Dec 2026 ~23:10 | Bot v106 live: VOICE TEST clip now an Indian accent (Kannada eSpeak voice reading the sentence in Kannada letters; media at pinned commit bd85b2a, SHA-256 e3c3993e…). Owner heard v105 at 22:58 (text + audio delivered and read). Deno 403; smoke 403/200/401/403; live 403/401/403 | Bharose Health session | "Change it to indian accent" → "Use indian voice" (23:00) |
| 7 Dec 2026 ~23:05 | Bot v105 live: VOICE TEST / వాయిస్ టెస్ట్ sends one fixed voice clip (Hi Karn ×10, offline eSpeak, repo media at pinned commit 00767f9, SHA-256 checked, uploaded to Meta as audio/ogg). Base 5df4dd2 rebuilt to live v104 exactly; Deno 403; smoke 403/200/401/403; live 403/401/403 | Bharose Health session | "Play an whatsapp audio through BOT" → "Just test it now" → "అప్పుడు వాయిస్ టెస్ట్" (22:53) |
| 7 Dec 2026 ~21:45 | Migration 20261207161554_wa_pin LIVE (PIN sign-in) + app publish (mock interview in app, PIN) | Jobs & Employers session | "Apply the migration, merge and publish" |
| 7 Dec 2026 ~19:32 | Bot v104 live: 💊 My chemist row on the Hi list (Hi → 0 → row), "Hi my chemist", MY CHEMIST with end marks. Built from main e03af09 = v103 source + this only; Deno 398 incl. full-handler row tap; smoke 403/200/401/403; live 403/401/403 | Bharose Health session | "approve bot v104" (19:31), after the owner's phone test sent Hi and found no button |
| 7 Dec 2026 ~18:50 | Bot v103 live (MY CHEMIST / నా కెమిస్ట్ → signed-in /go link to /my-shops). Base 2b1fa08 rebuilt to live v102 sha exactly, so only this word is new. Row fetched by pg_net from the branch commit and md5-checked; smoke 403/200/401/403; live 403/401/403 | Bharose Health (Chemist / Patient / Distributor) session | "deploy the mychemist word" (18:46) |
| 7 Dec 2026 ~18:45 | App publish: PR #701 one loop (join + My shops open, weekly count) | Bharose Health session | "Approve G — open the loop" |
| 7 Dec 2026 ~18:50 | App published again (deployment 716a7f2a, same main 4c21f08): masked PIN bar and admin gate (#703), patients join their chemist (#701, owner "Approve G") | Jobs / architecture session | "publish" |
| 7 Dec 2026 ~18:45 | App published (deployment c8eb7a2d), carries SX batch 4 and BX self-service | Sanatani session (🟤 SX) | "You decide and make changes accordingly" (after "Apply బ్యాచ్3 / Publish") |
| 7 Dec 2026 ~18:32 | Migration temple_home_sponsors (repo file 20261207160000, ledger 20261207130227): temple home boxes, delegates, sponsorship box; additive, dry run first; rollback lines in the file header | Sanatani session (🟤 SX) | "You decide and make changes accordingly" |
| 7 Dec 2026 ~18:08 | App publish: Stage 1 (Available / Can arrange / Not available, price, collect time) + #692 gallery + #697 | Bharose Health session | "Approve F — publish Stage 1" |
| 7 Dec 2026 ~18:02 | Bot v102 live (Business menu in chat) | Not recorded (built by Dept 02) | Approved after the fact, 7 Dec 2026 19:04 IST: "approve v102 replace its khata menu next" |
| 7 Dec 2026 ~17:52 | Migration temple_updates_repeats (repo file 20261207140000, ledger 20261207122229) + publish 5d1b5103 | Sanatani session (🟤 SX) | "Apply బ్యాచ్3 / Publish" |
| 7 Dec 2026 ~11:56 | Bot v101 live (work card, Business door) | Jobs session | "make bot v101" |
| 6 Dec 2026 | Bot v100 live (job doors to /work/me, /work/hire) | Jobs session | "Deploy bot V100" |

## Live: bot v118 (12 Dec 2026): v117 fun circles fixes + workers ("నాకు పని కావాలి" / "I want work" / "मुझे काम चाहिए" open the work flow directly; typed "నేను ఈరోజు పనికి రెడీగా ఉన్నాను" / "ఈరోజు పని వద్దు"; 💼 job-seeker row removed, its taps and door open the work flow). Built on the v116 source WITHOUT shop-hours code (v117 carried it). Owner "Yes, PR789 merge, V118 deploy, PR787 merge, website publish, remove work / me". Row v118_b64 (248,852 chars, md5 8efb4dfdf2afbac7e47fe04b1d4c59b8), decoded sha 174385ecbdd3e3b16eafe10256169050043328d94258d323871828b957946839, client Dw; smooth-responder version 180; probes 403/401/403. Rollback: v117 (sha 60918926…66d4, client o_).

## Live: bot v117 (12 Dec 2026): v116 + fun circles fixes (JOIN falls through for shop codes, Hi offer before role list, "circle reels/comedy/bhakti/dance/photos/food/travel"). Owner "publish bot deploy v117". Row v117_b64 (252,700 chars, md5 f9f4c8cf831af4a467b1065efee76d5c), decoded sha 60918926275e5e036969776a6d121be08f2e511d7081e0fbfdc104b637a866d4, client o_; smooth-responder version 179; probes 403/401/403. Rollback: v116 (sha 4f2b5b13…94df, client Iw). Seed migration fun_circles_seed applied 12 Dec.

## Live: bot v116 (12 Dec 2026): v115 + నాకు పని కావాలి (tap-only daily-work sign-up in chat, Hi row 👷; PR #787). Migration 20261212120000_pani_workers applied 12 Dec 2026 (RLS on, service-role functions only, checked). Built on the live v115 source; shop-hours and chatflow code on main NOT in it. Row v116_b64 (248,084 chars, md5 5915981cada2bef570bf4c7638978c55), decoded sha 4f2b5b13…94df, client "Iw". LIVE = smooth-responder version 178 (owner "Yes" to put it live behind the Hi menu). Endpoint checks 403/401/403. Not yet checked on a phone. Rollback v115 = v115_b64 (sha 465ffdf8…f163, "rw", version 177).
## Live: bot v115 (12 Dec 2026): v114 + old Hi-list button fixes (PR #782). Row v115_b64 (md5 608c91a7…), sha 465ffdf8…f163, client "rw", version 177. Rollback v114.
## Live: bot v114 (12 Dec 2026): v113 + fun circles (JOIN code, INVITE number, Hi offer, NO INVITES; PR #783 + migration 20261212100000, applied 12 Dec 2026). Built on the v113 source: the shop-hours and chatflow code on main is NOT in it. Row v114_b64 (243,752 chars, md5 3bc24629e22565670d9c59edade258b2), decoded sha b823ce23…acc42, client "nw". LIVE = smooth-responder version 176 (owner "publish bot v114"). Endpoint checks 403/401/403. Not yet checked on a phone. Rollback v113 = v113_b64 (sha 225976a2…f9fc, "Xg").
