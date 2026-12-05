# Vital Check notifications: connection contract

Not active and no messages sent by this change. There is no configured n8n endpoint/credential in the repository. Import `vital-daily-scheduler.json` into the existing n8n instance, verify the deployed app URL, and keep it inactive until the receiver and credentials below pass testing. Native n8n node versions must be checked against the installed version at import.

## n8n has no Vault access (WhatsApp Vault pilot rule, 5 Dec 2026)
- n8n holds NO Supabase URL, anon/service key, database (Postgres) or Storage credential. Only two secrets live in n8n: the scheduler bearer (`VITAL_CRON_SECRET`, sent to the app) and the receiver bearer (`VITAL_N8N_SECRET`, checked by the receiver), plus the Meta WhatsApp token the receiver sends with.
- n8n never receives documents, file names, storage paths or signed links. The receiver body is built by `vitalReceiverBody` in `src/lib/vital-delivery.server.ts` (tested): aggregate numbers only when the patient switched Sheets sharing on, and a fixed app path `/my-health#vital-check`.
- Patient document upload and retrieval stay inside the signed-in app (RLS). WhatsApp only says "your report is ready, open Fingertip".
- Consent, confirmed phone and STOP are checked BY THE APP immediately before each POST (fresh `vital_preferences` read, `wa_contacts.opted_in` and `opted_out_at`). The receiver must not get a database credential to re-check them. `src/lib/vital-delivery.test.ts` fails if a workflow export here contains a Supabase/Postgres/Storage node, an embedded credential or any URL other than the app's `/api/vital-daily`.

Deployment secrets (Lovable server runtime, never `VITE_*`):
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for server-only scheduled access (app server only; never copied into n8n).
- `VITAL_CRON_SECRET`: random scheduler bearer token. In n8n create an HTTP Header Auth credential, header `Authorization`, value `Bearer <secret>`, attach to Deliver next batch.
- `VITAL_N8N_WEBHOOK_URL`: HTTPS URL of your existing workflow's authenticated Vital receiver.
- `VITAL_N8N_SECRET`: a separate random bearer token checked by that receiver before parsing data.

The scheduler runs at 07:00 Asia/Kolkata, POSTs `/api/vital-daily` with `{}` and loops with `{after:nextCursor}` until null. It requests yesterday's completed India day only. Check `failed` in each response and retry the same day's batch (the same receiver idempotency key is reused). App server timeouts may require a smaller batch size on your hosting plan.

Receiver requirements before activation:
1. Reject missing/wrong bearer credentials. Only the configured trusted app calls it. Never make a public Google Sheet.
2. Persistently deduplicate `id`/`Idempotency-Key` before any action; acknowledgements must be `{accepted:true,id:<same id>}` only after processing. Retries must not append duplicate rows or send duplicate WhatsApp messages. Preserve dedupe state across workflow restarts.
3. If `sheets` is non-null, upsert one row per `{patient_ref,day,metric,method,source}`. Columns: patient_ref, day, time_zone, metric, method, source, unit, reading_count, minimum, maximum, latest. If `sheets` is null, save **no health values**. Do not add name, phone, prescription, raw frames or audio columns. Restrict Sheet access to the intended owner.
4. If `whatsapp` is non-null, send only the approved utility template `vital_daily_report_ready`, with a button to the existing app's `/my-health#vital-check`. Suggested template text: “Your daily Fingertip report is ready. Open Fingertip to view it.” No measured values, diagnoses or abnormal-value alerts. Obtain template approval before activation. Keep existing test-recipient and live-send gates from smooth-responder. The app has already checked `wa_contacts.opted_in`/`opted_out_at` (STOP) and the confirmed phone just before the POST; the receiver sends at once (no queue of later sends) and keeps no recipient list of its own. Never send to a number from an unverified profile field; the app only emits a Supabase-confirmed phone linked to an active WhatsApp opt-in.
5. Do not re-check consent with a database credential (n8n has none): the app re-reads `vital_preferences.enabled`, `share_workflow` and `whatsapp_daily` for every attempt and sends nothing after withdrawal. The receiver acts on a request immediately and keeps no health-bearing retry queue. In-flight external copies already accepted may remain; patient deletion text explicitly requires deletion of external copies too.
6. Minimise n8n execution retention: disable successful payload storage, avoid payload logging, restrict failed-execution access and retention. Keep secrets in credentials, not exported workflow JSON. Revocation and deletion must also clean up external copies/queued jobs.

The app uses a database lease and per-patient/day dedupe key. This is at-least-once delivery to the receiver; exactly-once messaging depends on the receiver's persistent idempotency handling. A 2xx response without the matching acknowledgment is treated as failure. Redirects are rejected. Failures do not log patient data or secrets.

Verify two users, sharing off/on independently of WhatsApp, no confirmed phone, WhatsApp STOP, consent withdrawal, duplicate cron runs, remote timeout after acceptance, failed Google write and external deletion. Do not activate until these pass with your actual connected workflow.
