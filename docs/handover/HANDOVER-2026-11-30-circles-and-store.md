# Handover — Circles (bot) + Bharose AI Store (app) — 30 Nov 2026

The owner is moving this work to another Claude session. This file is everything the "Store / Circles" session built,
how it is deployed, what is live, and what is still to do. Read it together with `AGENTS.md`,
`whatsapp/AGENTS.md`, `docs/PLAN-WA-FIRST.md` and `docs/PLAN-NEXT.md`.

## 0. Rules the owner set (do not break)

- **Bot first.** The owner: "we are going to work only in bot". The website is in **bot-only mode**
  (`src/lib/bot-only.ts`, `BOT_ONLY = true`): every page shows "this work happens in the WhatsApp chat", except
  legal/sign-in pages and **`/vault/groups`** (`KEPT_SECTIONS`). Do not open other pages without the owner saying so.
- **WhatsApp-first protocol** (`docs/PLAN-WA-FIRST.md`): do it in WhatsApp when WhatsApp can; carry to a page only
  when it cannot.
- **Medicine never in WhatsApp** (no medicine orders, bills, lists, reminders in chat).
- Names: the bot is **"Bharose AI"**, the Store/Vault is **"Bharose AI Store"**, no bot reply says "app".
- Telugu first, then English. Big buttons, few words.
- **Free only**: replies inside WhatsApp's free 24-hour window; never paid templates unless the owner asks.
- Owner's own tasks are only Meta/Supabase dashboard switches; ask in one line and say why it blocks the bot.
- One session deploys the bot at a time. **Before any bot deploy, check `bot_code_store` newest row and the live
  loader (get_edge_function smooth-responder) — build on the newest, or you erase the other session's work.**

## 1. Key places

