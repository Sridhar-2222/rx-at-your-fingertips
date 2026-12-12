// smooth-responder bootstrap (hardened). Loads the bot bundle from public.bot_code_store
// and runs it ONLY if its SHA-256 matches the hash pinned below, so a changed row can
// never run as the bot. To switch versions: change CODE_ID, CODE_SHA256 and CLIENT_NAME
// together and redeploy this file.
// v119 = v118 + workers: "ఏం పని?" always first (5 taps; other work by voice), 👷 first Hi row, then one /work/me details page (phone, name, area, location; migration 20261212150000_pani_worker_page applied 12 Dec). Owner "Yes, make v119 live" 12 Dec 2026. Rollback to v118: CODE_ID "v118_b64", CODE_SHA256 "174385ecbdd3e3b16eafe10256169050043328d94258d323871828b957946839", CLIENT_NAME "Dw" (version 180).
// v118 = v117 fun circles fixes + workers: "నాకు పని కావాలి" / "I want work" / "मुझे काम चाहिए" open the work flow directly; "నేను ఈరోజు పనికి రెడీగా ఉన్నాను" and "ఈరోజు పని వద్దు" typed; old 💼 job-seeker row removed (its taps and the job-seeker door open the work flow). Built on the v116 source without shop-hours code (v117 had it). Owner OK 12 Dec 2026. Rollback to v117: CODE_ID "v117_b64", CODE_SHA256 "60918926275e5e036969776a6d121be08f2e511d7081e0fbfdc104b637a866d4", CLIENT_NAME "o_" (version 179).
// v117 = v116 + fun circles fixes: JOIN falls through for shop codes, Hi offer before role list, "circle reels|comedy|bhakti|dance|photos|food|travel". Rollback to v116: CODE_ID "v116_b64", CODE_SHA256 4f2b5b138f7061687aa624367e862ab6ffd2302e21a98cd2bf25d9322e4e94df, CLIENT_NAME "Iw".
// v116 = v115 + నాకు పని కావాలి: tap-only daily-work sign-up in chat (pani.ts, Hi row 👷; migration 20261212120000_pani_workers applied 12 Dec 2026). Owner "Yes" to put it live behind the Hi menu, 12 Dec 2026 (smooth-responder version 178). No shop-hours code. Rollback to v115: CODE_ID "v115_b64", CODE_SHA256 "465ffdf833e0bf977c74f2063f99e8aa044f754a441b1036cf7d75d96cfff163", CLIENT_NAME "rw" (version 177).
// v115 = v114 + old Hi-list button fixes (My Papers, Language), toOuts, type-only fixes (PR #782). Owner "deploy v115." 12 Dec 2026 (version 177). Rollback to v114: CODE_ID "v114_b64", CODE_SHA256 "b823ce234c3353b10566a09ec36317f88236f00b44d59ebae4c95718d88acc42", CLIENT_NAME "nw" (version 176).
// v114 = v113 + fun circles: JOIN <code>, INVITE <number> (saved only, nothing sent), Hi offer, NO INVITES (PR #783; migration 20261212100000 applied 12 Dec 2026). Built on the v113 source, so the shop-hours and chatflow code now on main is NOT in it. Owner "publish bot v114" 12 Dec 2026. Rollback to v113: CODE_ID "v113_b64", CODE_SHA256 "225976a272fe90749634ed93613ef5d8c8f59a400cd5a03dafb93b7f2ccbf9fc", CLIENT_NAME "Xg".
// v113 = v112 + fix: role-log catch used an undefined log (would crash the Temple tap); Temple lookups bounded 1.5 s (PR #773). Owner "deploy." 11 Dec 2026. Rollback to v112: CODE_ID "v112_b64", CODE_SHA256 "c67a8a24915000758eab94b4be7f28a019f3e20f2593c0cb00c842b68fc882ad", CLIENT_NAME "Xg".
// v112 = v111 + fast entry (PR #766 + #770): Hi/0/Menu answered by the role list before the legacy service steps; Temple tap opens /temple/space at once (registered members keep their signed link; role log never delays it); button "Temple తెరవండి". Owner OK to deploy in chat 11 Dec 2026. Rollback to v111: CODE_ID "v111_b64", CODE_SHA256 "70b435c55b60b527fb0d9bbaecf5c42c54665372dd4d8f1a28e9e7179bd46b53", CLIENT_NAME "Xg" (smooth-responder version 171).
// v111 = v110 with the last "Sanatana AI screen" button/label texts changed to "Temple" (owner 10 Dec 2026 chat "Go ahead"). Rollback to v110: CODE_ID "v110_b64", CODE_SHA256 "94a1acc5d9bde7074c07e06317295cbd5258223be127912dcd543f6ace89b33a", CLIENT_NAME "Xg".
// v110 = v109 with the name shortened to "Temple" (Hi row "🛕 Temple", button "Temple తెరవండి"; old words Temple AI / Temple Circles still work). Owner 10 Dec 2026 in chat. Rollback to v109: CODE_ID "v109_b64", CODE_SHA256 "e60a680ea145f24695a2630a70a4af6d8c7c282b15468318c46ce09d9d3b3ee2", CLIENT_NAME "Xg".
// v109 = v108 + Temple AI entry text (Hi row "Temple AI", four-subject message, one "Temple AI తెరవండి" button to /temple/space; "Hi Temple Circles / Temple AI"). Owner 10 Dec 2026 in chat. Rollback to v108: CODE_ID "v108_b64", CODE_SHA256 "d14cc1ffd021a04418f37fd48751411fb28c02180845fb5f978d5ef2eb0266fb", CLIENT_NAME "Xg".
// v108 = v107 + Hi opens the list of every role (owner 10 Dec 2026, PR #751; coordinator deploy). Rollback to v107: CODE_ID "v107_b64", CODE_SHA256 "4eb628d4537b21fc5beaaf3dfccac6d2174b91a43803602abd883629899c6f7a", CLIENT_NAME "bg".
// v107 = v106 + X1 safety correction: the Business door is ONE signed-in link; v102 chat menu (catalogue, orders, khata) retired (owner "deploy v107.", 23:29 IST). Rollback to v106: CODE_ID "v106_b64", CODE_SHA256 "59fb50ea…", CLIENT_NAME "Lg".
// v106 = v105 with the VOICE TEST clip in an Indian accent (owner "Use indian voice", 23:00 IST). Rollback to v105: CODE_ID "v105_b64", CODE_SHA256 "d82ba283…", CLIENT_NAME "Lg".
// v105 = v104 + VOICE TEST / వాయిస్ టెస్ట్ → one fixed voice clip (owner 7 Dec 22:53 IST). Rollback to v104: CODE_ID "v104_b64", CODE_SHA256 "e82a4e87…", CLIENT_NAME "Tg".
// v104 = v103 + 💊 My chemist row on the Hi list (Hi → 0 → row; "Hi my chemist" too) and MY CHEMIST with end marks ("My chemist.").
//   Owner phone test 7 Dec 19:21 IST sent "Hi" and found no button. Rollback to v103: CODE_ID "v103_b64", CODE_SHA256 "8aff3a5e…", CLIENT_NAME "Tg".
// v103 = v102 + MY CHEMIST / నా కెమిస్ట్ → one signed-in /go link to /my-shops (issue #682 one loop; owner "Approve G", then
//   "deploy the mychemist word", 7 Dec 2026 18:46 IST). Rollback to v102: CODE_ID "v102_b64", CODE_SHA256 "dff8f9b5…", CLIENT_NAME "Sg".
// v102 = v101 + Business menu in chat (Dept 02): today's numbers, Business Home button, catalogue by photo, open orders by code + ready,
//   khata today, share link. LIVE as smooth-responder version 162 (found live 7 Dec 2026; this file recorded only after the fact,
//   see docs/RELEASE-REGISTER.md). Rollback to v101: CODE_ID "v101_b64", CODE_SHA256 "8f0cb7e5…", CLIENT_NAME "lg".
// v101 = v100 + the work card: Hi / JOBS / FEST show one poster (public /posters/work-fest.jpg) with 3 buttons — Jobs, Employers,
//   Business; the Business door sends one signed-in /go link to /business-app; Hi list gains 🏪 Business and the owner's names.
//   Rollback to v100: CODE_ID "v100_b64", CODE_SHA256 "adc1aafc…", CLIENT_NAME "ig".
// v100 = v99 + job doors send one signed-in /go link to /work/me or /work/hire (jobLink), mock interview: speech score + clean sector menu (#639, #655),
//   File Bank → Bharose Store bot texts (#647, #660). Rollback to v99: CODE_ID "v99_b64", CODE_SHA256 "bceda78f…", CLIENT_NAME "eg".
// v99 = v98 + Vault/Store renamed File Bank / ఫైల్ బ్యాంక్ in bot text (issue #640). Rollback to v98: CODE_ID "v98_b64", CODE_SHA256 "948ac68a…", CLIENT_NAME "eg".
// v98 = v97 + a "మాట్లాడండి" button to /talk/<word> after the BIZ welcome. Rollback to v97: CODE_ID "v97_b64", CODE_SHA256 "abed5578…", CLIENT_NAME "eg".
// v53b = v53 + AUTO / Hi send a large 1080x1350 auto poster (image link, whatsapp/flows/auto-poster-big.jpg) with the
//   where-to question as caption, until the full-screen page can be published. LIVE as version 114.
// v52 = v51c + full-screen WhatsApp pages for jobs and activities (owner, 1 Dec 2026: "full screen for jobs and activities … whole
//   screen"): job seeker card (HEALTH JOBS), Post a job, Kids' riddle / counting with tap answers, Circle post, Ask to join a
//   class, Teacher card. Flows bharose_* (DRAFT; Meta blocks publishing until the display name is approved); switch rows in
//   temple_flows start OFF, so nothing changes in chat until they are published and switched on. Built with bun build.
// v51c = v51b + the decorated-page link (/temple?d=<token>) always goes with the Temple card (page published 1 Dec 2026).
// v51b = v51 + full-screen auto booking page (owner, 1 Dec 2026: "a completely different experience … A full screen option"):
//   AUTO / a returning passenger's Hi send the WhatsApp Flow auto_book (poster, "ఎక్కడికి వెళ్ళాలి?", one button) when temple_flows
//   has an enabled auto_book row; the answer (token auto:book) books like a typed place. LIVE as version 110, switch OFF:
//   Meta refuses to publish any Flow on this account yet (139000 "Blocked by Integrity").
// v51 = v50b + Temple Doorway "Decorate & share": event menu 🎨 → look, border, up to 3 of 20 slokas, own lines,
//   occasion, family names, what to show (WhatsApp screen temple_decor when switched on, else chat lists) → up to 5 photos
//   (private bucket temple-media) → card picture by link (temple-card Edge Function) + forwardable caption. Needs migration
//   temple_decor (20261201031816, applied). Full-page link only with Edge secret TEMPLE_PAGE_ON=1.
// v50b = v50 + driver WhatsApp screens Telugu only, clean pattern (owner, 1 Dec 2026: "Telugu only", "Use these clean letter
//   pattern for WhatsApp bot replies"): drivers.ts + circle.ts Telugu whatever the number's language; offer / accept / arrived /
//   PIN / done one short bubble each with one- or two-word buttons, no emoji. LIVE as smooth-responder version 108.
// v50 = v48 (live) + v49 (Back in Kids' Corner and Youth Circles, other session) + Job Zone poster as the home screen
//   (image header on the buttons message) + button ids without spaces (🔍 Find jobs "JOB_LIST", 📄 My papers "MY_PAPERS").
// v49 = v48 + ⬅️ Back in Kids' Corner and Youth Circles (owner, 1 Dec 2026: "same that you did to app, for kids / youth"):
//   Kids: every game screen has ⏭️ Another + ⬅️ Back; BACK / వెనక్కి (and 0 inside riddle/drawing) = games menu; 0 stays a
//   maths answer. Circles: ⬅️ My circle on Wall, empty wall, Top 5 and the Post prompt; BACK while posting cancels the post.
//   Built with bun build (esbuild not reachable offline). No migration.
// v48 = v47 + Temple Doorway WhatsApp screens (Flows): sign-up (name + role), add temple (deity, timings, festivals,
//   about; location after), live darshan (title, temple, YouTube link, who can see), family pooja (date + time) and
//   blessing open as forms inside WhatsApp; answers come back as nfm_reply. temple_flows (server-only) switches each
//   screen on; without it the typed steps run as before. Needs migration temple_flows (20261201023255, applied).
// v47 = v46 + 🚀 Job Zone (jobzone.ts): JOBS / menu 9 home, job card picture for Status (no phone number), 6 real WhatsApp
//   stickers, status lines, interview-tip cards, 30-sec video intro, HIRE HJ-n → Ask to talk (numbers only on the seeker's YES).
//   Needs migration job_zone + bot_assets rows (applied 1 Dec 2026).
// v46 = v45 + Temple Doorway screen: 🖥️ Temple screen button (one-time /temple?c= link, temple_web_link_svc), chat-only
//        filter keeps /temple links, temple_outbox (screen blessings / praying / live now) sent on the wake-up path.
//        Needs migration temple_screen (20261130141821, applied).
// v45 = v44 + Circles live inside the Bharose AI Store (MY STORE / VAULT → 📄 My papers · 🎉 Circles), signed
//   "Bharose AI Store · Circles", no jobs inside Circles (no 💼 button, evening jobs message and its cron removed),
//   welcome menu: Circles under the Store line. Needs migration ic_store_no_jobs (applied 30 Nov 2026).
// v44 = v43 + Temple Doorway in chat (temple.ts): TEMPLE / TD- invite codes → language, name, Watcher/Uploader →
//        live darshan (YouTube), temple videos, friends' visits, family poojas, praying now, blessings, temple location
//        pins, manage events (go live tells joiners). Needs migration temple_doorway (20261130130745, applied).
// v43 = v42 + Learn & Teach in chat (classes.ts): CLASSES / KIDS CLASSES → list → Ask to join → name → share number? →
//        teacher told; TEACH → card (kind, subjects, town, children's promise, share number?) → Announce / Requests
//        (Accept → numbers each side chose to share) / My classes (REMOVE CLASS n). Needs migration learn_teach_bot.
// v42 = v41 + playful Circles: photos and own video clips on the wall, daily 🎯 challenge per circle, ❤️🔥😂👏 reactions,
//   ✨ sparks, 🔥 streak, 🌟 star of yesterday, 🏆 TOP 5, 🔔 new-post / reaction pings inside the free window (MUTE / UNMUTE).
// v41 = v40 + Interest Circles evening jobs: 7 PM India (cron rxf-ic-daily-jobs → ic_jobs_kick_svc), only circle members whose last
//        message was under 23 hours ago (free window), once a day, STOP JOBS / START JOBS. Needs migration ic_daily_jobs.
// v40 = v39 + Interest Circles for everyone (circles.ts): CIRCLES → WhatsApp list of 8 youth circles (jobs by trade, Spoken
//        English, Karimnagar Youth, Fun & Talent) → nickname → Wall / Post (words, voice notes, video links; 48 h) / Jobs / Who,
//        REPORT n (3 hide), TALK name (links only after YES). Needs migration interest_circles (applied 30 Nov 2026).
// v39 = v38 + shorter passenger messages (autos.ts): one line each, PIN on its own line, quick-reply list no longer
//        printed (1–5 still work), "Send location" asked in one line. No database change.
// v38 = v37 + Kids' Corner (kids.ts): KIDS / PLAY / ఆటలు → parent consent (1/2) → nickname → riddles, maths, drawing ideas,
//        hosts' recorded shows (KIDS SHOW <title>); no AI; children's photos/voice never downloaded, kept or forwarded;
//        10 plays a day; DELETE KIDS removes everything. Needs migration kids_corner (applied 30 Nov 2026).
// v37 = v36d + Stand Circle for auto drivers (circle.ts): STAND → I'm here / Who's here / Stand wall (voice notes kept as
//        audio, 24 h), SHOUT name words, TALK name (chat links only after YES), GROUP (stand WhatsApp group link).
//        Needs migration stand_circle (applied 30 Nov 2026).
// v36d = v36c + passenger home: a number that has booked before gets "Where do you want to go?" on Hi, and a place
//        in its own words (typed or by voice note) books at once; 0 shows all services.
// v36c = v36b + one-line auto with ANY place ("auto to busstand", "రేకుర్తి కి ఆటో"): straight to "Send location".
// v36b = v36 + any destination for autos (owner phone test, 30 Nov 2026: "Destinations are limited"): a typed or spoken place
//        not in the 6 common places is taken in the person's own words; pickup anywhere by "Send location".
// v36 = v35 chat only (owner, 30 Nov 2026: only what WhatsApp can do stays; medicine work stays away): role menu rows are
//        chat words, HOSPITALS <district> in chat (care.ts), no reply opens a page (chatonly.ts cuts any own-page link).
// v35 = v34 + the chemist / distributor desk in chat (chemist.ts): TODAY, MONEY, DUES, STAFF (ADD), GST told as counts
//        and money only (no medicine or patient names); numbers open that page signed in. Needs migration wa_chemist_desk.
// v34 = v33 + role menus (rolemenu.ts): front-desk roles 1–6 open a WhatsApp list of that role's Fingertip Vault screens;
//        each row sends a one-time signed-in /go link (wa_go_create). Patients get the WhatsApp account on the tap;
//        business roles are offered LINK or "New account" (never made silently). The bot greets as "Bharose AI",
//        the Vault is "Bharose AI Store", and no reply says "app" (owner, 29 Nov 2026).
// v33 = v32 + shop menu items 3–6 with the shop's REAL figures and worker login codes (ADD / REMOVE n) in item 5 (real.ts);
//        real data needs the owner code AND a linked owner/admin account; item 3 keeps the marked sample until GST bills are posted.
// v32 = v31 + shop menu items 3–6 answer with clearly marked SAMPLE figures; 7 = real GST due dates (sample.ts).
// v31 = v29e + shop owner menu re-written (bizmenu.ts): items 1, 2, 8 send a one-time SIGNED-IN link
//        (wa_go_create → /go/<code>, 10 minutes, owner only for now); Telugu first.
// v30 = owner menu on WhatsApp for shops: login by business name + code (wa_biz_login),
//        8-item menu, items 1, 2, 8 link to app pages, items 3-7 "coming soon".
// v29e = job categories: 8 headers (hospital, qualified, skilled, driving, daily work, crafts, arts, sports) → 8 jobs each
//        → education → experience → details → proof → HJ-n; employers POST JOB with the same lists.
// v29d = one number, many roles: the menu opened last wins (a "1" in the Jobs menu is not "I'm coming" to a passenger).
// v55 = v54 + Temple Doorway Pujari page (PUJARI in WhatsApp, /temple?p=1; migration 20261201121000_temple_pujari).
// v97 = v96 + standard topic words (Telugu plurals, availability, fee words) + callback request (name, address, number; one owner alert). Rollback to v96: CODE_ID "v96_b64", CODE_SHA256 "669fb4f0a1b906d3a8fb5040b4dc160da08f56dc5a51b24311abf8b44454a43c", CLIENT_NAME "Zf".
// v96 = v95 + industry codes CH / HOS / HO <name>. Rollback to v95: CODE_ID "v95_b64", CODE_SHA256 "ccb559fb291d60e475d20fc10cc25b783834428c5db177099bfb3b685a52d4b5", CLIENT_NAME "Gf".
// v95 = v94 + job words leave a business chat + bharose_voice_health switch (OFF). Rollback to v94: CODE_ID "v94_b64", CODE_SHA256 "eb5e801d0061c1ee3cd41944646137dd8e2044d7865092f18b3877b54cefdbe9", CLIENT_NAME "Gf".
// v94 = v92 + employer door opens the app page (v93) + BIZ <word> <question> in one message, hospital welcome asks to type. Rollback to v92: CODE_ID "v92_b64", CODE_SHA256 "2bac77057671b4936363fe775905eaeec4f1984d56a6125decc29055ab7b3589", CLIENT_NAME "zf".
// v92 = v91 + plain job words (ఉద్యోగం కావాలి / ఉద్యోగం ఇవ్వాలి, both languages on the card), job seeker sees 4 jobs first, options-first Job Zone home (no "job card not made" line), English/తెలుగు button. Rollback to v91: CODE_ID "v91_b64", CODE_SHA256 "fc9a4bcc0545281f8e825c945645fe2cc098a14dfadf9dbe4e0d51851edc6ab3", CLIENT_NAME "zf".
// v91 = v89 + EDIT RESUME (secret 30-minute link to /resume-edit), the "Make my card" button works (taps arrive as interactive), MOCK also by Practice / Interview / ప్రాక్టీస్, empty salary hidden in job lists. Rollback to v89: CODE_ID "v89_b64", CODE_SHA256 "5e6a3f8240f3db726183a98a3306af50fedcb535df375665eb22aa5b3a0656b5", CLIENT_NAME "Jf".
// v89 = v88 + role posters (Chemist, Sanatana, Youth, Jobs pictures on the role screen buttons) + MOCK interview in chat (mock.ts: sector questions, rule-based score and feedback, friend link). Rollback to v88: CODE_ID "v88_b64", CODE_SHA256 "6226da92e275871f2dd978d8a83c630379bab8143759ae4c747d473147c27056", CLIENT_NAME "Af".
// v88 = v86 + Chemist AI (v87 work) + Hi welcome without the Bharose AI name + no Circles button in the employer menu. Rollback to v86: CODE_ID "v86_b64", CODE_SHA256 "d00556cc7aad1a80ad79db19506d27e35cf749ea372f6678447bd7accd5287f8", CLIENT_NAME "yf".
// v86 = v85 + typed chemist words: CHEMIST keeps its chat menu and adds the Rx Desk button; RX / RX DESK send the button alone. Rollback to v85: CODE_ID "v85_b64", CODE_SHA256 "c2adb58b76910032b35d214af4debdbc4163ada8c02f1d3ed588c1b3deb4d353", CLIENT_NAME "wf".
// v85 = v84 + Hi lists a sixth role, Chemist / shop, whose tap sends a button to the Rx Desk (/rx-desk). Rollback to v84: CODE_ID "v84_b64", CODE_SHA256 "cfcb2fd7869f6c7f1e49838944701877f29d27bba4935408d4529cc36e533a4c", CLIENT_NAME "wf".
// v84 = v83 + Bharosa Universal Voice AI (business knowledge, multi-turn voice, leads, staff reports, optional audio replies), all behind OFF switches in temple_flows. Rollback to v83: CODE_ID "v83_b64", CODE_SHA256 "08ee0a7cd6e204ab251ff72ed51d1e53198c395416b5fe4d43b9dccb133fdbb7", CLIENT_NAME "fh".
// v82 = v81 + Hi lists only Sanatana AI, Job seeker, Employer, Circles, Pujari; TEMPLE/గుడి open the Sanatana AI screen. Rollback to v81: CODE_ID "v81_b64", CODE_SHA256 "e247fa63c4161fb1c4af25e83d3df46ed18ff06cf2d98543898b3828f96ff018", CLIENT_NAME "hh".
// v81 = v80 + the auto service is paused (RTA permission pending): AUTO/DRIVER words, Hi list and buttons no longer open it. Rollback to v80: CODE_ID "v80_b64", CODE_SHA256 "f35d28db6e78d31e8db371dd8a754ba46c4b5510e8d4f233fb11af1a2344d57c", CLIENT_NAME "dh".
// v80 = v79 + brand/service words (Bharose AI, Bhakthula sthalam, Games…) are never an auto destination; Bhakthula sthalam opens Sanatana AI; the Temple screen button opens Sanatana AI. Rollback to v79: CODE_ID "v79_b64", CODE_SHA256 "c119543ff2e2294277f9923a1dbd5734daf0e69a344d3c3ae15a1c804f00fa0c", CLIENT_NAME "dh".
// v79 = v78 + Games, Fun, ఆటలు, ఆనంద వేదిక open Ananda Vedika (/ananda) with a one-time link. Rollback to v78: CODE_ID "v78_b64", CODE_SHA256 "a6832c98c1222cfdc8f6f28f713958c96c166df4f51e5f7f0333bb7b150d139a", CLIENT_NAME "ch".
// v78 = v77 + భక్తులు opens the same one Sanatana AI link as సనాతన. Rollback to v77: CODE_ID "v77_b64", CODE_SHA256 "9f7d58284e8011e8a318804c63ea75fd54256a4de69c2847fb4c894caa426572", CLIENT_NAME "ch".
// v58 = v57 + Pujari first page is the About page. Rollback to v57: CODE_ID "v57_b64", CODE_SHA256 "fc7d0a9aaaacdca7ac8f7e56b1006b4bebb62330cf97f0d406790ba4ce67f375", CLIENT_NAME "Tm".
// v57 = v55b + v56-voice + v56-temple. Rollback to v55b: CODE_ID "v55b_b64", CODE_SHA256 "b4928060c7ca1d4b7346540e8139c01dc5495dd5a5248bbca45a1a8606671f1d", CLIENT_NAME "xm".
// v55b = v55 + faster voice notes (gemini-3.5-flash first, 12 s per try). LIVE as version 118.
// Rollback to v55: CODE_ID "v55_b64", CODE_SHA256 "d143700a53386ee43a285e4022674d714590b5556edba9209e093021aa817ee9", CLIENT_NAME "xm".
// Rollback to v54: CODE_ID "v54_b64", CODE_SHA256 "a6fbd99e96dfef610d284c2257e3e79aaea3a0a7206293e6d5bdaf60b6eeb240", CLIENT_NAME "sm".
// v54 = v53c + driver screen: SCREEN button (వర్డ్ "స్క్రీన్") sends a one-time 10-minute link to /driver (drv_web_* functions).
// Rollback to v53c: CODE_ID "v53c_b64", CODE_SHA256 "8b916352e1c72ea13035ae32c9b0890063ad854ee6eedc1f387c62cbbbf609e2", CLIENT_NAME "im".
// v53c = v53b + poster renamed Auto AI; POSTER_URL follows main. Was live as version 115.
// Rollback to v53b: CODE_ID "v53b_b64", CODE_SHA256 "7746676033af90335fd358c5ed5dc06d3ce71c9159fe6420d11a99fe727d52c7", CLIENT_NAME "im".
// Rollback to v53 (live before v53b): CODE_ID "v53_b64", CODE_SHA256 "823c0d9dbf61db68c5e164db12915eb3cae5116056caa34e979637f653d9ad45", CLIENT_NAME "om".
// Rollback to v51c: CODE_ID "v51c_b64", CODE_SHA256 "8c687e4ecc66e5b0e03fd6642a8d387d03a64f1c8199fba055b036bb3d6e6a19", CLIENT_NAME "Mp".
// Rollback to v51b: CODE_ID "v51b_b64", CODE_SHA256 "229752028563ebca7539d84d091e34eb4d7a27cfe251b2e2788cadbf9fd3da39", CLIENT_NAME "Mp".
// Rollback to v51 (live before v51b): CODE_ID "v51_b64", CODE_SHA256 "b956ddf8a24619dc609315f2d92232434081115e83b235b408b0507545aa6818", CLIENT_NAME "Dp".
// Rollback to v50b: CODE_ID "v50b_b64", CODE_SHA256 "bd83651cdfcdcf266d2b9af1f15d110b81d2001b3ca2cb4ab81de44d19c1eee6", CLIENT_NAME "ep".
// Rollback to v50 (live before v50b): CODE_ID "v50_b64", CODE_SHA256 "10440228a4e4fbbbc08ec18415d9f57bb8331ae87c0ef945cdda1f2341011e37", CLIENT_NAME "Qd".
// Rollback to v48 (live before v50): CODE_ID "v48_b64", CODE_SHA256 "f6ec0fba6b83a183571796a596a92f38bedbfd35f7c58e69d60393ccef6cee33", CLIENT_NAME "zd".
// Rollback to v46: CODE_ID "v46_b64", CODE_SHA256 "72a039852124ae4b1f805474f4b2d4cf3a376a015328ab9a1e7af793e22d69df", CLIENT_NAME "Vl".
// Rollback to v48: CODE_ID "v48_b64", CODE_SHA256 "f6ec0fba6b83a183571796a596a92f38bedbfd35f7c58e69d60393ccef6cee33", CLIENT_NAME "zd".
// Rollback to v47: CODE_ID "v47_b64", CODE_SHA256 "b7cd71d4348ac9f45288f6684a1ec9eeccd28a35d8771e1d015db4ef2a4de801", CLIENT_NAME "Id".
// Rollback to v45: CODE_ID "v45_b64", CODE_SHA256 "369032ed94938be0d6b1bfe7564a9be00bca9877851863d945d2f1b1fbf948bc", CLIENT_NAME "Gl".
// Rollback to v44: CODE_ID "v44_b64", CODE_SHA256 "e94818c9c8c3dd101e8e40893e1088eece50d13c9668b4e8ce015167ca064069", CLIENT_NAME "Gl".
// Rollback to v43: CODE_ID "v43_b64", CODE_SHA256 "2d3ad8f4b4e2bf66b264b0f90c2952d934599cf5c59846acf87935af645a15dc", CLIENT_NAME "Zc".
// Rollback to v42: CODE_ID "v42_b64", CODE_SHA256 "12a226eec802e90b953051d593797806ee32da32789de7dff8dbe5ae70c417b5", CLIENT_NAME "gc".
// Rollback to v41: CODE_ID "v41_b64", CODE_SHA256 "8bdeb92c84eaf8ccfe6748000c9f56fe52be6c248dcc9b2e55387b6fbbcee181", CLIENT_NAME "Xu".
// Rollback to v40: CODE_ID "v40_b64", CODE_SHA256 "777e82c8262da805b9b907fd46428f2543645856c04c454735c2866460d128cb", CLIENT_NAME "Vu".
// Rollback to v39: CODE_ID "v39_b64", CODE_SHA256 "fa445072250fa4d4a45c168377a7ac82704f0d9df61ea17d4e83ce2dab42e2ac", CLIENT_NAME "bu".
// Rollback to v38: CODE_ID "v38_b64", CODE_SHA256 "5212bec08dd809ed8c46180090fa5950e738147fbc03ec25a046add8f8dcc4fc", CLIENT_NAME "bu".
// Rollback to v37: CODE_ID "v37_b64", CODE_SHA256 "f5259d7d5da90f277abe0f1d8ae76370a28641f6e05322d25d5ae1f73d7c7ee1", CLIENT_NAME "Ka".
// Rollback to v36d: CODE_ID "v36d_b64", CODE_SHA256 "5511c1a6d0f8902ee7a123ab12c4b60a57e3350f960f8c43e8fe964a4522e2ef", CLIENT_NAME "ba".
// Rollback to v36c: CODE_ID "v36c_b64", CODE_SHA256 "4c8f3952d8ae107d1ad1ac48e6583518700d6b6836bab95fa6d0f74ce14b36cb", CLIENT_NAME "ga".
// Rollback to v36b: CODE_ID "v36b_b64", CODE_SHA256 "394326a8c59b9bd6303cf9ae667f296d486b79626a64803e1f2dc8882ce64167", CLIENT_NAME "ha".
// Rollback to v36: CODE_ID "v36_b64", CODE_SHA256 "76a333abe2ab8978c9ba9bdce7fe0d125fca01278220baf0198cf9f1ca04696b", CLIENT_NAME "pa".
// Rollback to v35: CODE_ID "v35_b64", CODE_SHA256 "7637f3c87ac4739768a69b82b3a7f420ee90b22db871fc64bd9c88a6ad5b7ae8", CLIENT_NAME "Bs".
// Rollback to v34: CODE_ID "v34_b64", CODE_SHA256 "71d7af599899bf0ff6e896100c678c9cf899e7e4810edfe75b83c7d878257bed", CLIENT_NAME "es".
// Rollback to v33: CODE_ID "v33_b64", CODE_SHA256 "52cb020c56e9bf5422a16755c902f743664c9d8b22a97940ae1f6f60406ab652", CLIENT_NAME "Wo".
// Rollback to v32: CODE_ID "v32_b64", CODE_SHA256 "79419d2e95ddec21f49cf65ee8990a0a9d62d1bcba23f02353f9d86588b8aa8f", CLIENT_NAME "Oo".
// Rollback to v31: CODE_ID "v31_b64", CODE_SHA256 "d0dff8ba59469018df616b7193c14ba98e25f22ed8040eae1c04fdc7aab4b44c", CLIENT_NAME "co".
// Rollback to v30: CODE_ID "v30_b64", CODE_SHA256 "2777eaae73fae510f934515e89e9409199bc7859de94433a5433b575e46b60a7", CLIENT_NAME "uo".
// Rollback to v29e: CODE_ID "v29e_b64", CODE_SHA256 "f3eee291d41a095ab4d6c3f9f1a72a27eb34bdb625290952bd15fdfb132c53b6", CLIENT_NAME "eo".
// Rollback to v29d: CODE_ID "v29d_b64", CODE_SHA256 "0fdccfb654ae4ed695c33ba44c26533fde3aa50c52a996c1388940a597d3422e", CLIENT_NAME "Jo".
// Rollback to v29c: CODE_ID "v29c_b64", CODE_SHA256 "8f9f2bfd8c72563a7f32929b73de3ae03760c89f3fde8e0efbcfd4d6936cce8d", CLIENT_NAME "Ho".
// Rollback to v29b: CODE_ID "v29b_b64", CODE_SHA256 "e8fd822c7efd0fa2c91c0ab1340f4b55bf9028d669960b6243677748102481af", CLIENT_NAME "Co".
// Rollback to v28: CODE_ID "v28_b64", CODE_SHA256 "29be6d14e645754a18248bd30b67f2d83471664e5b4a87d1d02a5de45c07c9ee", CLIENT_NAME "Xr".
// v53 = v52 + driver full-screen home picture once a day (drv_home_seen, bot_assets drv_home).
// Rollback to v52: CODE_ID "v52_b64", CODE_SHA256 "d69c22fe52cfc7d023b6d9313fd0fa9e4ca0a0883d6567dd90b9c58ed8a20f43", CLIENT_NAME "tm".
import { createClient } from "npm:@supabase/supabase-js@2";
// v59 = v58 + Circles page link (typed SCREEN CIRCLE → /circle?c=…, ic_web_link_svc); page /circle kept in chat-only mode.
// Rollback to v58: CODE_ID "v58_b64", CODE_SHA256 "17b1cf065426967c209d7cd75dd657eefafebb4331f32eeb0399beee93df1f4a", CLIENT_NAME "Tm".
// v63 = v62 + Hi list for linked numbers too + Fingertip screen button (no visible link).
// Rollback to v62: CODE_ID "v62_b64", CODE_SHA256 "f9513ae7974d0d29a019efdc84301d2aa17c37858d16ab79b21860cad8277eb4", CLIENT_NAME "jm".
// v62 = v61 + screen buttons without visible links (driver, circles, temple) + Screen row in the Hi list.
// Rollback to v61: CODE_ID "v61_b64", CODE_SHA256 "c834b765a8f2240c2719a329801038b651e4335c6eb9ad16d0bf63cd4345be2c", CLIENT_NAME "Lm".
// v61 = v60 + Hi is a native WhatsApp list (7 rows; homemenu.ts).
// Rollback to v60: CODE_ID "v60_b64", CODE_SHA256 "e2c372e195a2a8321dde17997d2af1ffdcd7470b48a238bf8371d6a363b61ebc", CLIENT_NAME "Om".
// v60 = v59 + Auto page button (cta_url "ఆటో బుక్", switch temple_flows auto_page, OFF by default) from the 3 JOBS session (v56-auto).
// Rollback to v59: CODE_ID "v59_b64", CODE_SHA256 "de862f98e80f57246f6a31b61929bf65a655adc427d274222778e79a9fa122af", CLIENT_NAME "Pm".
// v71 = v70 + Bharose Auto (AUTO) and Bharose Jobs (JOBS) entrances (issue #516): AUTO shows only Passenger / Driver, JOBS only
//   Job seeker / Employer, Other services as a secondary button; a tap saves the role per number (wa_entry_prefs) and Hi
//   opens the saved role. Rollback to v70: CODE_ID "v70_b64", CODE_SHA256 "cb4414a39eabdc9d8658a3ebf12219e3d8fff364dfef23079ea9efbcaf26a1cb", CLIENT_NAME "Km".
// v77 = v76 + the Temple Space and Temple screen link messages carry the one screen button only (no extra menu message). Rollback to v76: CODE_ID "v76_b64", CODE_SHA256 "9b63aec649ebb68c55d35cd9c9fe9572e01d38b591fb72deb966ccc21451d1a9", CLIENT_NAME "ch".
// v76 = v75 + each Kids game message (riddle, maths, drawing, photo cheer) is followed by a button that opens that game on the Kids screen; Sanathana / Sanathana AI spellings open Temple Space. Rollback to v75: CODE_ID "v75_b64", CODE_SHA256 "917dc0a3160677b939049f4172a6f1c1dfd3da479f889079b777e11ce88f7572", CLIENT_NAME "lh".
// v75 = v73 + Sanatana AI (సనాతన) Temple Space keyword (#522) + every role tap gets its screen button (#521 changes). Rollback to v73: CODE_ID "v73_b64", CODE_SHA256 "b481aeec97ea1d8e438f4f6d522e249d7b1d8646638d50d88e2e255edd8451e8", CLIENT_NAME "uh".
// v73 = v72 + a passenger role tap gets the booking buttons and no page button (the page holds only photos). Rollback to v72: CODE_ID "v72_b64", CODE_SHA256 "e40c61e36c4728b2f5c93e0df71400970a0ac4cb071e97c456e78178dc3b6d12", CLIENT_NAME "uh".
// v83 = v82 + owner word DRIVE: a one-time signed-in /go link to /sanatana-drive (owner only; the page checks is_platform_owner). Rollback to v82: CODE_ID "v82_b64", CODE_SHA256 "2e66557bc132fe52ae53d1fc63d6abc1efdb8a856881329d706fca1e76a9a81e", CLIENT_NAME "hh".
// v72 = v71 + Employer shortcuts (Post a job, My jobs, Circles) and Passenger shortcuts (Book an auto, Devotee Space, Pujari Page) (#519). Rollback to v71: CODE_ID "v71_b64", CODE_SHA256 "34b16579afa1890cc0ac96add0d25aab2a45fdcd71d7115e04af0d914ebb1ff1", CLIENT_NAME "ah".
// v70 = v69 + screen buttons always open https://rx-fingertip.lovable.app (default app URL fixed). Rollback to v69: CODE_ID "v69_b64", CODE_SHA256 "ecd4baf3bf4d2b8c8e9ecc79f549e927c713fb0b9496cba17d3d4f02b1f1d38c", CLIENT_NAME "Fm".
// v69 = v68 + role-based Hi: "Who are you?" list of 10 roles; a tap records the role (wa_roles) and opens that role's screen. Rollback to v68: CODE_ID "v68_b64", CODE_SHA256 "b5772795077eab9e0e6fe4c9d40b2e0fd05aa01f8ed278cd1e0c8788146d1b4e", CLIENT_NAME "Hm".
// v68 = v67 + Fingertip screen button opens the /screens hub (was the WhatsApp landing). Rollback to v67: CODE_ID "v67_b64", CODE_SHA256 "08fccdb8e57c049c243e2c80dc608e2c221c5fd7b9b0a058e202a4370459bc57", CLIENT_NAME "Hm".
// v67 = v66 + Jobs screen button. Rollback to v66: CODE_ID "v66_b64", CODE_SHA256 "b0e1720e0c03bca9c3b9c7cc8f0d987ac7f440dbe86d2819a0184daec95f4ac0", CLIENT_NAME "Hm".
// v66 = v65 + a named screen button after each Hi-list tap (kids, auto, temple, circle). Rollback to v65: CODE_ID "v65_b64", CODE_SHA256 "671073c49e63f376740bbb031842b4aaa8c0e72abe0573ea0b700bf40d658366", CLIENT_NAME "Bm".
// v65 = v64 + Family Safety row (hm.family). Rollback to v64: CODE_ID "v64_b64", CODE_SHA256 "1c294c535b4fd0973264f1c476990026f5a86869513c9091194ad6c840e1682a", CLIENT_NAME "Nm".
// v64 = v63 + Nitya Bhakti button (Hi list hm.nitya, typed NITYA, Temple menu). Rollback to v63: CODE_ID "v63_b64", CODE_SHA256 "a33987eb460b3981447127aa35b8f461e602245a6679df4b70782f78c5d1c78d", CLIENT_NAME "Cm".
const CODE_ID = "v119_b64";
const CODE_SHA256 = "48a62dc2fb8d1e0c9ae3836f7565e94a506401b5fb1405a7fc15f68605b265b4";
const CLIENT_NAME = "Bw"; // the bundle's local name for createClient (v70: Km, v71: ah; earlier: v29e: eo, v30: uo, v31: co, v32: Oo, v33: Wo, v34: es, v35: Bs, v36: pa, v36b: ha, v36c: ga, v36d: ba, v37: Ka, v38: bu, v39: bu, v40: Vu, v41: Xu, v42: gc, v43: Zc, v44: Gl, v45: Gl, v46: Vl, v47: Id, v48: zd, v49: Vd, v50: Qd, v50b: ep, v51: Dp, v51b: Mp, v51c: Mp, v52: tm)
function fail(msg) {
  console.error("boot_failed", msg);
  Deno.serve(() => new Response("boot_failed", { status: 500 }));
}
async function boot() {
  const sb = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
  const { data, error } = await sb.from("bot_code_store").select("content").eq("id", CODE_ID).single();
  if (error || !data) return fail(String(error?.message ?? "no_data"));
  const bin = Uint8Array.from(atob(data.content), (c) => c.charCodeAt(0));
  const code = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code))))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== CODE_SHA256) return fail("hash_mismatch " + hash);
  new Function(CLIENT_NAME, code)(createClient);
}
await boot();
