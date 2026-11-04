# Photo reader 502/504 — findings and proposed next step

## Findings (read-only)
1. The server logs only go back one hour, so the 07:50–08:05 calls are gone. The only reader calls still in the logs are at 08:33 UTC: two POSTs to /api/gemma-read that returned **504 "timeout"**, which means Google did not answer in time. No "[gemma] provider status" or "[gemma] unexpected" line was logged for them.
2. Google's error reason can't be seen. The reader logs only the status number, never Google's message. A rejected key (401/403) shows up as 503 not_configured, so a 502 means one of these:
   - Google sent back a different error (for example 400 for a bad setting such as the thinking setting, 404 for an unknown model, 429 for a limit, or 5xx for a fault on Google's side).
   - Google answered with something unusable or cut off. That case writes no log line at all.
3. The published site picks up a changed secret only when you next publish. The preview picks it up right away.
4. GEMINI_API_KEY: **yes**. GEMMA_API_KEY: **no**, so no old key is overriding the new one.

## Proposed next step (needs your approval; nothing is published)
- Make the reader log Google's status, error reason and short message (never the key) for every failure, including unusable answers.
- Run one call from the preview with a made-up photo to get the exact reason. If the reason is the thinking setting or the model name, fix that one setting.
- Leave the timeout as it is unless the logs show Google is just slow.
- Republishing stays your decision.
