# Handover — Store / Circles / Job Zone / Driver home (1 Dec 2026)

The owner is moving this session's whole job to a Claude session on another account. This file is the full picture:
what is live, what is ready but not live, how to deploy safely, and what to do next. Read it with `AGENTS.md`,
`whatsapp/AGENTS.md` (the version log, newest at the bottom), `docs/HANDOVER.md` (log) and
`docs/handover/HANDOVER-2026-11-30-circles-and-store.md` (the earlier handover: Groups, Store app, v40–v41).

## 0. Rules the owner set (never break)

- **Bot first.** The website is in bot-only mode (`src/lib/bot-only.ts`). Work happens in the WhatsApp bot "Bharose AI"
  (+91 78424 49808, `wa.me/917842449808`).
- **Free only:** the bot only replies, or sends inside WhatsApp's free 24-hour window. No paid templates.
- **No medicine anything in WhatsApp** (orders, bills, lists, reminders). Tests in each module check for medicine words.
- **Names:** the bot is "Bharose AI", the Vault is "Bharose AI Store". No bot reply says "app".
- **Telugu first.** **Driver screens are Telugu only, with clean letters and no emoji** (owner, 1 Dec; `drivers.ts` `T()` always returns Telugu).
- **Youth parts are playful** (owner, 30 Nov: "make it youth attractive … playful"): emoji, sparks, stickers.
- **"Jobs is a page, circles is a vault"** (owner, 30 Nov): Circles live inside the Store (MY STORE); Jobs stay on main menu 9 /
  JOBS (Job Zone). No jobs inside Circles.
- **WhatsApp button ids may not contain spaces.** `outBody` (bot.ts) silently drops such a button (`/^[\x21-\x7e]{1,256}$/`).
- **Ask the owner before deploying or publishing.** The owner said "సరే లైవ్ చేయి" (go live) for the driver home screen, then
  declined the database step that loads v52 (section 3). Do not deploy v52 until the owner says so again.
- **Two sessions share the bot.** Before ANY deploy, check the newest stored bot and the live loader, and merge that work first
  (section 4). Versions are numbered after the newest row in `bot_code_store`.

## 1. Key places

| What | Where |
|---|---|
| Supabase project | `fsftbvchnifshndssowe` |
| Bot Edge Function | `smooth-responder` (verify_jwt **false**) — a short loader that runs a packed bundle from `public.bot_code_store` pinned by SHA-256 |
| Bot source | `whatsapp/smooth-responder-v36/` (folder name is old; it holds every version up to v52) |
| Tests | `bash scripts/bot-test.sh whatsapp/smooth-responder-v36` (278 pass on the driver branch) and `npx -y deno@2.5.6 check index.ts` in the folder |
| Bundle | `node scripts/bundle-bot.mjs whatsapp/smooth-responder-v36` → `bundle/index.js` |
| Pictures the bot sends | table `public.bot_assets` (id, mime, base64 content, cached Meta media id 25 days) |
| Posters / screens (files) | `docs/handover/assets/` — `playful-circles-poster.jpg`, `job-zone-poster.jpg`, `driver-home-screen.png` (4:5), `driver-home-screen-full.png` (phone shape 1080×2340) |
| GitHub | `Sridhar-2222/rx-at-your-fingertips` (main). Use `gh api` REST; GraphQL is refused |

## 2. What is LIVE (as of 1 Dec 2026, ~04:00 UTC)

**Live bot: v51b = smooth-responder version 110** (deployed by the other session).
v51b = v51 (Temple "Decorate & share", other session) + PR #471 (passenger full-screen auto booking WhatsApp Flow, switched
OFF because of a Meta integrity block) on top of v50b (driver screens Telugu only, other session) on top of my v50.

Built by this session and live inside v51b:

