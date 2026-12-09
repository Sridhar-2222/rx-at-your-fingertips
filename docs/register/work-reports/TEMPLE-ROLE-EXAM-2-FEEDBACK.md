# Role examination 2 — feedback-driven (supervisor 7556565957), Temple entry

Evidence types: B browser (local, stand-in RPCs), S simulated bot tests (412 pass @ 49292e71), I source inspection (v106 in repo), O owner screenshot. No real Android, no Cloudflare, no v107 source.

## F1. Owner sends "Hi" on the live bot
- **Intention**: one button that opens Bharose AI where the service is chosen.
- **Action**: "Hi" to +91 78424 49808 (screenshot, sent 20:38, reply 20:39).
- **Actual feedback (O)**: image card "పని · ఉద్యోగం · నియామకం · బిజినెస్", text "భరోసే పని · Bharose Work / మీకు ఏది? ఒకటి నొక్కండి. / ఇతర సేవలు: 0 పంపండి", three reply buttons (ఉద్యోగాలు/పని కొరకు, ఉద్యోగాలు ఇచ్చేవారు, బిజినెస్). No link button, no "temple".
- **Expected**: one cta_url "Open Bharose AI" → /screens.
- **Needs met?** No. The reply is technically valid but is the Work-only door: a devotee/patient/chemist sees no way to their service except "send 0".
- **Proven (I)**: that exact text/buttons are `workCard()` (entry.ts:64-77, Telugu string identical). In v106 `workCard` is reachable only via `entranceOut("jobs")` / WORK_WORDS / ent.j, never from a Hi word (HI_WORDS → kind "home" → cta_url). So **v106 source cannot produce this screenshot for "Hi"** → the live bot is not behaving as v106 does for Hi.
- **Correction to my earlier report (7555795293)**: I called the `jobsWaiting` swallow a "likely cause". Re-reading the source: with a waiting jobs step, Hi falls through to later handlers, and nothing in v106 emits `workCard` there. So that fix is a robustness change (Hi should reset navigation) but is **not shown to explain the screenshot**. Treat my cause as unproven/weak.
- **Hypotheses (unproven)**: H1 v107 has a Hi→workCard branch (v107 differs from v106: strongest, since v101 comment says "Hi, JOBS and FEST show the work card" and v106 changed Hi later); H2 the live function version/config differs from v107 (older bundle active, or the loader serves another id); H3 a hook before the entry plan (state/config table) answers. Alternative explanation for screenshot: owner's number has a saved `entry` role/state read by v107 only.
- **Missing evidence**: v107 decoded source (bot_code_store v107_b64, MD5 c5e2055f…); which id the loader actually serves; Cloudflare/edge log line for the 20:38 message (version tag); the number's state rows (waJobs/hj/entry) — read-only, needs Z.
- **Reproduce**: send "Hi" from a number; compare with `bash scripts/bot-test.sh` fixture "v108 Hi regression" (passes locally).
- **Recommendation (not applied)**: after v107 export, grep for `workCard(` / "work-fest" reached from HI_WORDS; route Hi to `homeOut`; add a fixture for that exact branch; verify with the loader's active id before deploy.

## F2. Typed temple word or row (దేవాలయాలు / hm.r.devotee) — S only
- Intention: temple page. Actual (local): one cta_url, public for a new number, signed-in for registered; no questions. Meets need **in the simulation**; **live unproven**, same version gap as F1 (the interceptor runs inside hookInner, so it only helps if v107's hook chain matches).
- Cause of the original failure (I, v106): registration prompt ran before the CTA branches and `temple_web_link_svc` returns NULL for unregistered numbers. Proven by source + fixtures; not live-confirmed.

## F3. /temple* pages (B)
- 43/43 browser checks pass (redirects, claim/expired code, doors, Back, reload, chooser, no WhatsApp navigation). Meets need on stand-in data; any real data writes untested (no staging project).

## F4. Silent failures to watch (I, unfixed)
- Sign-out leaves the server device key valid ≤90 days (user thinks signed out). No-code event invitation has no fallback (user gets nothing). Android links open the chooser without assetlinks.json.

## Addendum (supervisor 7556680100) — reconciliation and corrections
**Contradiction resolved (I + S probe).** My first claim: with a waiting jobs step Hi "falls through to the jobs flow's Work card". My second: v106 cannot emit workCard for Hi. Exact call graph: `processRow` (handler.ts:288) sets `drivers: undefined` when `AUTO_PAUSED` (homemenu.ts:16 = true). `jobsFirst` (handler.ts:278) returns false at its first line when `deps.drivers` is missing, so **`jobsWaiting` is always false in v106**; the planEntry `jobsWaiting` branches are dead code under AUTO_PAUSED. Probe on the pre-fix commit f72362bb (waiting waJobs state stubbed, full handle()): Hi → exactly one cta_url (signed link), zero jobs-state calls. So the first explanation was wrong, not merely unproven; the 4344e11e change cannot affect live v106 behaviour (it is harmless, and matters only if AUTO_PAUSED is later lifted). The workCard for Hi remains unexplained by v106 → v107/loader identity (Z).
**Correction to defect (b) sign-out.** /temple/space sign-out DOES revoke on the server: space-screen.tsx:238-244 calls `temple_web_signout` (migration 20261130141821:157, deletes the device row by hash) after clearing the local key. Real residual: the server call is fire-and-forget (`.catch(() => {})`), so if the phone is offline at that moment the person sees "signed out" but the key stays valid server-side until its 90-day expiry. Cause proven by source; offline behaviour not exercised (mocked RPC only). User value: low risk (key needs the phone's storage to be copied); recommend retry-on-next-open queue — not applied.

## Addendum 2 (supervisor 7557306482) — sign-out semantics, isolated fixtures (B, mocked RPC)
`scripts/temple-signout-check.cjs` (Chromium Pixel 7, stand-in RPCs, no live project), button "సైన్ అవుట్" with a saved key:
| case | local key | server call `temple_web_signout` | after reload |
|---|---|---|---|
| online (200) | removed at once | 1 attempt, revokes (real SQL deletes the device row, S: migration 20261130141821:157) | no retry |
| server error (500) | removed at once | 1 attempt, swallowed | **no retry** |
| offline (aborted) | removed at once | 1 attempt, swallowed | **no retry** |
All 9 checks pass; INFO lines record that a failed revoke is never retried. The user is shown "signed out" in all three cases. **Cause (proven by source + fixture)**: `serverSignOut(k).catch(() => {})` after `keepKey(null)`; the token is not kept anywhere. **Mocked vs real**: the server-side deletion itself is proven only by reading the SQL, not run against a database here.
**Safe retry/expiry recommendation (not applied)**: on failure keep the dead token in a one-key "revoke pending" localStorage slot (never usable for sign-in) and retry `temple_web_signout` on next open until it returns true; additionally keep the existing 90-day device expiry. A copied key needs the phone's storage, so exposure is low; user value of the change is modest but it makes "signed out" true.
**Hi canonical entry note**: owner wording "public /screens, no registration prerequisite". Current dev patch asks `jobLink` first (signed link; for a brand-new number this creates a WhatsApp-only account) and falls back to public /screens. If the owner wants NO account creation on Hi, Hi must send the public URL directly (one-line change in handler `plan.kind === "home"`); decision needed — not changed. Redirect chain /go/<code> → /screens: `/screens` is in GO_PATHS and bot-only KEPT_SECTIONS (I).
**Invite fallback**: not yet examined in this round (source-only next).
