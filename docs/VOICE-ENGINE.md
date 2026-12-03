# Universal Voice Engine (issue #576)

Status: milestone 1 on branch `coord/voice-engine` (draft PR). Not deployed. No spend, no migration.

## What already existed (reused, not rebuilt)
- `handler.ts` VoiceHook (v16): WhatsApp voice note → Meta media download → Gemini → the bot's own words; echo "I heard…"; opt-out and guard-hold respected.
- `src/lib/voice-ai.ts`, `voice-confirm.ts`, `page-audio.ts` (browser side), `docs/VOICE-PLAN.md`.
- Existing flows already read back and need one tap before any write.

## What milestone 1 adds (whatsapp/smooth-responder-v36)
| File | Purpose |
|---|---|
| `voiceengine.ts` | audio MIME/size validation, dedupe + per-number/day/global caps (in-memory), sensitive-speech refusal (OTP, password, Aadhaar, card, 9+ digit runs), role/navigation commands in Telugu (incl. Telangana forms), Hindi, English and romanized/mixed speech, safe-to-speak check for voice replies |
| `languages.ts` | language registry (te, hi, en ready; ta, kn, mr, bn registered, script only), script + romanized detection, mixed-language flag, explicit and automatic language switching, respectful forms (మీరు / आप), politeness and filler stripping |
| `voicecore.ts` | business-neutral core: `BusinessModule` (intents, audiences, write flag), `Tenant`, `VoiceRegistry`, `routeVoice`, tenant-scoped accessor. Reads run, writes return a read-back confirmation, customers never get staff operations, a tenant only sees its own module and data |
| `voiceconv.ts` | stage 2: tenant+person-scoped conversation memory (20 min, 8 turns, secrets hidden), follow-up resolution ("అది / वो वाला / that one"), per-tenant FAQ retrieval (no model, never from another business, no guess on weak match), polite follow-up questions and read-back in te/hi/en |
| `fixtures/voice/` | synthetic ogg/opus audio (tone, 70 s silence) and `scenarios.jsonl`, 5,000 unique synthetic transcripts (te 1546, hi 1341, en 1284, mixed 809, future 8, any 12), built by `scripts/gen-voice-scenarios.mjs` |
| handler.ts | VoiceHook now applies the guard, MIME checks, a 10 s download timeout, sensitive filtering and the command mapping; prompt asks for role words and refuses secrets |

## Adding a business or a language
- Business: register a `BusinessModule` and `onboard` a `Tenant`. No change to the engine.
- Language: add one entry to `LANGS` and its phrase lists.

## Honest limits
- The 5,000 scenarios are synthetic transcripts generated from templates: they regression-test routing, detection, switching and safety. They do not measure speech-recognition accuracy; real Telangana Telugu / Hindi audio verification is PENDING (needs an authorized test sender).
- Guard state is per running instance; durable consent and audit need a migration (needs approval).
- Voice replies (text-to-speech) are policy only (`canSpeak`); no provider is wired, so nothing is spoken and no cost exists.
