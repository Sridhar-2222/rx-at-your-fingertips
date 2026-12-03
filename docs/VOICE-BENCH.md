# Voice routing benchmark (issue #579, lane B)

Measures `voiceCommand` (role/navigation commands from transcribed speech) on `fixtures/voice/heldout.jsonl`: 82 hand-written synthetic text cases (te 27, hi 24, en 26, mixed 5), 52 positives and 30 negatives (questions or statements that merely mention temple, job, circle, pujari or menu).

| Date | Change | Command recall | False hijack of non-commands |
|---|---|---|---|
| 3 Dec 2026 | baseline (milestone 1 router) | 28 / 52 (54%) | 18 / 30 (60%) |
| 3 Dec 2026 | information/question/past-tense guard, wider topic phrases, navigation needs a cue | 52 / 52 | 0 / 30 |

Caveats, stated plainly:
- The same 82 cases were used to find and fix the faults, so 52/52 is not an unbiased accuracy figure. An independent unseen set (from #578) is required before any claim.
- These are typed transcripts, not audio. Speech-recognition accuracy on Telangana Telugu and Hindi is unmeasured and manual verification with an authorized test sender is pending.
- The 5,000-scenario library (`scenarios.jsonl`) is generated from templates and is a regression set only; it scored 100% while this held-out set scored 54%/60%, which is why it must not be quoted as accuracy.

Run: `bash scripts/bot-test.sh whatsapp/smooth-responder-v36` (prints `HELDOUT recall … false-hijack …`).
