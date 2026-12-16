# WhatsApp Flows (screens inside WhatsApp)

Owner, 16 Dec 2026: "Yes, please" — start with one simple Flow, the job-seeker sign-up form.
Flows are created and published by the owner in WhatsApp Manager (our rule: no Meta account changes by an assistant).
No medicine, stock, bill or order data may ever go into a Flow.

## job-seeker-signup.json

One screen: name, age (optional), village / area, work type (the bot's 57 work types, from `pani.ts` WORKS), when
(today / tomorrow / every day). No endpoint: the answers come back to the bot as a normal message
(`interactive.nfm_reply.response_json` with `form: "pn_signup"`). The bot does not handle that reply yet; it is built
and tested after the Flow is published and its Flow ID is known. Regenerate after changing WORKS.

### Steps to publish (owner)

1. WhatsApp Manager → Account tools → Flows → Create Flow.
2. Name: `job_seeker_signup`. Category: Sign up. Template: none (blank).
3. In the editor, replace all JSON with the contents of `job-seeker-signup.json`. Check the preview on the right.
4. Save → Publish. (A published Flow cannot be edited; changes need a new Flow.)
5. Send the Flow ID (a number shown on the Flow's page) to CLAUDE X. Never send tokens or keys.

## fingertip-ai.json (owner, 16 Dec 2026: one form with all sections; name "Fingertip AI", not "Rx", because most products are not pharmacy)

Menu changed by owner 16 Dec: పని & బిజినెస్ (పని కావాలి, ఉద్యోగం కావాలి, బిజినెస్ గ్రూప్), గుడి AI, భరోసే ఫార్మా (కెమిస్ట్, డిస్ట్రిబ్యూటర్), భరోసే పేషెంట్, భరోసే హాస్పిటల్.
EMPLOYER (employer_signup), TEMPLE_GROUP (temple_group), TEMPLE_AI (temple_ask: a question, answered in chat),
CHEMIST (chemist_signup: shop, owner, area only), PATIENT (patient_signup: name, area only). No health, medicine,
stock or bill fields. Publish as `fingertip_ai`, category Sign up. Regenerate after changing WORKS.
