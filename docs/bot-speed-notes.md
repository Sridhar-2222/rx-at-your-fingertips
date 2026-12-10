# Bot speed change: residual risk, instrumentation design, rollback (offline, v36 source only)

Status: source + synthetic tests only. Not applied to v107/v167. No live figures.

## Delivery guarantee (at-least-once, NOT exactly-once)
- Crash/failure after Meta accepts the reply but before finishEvent/recordOutbound is durable => the event fails and a retry re-sends. Tested (speed_semantics_test.ts "crash after acceptance").
- STOP committed after the contact read began but before the send: that one in-flight reply is still sent (same window as the old read->send code). The number stays opted out and every later message sends nothing. Tested.
- Safe recovery: keep replies idempotent and non-transactional; never put money, order, or one-time-code creation in a re-sendable reply; operator can find affected events by intent label and outbound log.
## Consent vs metadata
- Consent (opted_in) writes: STOP and first-contact are awaited before the reply; first contact is create-only (ifAbsent) so it cannot undo a STOP.
- Nonessential metadata (lang on existing contacts): deferred, one retry, failure never fails or re-sends; the event intent gets "+contact_write_failed" (tested to reach finishEvent; persisted wherever finishEvent persists intent, to be confirmed on the live store).
## Instrumentation design (duration only, no content)
- Per event record: path label (hi/row/word/stop/other), ms for claim, archive, getContact, guard, reply-build, send, finish; no text, numbers, or payload.
- Log as one structured line per event; compute p50/p95 per path offline. Needs live Z access; not built into v107.
## Rollback
- Change is confined to bot.ts (processPayload, upsertContact opts) and handler.ts (processRow Promise.all). Revert = redeploy previous loader/bundle; no schema change. Apply only after Z supplies v167 bundle, v107 checksum and v106 mapping.
## Not done
- Per-path same-workload p50/p95 harness (bench_test.ts has the mixed-workload run only).

## Evaluation for 7574694845 (design only; no code change in this step)
### Fresh consent check immediately before dispatch
- Cost: one extra getContact round trip per reply (~one dependency call, the same size as the saving from the speculative read), so it would cancel most of the gain for routine messages.
- Benefit: shrinks the STOP window from (read -> send) to (re-read -> send); it can never reach zero, because a send already handed to Meta cannot be recalled. Already-in-flight external sends are unavoidable.
- Cheaper option: re-read only when the speculative read is older than a threshold or when a STOP for that number was seen by this worker (in-memory flag); no extra round trip in the common case.
- Per-contact ordering: a conditional claim (claim only if no earlier unfinished event for the same number) would serialise same-number events; it trades speed under bursts for ordering, and needs a DB change (not authorised).
### Ambiguous Meta acceptance (timeout/crash after send)
- Design: write an outbound row with status "sending" + a deterministic key (event id + reply index) BEFORE the send; update to the Meta id after. On retry, a row still "sending" is quarantined (not re-sent) and surfaced for reconciliation against Meta's status webhook; a row with an id is skipped.
- Tradeoff: this converts duplicate replies into possible lost replies (at-most-once for ambiguous cases) at the cost of one extra write before each send. Neither choice is exactly-once. Needs an outbound-table change and owner decision; not built.
### Still open
- Label persistence verified against the fixture store only for the intent argument; the live store is unchecked.
- Per-path same-workload p50/p95 harness not yet built.

## Built (owner "go ahead and fix", 10 Dec): optional send ledger
- BotStore.outbound?{begin,done}: begin(key=event id + reply index) before each send; "sending" => quarantined (not re-sent, status "quarantined"), "sent" => skipped. Tests: 4 ledger tests (437 pass).
- INERT in production: the real store (handler.ts) does not implement `outbound` and no table/migration exists, so behaviour is unchanged until an outbound-state table is approved and applied by the owner. Tradeoff stands: duplicates become possible lost replies; reconciliation against Meta status is still to be built.
