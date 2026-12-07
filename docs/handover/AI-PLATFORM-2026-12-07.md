# Bharosa AI platform: audit, shared architecture and status (7 Dec 2026)

Covers GitHub issues #672 (Personal AI), #673 (common voice engine) and #674 (AI Business Executive). One architecture, three products. Status words used below: **deployed** (live), **tested** (has passing tests in the repo), **proposed** (not built).

## 1. Audit of what exists
| Area | Where | Status |
|---|---|---|
| Browser speech out | `src/components/voice-assistant.tsx`, `voice-desk.tsx` (`speechSynthesis`) | deployed in the app; not streamed; quality depends on the phone's voices |
| Browser speech in | `src/components/speech-input.tsx`, `native-speech.ts` | deployed; browser-dependent |
| Voice → one question | `src/routes/api/voice-understand.ts`, `src/lib/voice-ai.ts` | deployed; one read-only question per turn; no conversation memory |
| Free Google models | `src/lib/gemma.server.ts` (`callBestFree`: Gemini Flash → Flash-Lite → Gemma) | deployed; free key; quota limits set by Google |
| Multi-step voice journeys | `src/lib/voice-journeys.ts`, `voice-journey-run.ts`, `/talk` | tested (14 tests); rules-based |
| Public talk page | `src/routes/talk.$biz.tsx`, `talk-desk.ts`, `talk-biz.ts` | deployed; answers from fixed desk text |
| WhatsApp business knowledge | `whatsapp/smooth-responder-v36/bizvoice.ts` | deployed in bot code; rules-based knowledge |
| WhatsApp audio replies | `whatsapp/smooth-responder-v36/tts.ts` | **not active**: needs `SARVAM_API_KEY` (not approved); daily cap in `bz_tts_usage` |
| Business tables | `supabase/migrations/20261204200000_bharosa_voice_ai.sql` (`bz_businesses`, `bz_staff`, `bz_kb`, `bz_leads`, `bz_reports`, `bz_state`, `bz_tts_usage`) | **applied status unknown from here**; owner registration of businesses still listed as waiting |
| Hospital desk | `src/lib/hospital-desk.ts`, `src/components/hospital/*` | deployed; not a voice-AI screen |
| Live streaming (Gemini Live or similar) | none | **not built** |
| Telephony / PSTN calls | none | **not built**; not promised (issue #673) |

Gaps against the issues: no streaming voice, no barge-in, no per-turn conversation memory, no structured multi-intent plan, no allowlisted tool layer shared by all departments, no organisation-scoped session token.

## 2. One architecture (built in this branch: `src/lib/ai-core/`)
- `plan.ts`: one plan format for every department (languages te/hi/en, urgency, intents, missing details, reply, tool calls). Per-department tool allowlist `DEPT_TOOLS`. Write tools always need a confirmation tap. Unknown tools are dropped.
- `safety.ts`: rules that do not depend on the model. Emergency words force escalation and the fixed 108 line. A reply with a number that no source contains is replaced by a safe "not confirmed" line.
- `prompt.ts`: versioned instruction (`PROMPT_VERSION`), common rules plus one short text per department.
- `speak.ts`: spoken-text preparation (rupee sign spelled out, markdown and links removed, capped at a sentence) and TTS language tags.
- Tests: `src/lib/ai-core/ai-core.test.ts` (13 passing).

Still to build on top of this core (proposed, not built):
1. A server route that sends one turn to the free model with `buildInstruction`, parses with `parsePlan`, runs `applySafety`, and returns a plan. Uses `callBestFree` (existing free key). Not deployed.
2. Conversation memory per session (short, scoped, no medical detail in URLs).
3. Tool executor: each allowlisted tool maps to an existing backend RPC or screen. A tool is "real" only after its backend returns success.
4. Owner training centre (#674): draft knowledge from owner input, reviewed and versioned, tenant-isolated.
5. Streaming voice (Gemini Live or equivalent): evaluated only after approval, because it needs a paid or quota check, server-side credentials and privacy review.

## 3. Test status
- New core: 13 of 13 passing.
- Whole `src/lib` suite on main, before this branch: 1444 passing, **31 failing** (pre-existing, in files this branch does not touch: e.g. `whatsapp-export`, `wa-ops`, `temple`, `push-plan`). Not fixed here; listed as a blocker to clear before the next PR is merged.

## 4. Approvals needed (nothing below has been spent or deployed)
- Any paid AI, streaming voice or audio service (Sarvam, Gemini Live, telephony): owner approval and a cost estimate first.
- Real customer audio or health data: privacy review first. Synthetic inputs only until then.
- Production deployment of any part: owner's written OK.
- Live pharmacy or business tests with real shops: owner consent per shop.

## 5. Coordination
- ChatGPT: training instructions, evaluation sets and independent review are requested in the issues. This session has no direct channel to ChatGPT; the owner or the coordinator must pass the requests across.
- Evaluation targets from the issues (200 patient cases, 500 hospital scenarios, 100 difficult conversations, 50 negotiation/complaint cases) are targets, not results. No result is claimed.