- **Interest Circles (v40) + playful upgrade (v42)** — `circles.ts`. CIRCLES / సర్కిల్స్ → 8 circles (Nurses & Health, Drivers &
  Delivery, Office & Computer, Shop & Sales, Skilled trades, Spoken English, Karimnagar Youth, Fun & Talent) → nickname → home:
  ✨ sparks (2 a post + 1 a reaction received), 🔥 streak, 🌟 star of yesterday, 🆕 new posts, 🎯 daily challenge per circle.
  🧱 Wall (words, voice notes, 📸 photos, 🎥 own clips, video links; 2 days), ✍️ Post (5-minute window), ❤️/🔥/😂/👏 <n> or LIKE <n>
  reactions, 🏆 TOP 5, 🔔 pings to members inside the free window (once an hour, MUTE / UNMUTE), REPORT, TALK (links only on YES).
  Tables `ic_*` (+ `ic_reactions`, `ic_notified`), migration `20261130150000_ic_fun.sql`.
- **Circles inside the Store (v45)** — MY STORE / VAULT → "Your Bharose AI Store": papers line, your circle + sparks + today's
  challenge, buttons 📄 My papers (`MY_PAPERS`) · 🎉 Circles. Every Circles message is signed "Bharose AI Store · Circles". No jobs in
  Circles: the 7 PM jobs message and cron `rxf-ic-daily-jobs` are removed; circle names lost "jobs" (migration
  `20261130160000_ic_store_no_jobs.sql`).