| What | Where |
|---|---|
| Live bot number | +91 78424 49808 (`wa.me/917842449808`) |
| Supabase project | `fsftbvchnifshndssowe` |
| Bot Edge Function | `smooth-responder` (verify_jwt false). **Live: v45 = version 103** (v44 Temple Doorway by the other session + Circles inside the Store) |
| Bot source | `whatsapp/smooth-responder-v36/` (folder name is old; it holds v36…v42) |
| Main site | https://rx-fingertip.lovable.app (Lovable project `f3e49536-7326-4203-921e-1eb222f08bb1`) |
| Store app copy | https://fingertip-vault.lovable.app (Lovable project "Fingertip Vault app v3", `452e4dc9-bf6f-4abe-a79e-3ae8a30f3383`) |
| Old Store copies (owner may delete) | "Fingertip Vault" `8d284332…` (fingertip-vault-old), "Fingertip Vault app" `54586ca4…` (fingertip-vault-prev) |
| Design canvas + live demo (private, owner's claude.ai) | https://claude.ai/artifact/BrWqKoMhEAy2ma9w2pah4M (`#play-Demo`) |
| Youth Circles poster | `docs/handover/assets/youth-circles-poster.png` (QR → `wa.me/917842449808?text=CIRCLES`) |

## 2. What is LIVE (built by this session)

### 2a. Bot: Interest Circles (v40) + evening jobs (v41)
Code: `whatsapp/smooth-responder-v36/circles.ts` (+ `circles_test.ts`), wired in `handler.ts` right after Kids'
Corner. Full notes: last two entries of `whatsapp/AGENTS.md`.

- **CIRCLES / సర్కిల్స్ / GROUPS / గ్రూపులు / YOUTH** → WhatsApp list of 8 circles: Nurses & Health jobs, Drivers &
  Delivery, Office & Computer jobs, Shop & Sales jobs, Skilled trades, Spoken English, Karimnagar Youth, Fun & Talent.
- First time → nickname (2–20, no phone number) → home with buttons **🧱 Wall · ✍️ Post · 💼 Jobs** (no-job circles:
  👀 Who's in).
- **Wall** = last 8 posts of 48 hours: words, voice notes (sent back as audio by re-uploaded media id), video links
  (YouTube/Instagram/Facebook/ShareChat/Moj only).
- **Post** = the next message within 5 minutes. Words: POST <words>, WHO, WALL, REPORT <n> (own post removed; 3
  reporters hide anyone's), TALK <name> (Yes/No; wa.me links only on YES), LEAVE CIRCLE, MY CIRCLE,
  STOP JOBS / START JOBS.
- **Evening jobs (v41):** 7 PM IST, cron `rxf-ic-daily-jobs` → `ic_jobs_kick_svc` wakes the bot (x-auto-notify, Vault
  keys `fingertip_bot_url` / `fingertip_bot_secret`) → `ic_jobs_due_svc` returns circle members whose last message
  was < 23 h ago (free window) with ≥1 matching open `hj_wa_jobs`, once a day → bot sends "Today's jobs for you".
- Welcome menu has one extra line: "👥 Youth circles … send CIRCLES".
- Safety: `gr_text_problem` (phone numbers, fee-for-job words), `gr_link_ok`, 10 posts/hour, auto-hide at 3 reports.
- Data: migrations `20261130101013_interest_circles.sql`, `20261130112649_ic_daily_jobs.sql`. Tables `ic_circles`,
  `ic_people`, `ic_members`, `ic_posts`, `ic_reports`, `ic_intros`, `ic_jobs_told` — RLS on, no client grants;
  functions `ic_*_svc` service_role only.
- 8 welcome posts on the walls from "Bharose AI" (ic_people phone 917842449808, not a member; expire in 30 days).
- Owner tested 30 Nov 17:08: CIRCLES → list → tapped Nurses → bot asked the nickname (works).

### 2b. Store (website) — mostly hidden now by bot-only mode
- **Groups** `/vault/groups`, `/vault/groups/$id` (kept open): youth chat threads in the browser; text online;
  photos/clips/voice in private bucket `group-media` for 3 days, phone keeps its copy (IndexedDB). Tables `gr_*`,
  migration `20261130040713_groups.sql` (+ `20261130052936_groups_search_path.sql`). 6 starter groups. The bot's
  signed-in `/go` links do NOT allow `/vault/groups` yet (`src/lib/wa-go.ts GO_PATHS` + DB `wa_go_path_ok`).
  Note: Store Groups (`gr_*`) and bot Circles (`ic_*`) are separate data today.
- **Vault by role** `/vault` "Who are you?" (5 pairs) and `/vault/r/$role` (`src/lib/role-vault.ts`) — hidden.
- **Standalone Store app** (`src/lib/vault-app.ts`): on `fingertip-vault.lovable.app` the site becomes the Store with
  the owner's Bharose design and always uses the main database. That address is a Lovable **remix** (not linked to
  GitHub): to update it, remix main again and move the `fingertip-vault` slug (`deploy_project name`), as done twice.
- **Price list** (catalog with photos/short videos) in the Business/Customer apps — hidden (bot-only).
- Share-into-Store never 404s (`src/routes/vault-save.ts`); signed-out Store pages show a "Sign in" card;
  uploads have "From WhatsApp" help.

## 3. How to deploy the bot (method used for v40 and v41)

1. Build on the newest live version (check `select id, updated_at from bot_code_store order by updated_at desc`
   and get_edge_function). Tests: `bash scripts/bot-test.sh whatsapp/smooth-responder-v36` (all must pass) and
   `npx -y deno@2.5.6 check index.ts` in the folder.
2. Database change first (`apply_migration`; dry-run first — a local scratch Postgres works when the migration needs
   only a few stubbed objects; otherwise BEGIN … RAISE EXCEPTION 'RESULT…' rolled back on the live DB).
3. Bundle: `node scripts/bundle-bot.mjs whatsapp/smooth-responder-v36`.
4. Pack (exactly this; it reproduces the live hashes): drop the first comment line, take the
   `import{createClient as X}from"npm:@supabase/supabase-js@2";` name X = CLIENT_NAME, the rest = code;
   CODE_SHA256 = sha256(code utf-8); content = base64(gzip(code, level 9, mtime 0)). Save as
   `bundle/vNN.b64`, commit and push (the repo is public on raw.githubusercontent.com).
5. Let the database fetch it (no huge SQL paste):
   `select net.http_get(url := 'https://raw.githubusercontent.com/Sridhar-2222/rx-at-your-fingertips/<commit>/whatsapp/smooth-responder-v36/bundle/vNN.b64')`
   → then `insert into bot_code_store(id, content) select 'vNN_b64', content from net._http_response where id = <req>
   and status_code = 200 and md5(content) = '<md5 of the file>'`.
6. Deploy the short loader (`index.js`, entrypoint index.js, verify_jwt false) with CODE_ID / CODE_SHA256 /
   CLIENT_NAME, keeping rollback comment lines to the previous versions.
7. Check: GET with a wrong verify token → 403; unsigned POST → 401; POST with `x-auto-notify: wrong` → 403
   (a 500 "boot_failed" means hash or client name is wrong → roll back by redeploying the previous loader).
8. Record in `whatsapp/AGENTS.md` and the repo loader file; PR + merge (gh api REST works; GraphQL does not).

Rollback lines (loader): v41 `8bdeb92c…bee181` "Xu"; v40 `777e82c8…d128cb` "Vu"; v39 `fa445072…42e2ac` "bu" (full values in
`whatsapp/smooth-responder-v36/loader/index.js`).

### 2c. Bot v42 — playful Circles (LIVE, version 100)
All four items below are now BUILT and live, plus a youth tone: 📸 photos / 🎥 own clips while ✍️ Post is open, 🎯 daily
challenge per circle, ❤️ 🔥 😂 👏 reactions (`❤️ 3`, `LIKE 3`, or one tap under the wall), ✨ sparks, 🔥 streak, 🌟 star of
yesterday, 🏆 TOP 5, 🔔 pings to members inside the free window (MUTE / UNMUTE). Migration `20261130150000_ic_fun.sql`.
Details: last entry of `whatsapp/AGENTS.md`. Rollback: loader lines to v41 (`8bdeb92c…`, "Xu").

## 4. NEXT — (items 1–4 below were built in v42; kept for the record)

The owner's message (30 Nov): circles need real activity — "video clips, self-post videos, skill display,
activities, chat space". Proposed and awaiting "build":

1. **Own video clip or photo into a circle.** While ✍️ Post is open, an image/video message is downloaded from Meta and
   re-uploaded to our number (like `keepAudio` in handler.ts; video ≤16 MB, image ≤5 MB) and stored as a wall post
   (`ic_posts.kind` add 'photo','video'; `ic_post_svc` accept them). Wall sends them back as image/video messages
   (`Out.image` / `Out.video` exist in bot.ts). Captions pass `gr_text_problem`. Meta media ids last 30 days; posts 48 h.
2. **Daily activity per circle** pinned on the wall: a rotating prompt per circle (e.g. Spoken English "30-second
   intro voice note", Trades "photo of your work", Fun "Talent Friday clip"); next day a ⭐ shout-out to the post with
   most reactions. Table `ic_prompts(circle, day, text_te, text_en)` or a fixed rotation in code.
3. **Reactions**: `LIKE <n>` / ❤️ <n> / 👍 <n> on a wall number → `ic_reactions(post_id, phone, emoji)`; wall shows counts.
4. **New-post notice**: when someone posts, members active in the last 23 hours (free window) get one short line
   "New on your circle wall — tap 🧱 Wall", at most once an hour per member (a `ic_notified` table + the existing
   notify/kick path or an immediate send from the post handler).

Other open items:
- **Stand groups** for auto drivers: Store Groups per stand were proposed, but the owner chose bot-only — instead
  consider making Stand Circle (circle.ts) and Interest Circles share features (photos/videos, reactions).
- Youth plan ideas (not built): voice-note résumé → profile, interview slot booking + mock interview, status ticks
  after applying (Seen/Shortlisted), salary check, invite-a-friend boost, WhatsApp Channel "Bharose Jobs Karimnagar".
- Bot `/go` links to `/vault/groups` (GO_PATHS + `wa_go_path_ok`) only if the owner wants Store Groups reachable.
- Owner's dashboard jobs (only when the bot needs them): Meta permanent System User token for
  `WHATSAPP_ACCESS_TOKEN` (system user "rx fingertip bot" exists; the real WABA 1587466106402736 must be assigned to it);
  Supabase Auth redirect URL `https://fingertip-vault.lovable.app/**`; replace `SEVA_WA_SECRET`; delete the two old
  Store copies in Lovable. Parked (app-side): bill-reader phone test, Gemini wording, leaked-password switch (paid plan).

## 5. Git

- Every PR merged to `main` (latest from this session: #443 Groups, #446, #453 bot v40, #454 bot v41, this handover).
- Commits end with the Co-Authored-By / Claude-Session lines; PR bodies end with the Claude Code footer.
- Do not force-push `main` (Lovable syncs from it). Lovable publishes only after `deploy_project`.
