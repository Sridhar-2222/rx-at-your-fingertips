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