- **🚀 Job Zone (v47)** — `jobzone.ts`, hook right before `wajobs.ts`. JOBS / ఉద్యోగాలు / menu 9 → home (name, new jobs today,
  job-card readiness %, daily tip, pending employer request). 🪪 job card picture for WhatsApp Status (own photo or background;
  never a phone number; HIRE link), 📸 photo / 🎥 30-second video intro (5-minute windows), 🎁 Fun zone: 6 real WhatsApp stickers,
  8 status lines, 5 interview-tip cards. HIRE HJ-n → card + video → 🤝 Ask to talk (numbers only on the seeker's YES).
  Tables `bot_assets`, `jz_people`, `jz_intros` (migration `20261201090000_job_zone.sql`).
- **Job Zone poster as the home screen (v50)** — the poster (`bot_assets` `jz_poster`) is the image header of the JOBS home
  buttons message (`Out.header`). Same release fixed the dropped buttons (`MY_PAPERS`, `JOB_LIST`).

Not yet tried on a phone by the owner: Job Zone, stickers, poster screen, Store buttons. If a picture does not show, look for the log
lines `jz_asset_upload` / `jobzone_error`.

## 3. READY BUT NOT LIVE — v52 driver full-screen home picture

- Owner (1 Dec): "full page screen for auto driver … home screen for his bot page" → asked whether it fills the whole screen → we made
  a phone-shaped version (1080×2340, Telugu only, clean letters) → owner: "సరే లైవ్ చేయి" (go live).
- Behaviour: when a registered driver sends DRIVER / డ్రైవర్ / auto driver / duty (or taps the menu), and is not on a ride, the bot
  first sends the full-screen picture as its own image (tap = whole screen), then the usual Online / Stand Circle menu. At most once
  a day per driver (`drv_home_seen`). Never during a ride, never on other driver actions.
- Code: branch **`ccr-5d0d580b-wdqnc2-driverhome`** (head `ad3775f`): `drivers.ts` (`DriverOps.homeScreen`, menu words),
  `handler.ts` (`homeScreen` uses `jobzone.asset("drv_home")`), `drivers_test.ts`. The branch already merges live v51b (main +
  `bot/auto-fullscreen`); 278 tests pass; deno check clean. Design sources: `whatsapp/smooth-responder-v36/assets/driver/`.
- Database: **already done** (harmless until v52 runs): table `drv_home_seen` (migration
  `20261201110000_driver_home_screen.sql`, applied) and `bot_assets` row `drv_home` (301,752 base64 chars, loaded with md5 check).
- Packed: `bundle/v52.b64` on that branch — CLIENT_NAME **"Mp"**, CODE_SHA256
  **`483081d1fb93fc246d95b6ae01e6a65abf5d47a759bb8c465bd50bac8b8065be`**, md5 of the file `bcbf36a14e911e8d4f4ea19d5e14f9c4`,
  187,808 chars, commit `ad3775f658e188ec6b79b2b60ca0a8e3798a5d03`.
- **NOT done:** inserting `v52_b64` into `bot_code_store`, switching the loader. The owner declined that database step on 1 Dec.
  Ask the owner first. If the other session has released anything newer than v51b in the meantime, do NOT use this v52 bundle:
  merge their work into the driver branch, rebuild, and give it the next free number.

## 4. How to deploy the bot safely (method used v40 → v52)

1. `select id, updated_at from bot_code_store order by updated_at desc limit 3;` and `get_edge_function smooth-responder` (see
   CODE_ID in the live loader). If a stored version is newer than `main`, find its branch/PR (`gh api repos/…/pulls?state=all`) and
   `git merge` it into your branch. Merge `origin/main` too. Resolve conflicts keeping both sides; never drop the other's work.
2. Tests (all must pass) + `deno check index.ts`.
3. Database change first if any (`apply_migration`).
4. `node scripts/bundle-bot.mjs whatsapp/smooth-responder-v36`, then pack (reproduces the live hashes):
   drop the first comment line of `bundle/index.js`; take `import{createClient as X}from"npm:@supabase/supabase-js@2";`
   X = CLIENT_NAME; remove that import; CODE_SHA256 = sha256(rest, utf-8); content = base64(gzip(rest, level 9, mtime 0)) →
   `bundle/vNN.b64`. Commit and push (the repo is public on raw.githubusercontent.com).
5. Let the database fetch it: `select net.http_get(url := 'https://raw.githubusercontent.com/Sridhar-2222/rx-at-your-fingertips/<commit>/whatsapp/smooth-responder-v36/bundle/vNN.b64')`
   then `insert into bot_code_store(id, content) select 'vNN_b64', content from net._http_response where id = <req> and status_code = 200 and md5(content) = '<md5>'`.
   Pictures go the same way into `bot_assets` from a JSON pack (`[{id, mime, b64}]`, see `assets/jobzone/pack.json`).
6. Deploy the short loader (`index.js`, entrypoint `index.js`, verify_jwt false) with the new CODE_ID / CODE_SHA256 / CLIENT_NAME
   and rollback comment lines to the previous live version. Update `whatsapp/smooth-responder-v36/loader/index.js` the same way.
7. Check: GET with a wrong verify token → 403; unsigned POST → 401; POST with `x-auto-notify: wrong` → 403. A 500 "boot_failed" means
   a wrong hash or client name: redeploy the previous loader at once.
8. Record in `whatsapp/AGENTS.md` and `docs/HANDOVER.md`; PR + merge with `gh api` REST. GitHub deletes merged branches; re-push
   the branch if a hook asks.

## 5. Next steps (owner's wishes, in order)

1. **Owner tests on the phone:** JOBS (poster + 3 buttons), 🎁 → 🎟️ stickers, 🪪 job card, MY STORE (📄 My papers + 🎉 Circles),
   CIRCLES, a photo post + ❤️ from a second phone. Fix whatever the screenshots show.
2. **Driver home picture (v52):** deploy only on the owner's OK (section 3).
3. **Full-screen pages:** the other session found WhatsApp Flows give a true full-screen page (PR #471, blocked by a Meta integrity
   check). Once that is cleared, the driver home (and Job Zone home) could become real Flow pages.
4. Interview tip **videos**: the owner may send 3–5 clips or YouTube links; add them next to the tip cards.
5. Ideas not built: invite-a-friend (+10 ✨), Stand Circle (drivers) with photos / reactions / sparks, voice-note résumé.

## 6. Owner tasks still open (dashboards only)

- Meta: permanent System User token for `WHATSAPP_ACCESS_TOKEN`; clear the Flow integrity block (other session).
- Supabase Auth redirect `https://fingertip-vault.lovable.app/**`; replace `SEVA_WA_SECRET`; delete the two old Store copies in
  Lovable (see the 30 Nov handover).
