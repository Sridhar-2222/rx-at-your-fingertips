# Hospital plan: patient registration + Patient Vault, all on WhatsApp (owner, 28 Nov 2026)

Owner: "Keep only patient registration and patient vault, and entire plan in WhatsApp." Reuse what exists
(patient_register, patient vault, forward-to-save, reminders, bot smooth-responder). Light: join existing parts to bot words.
Everything else for hospitals (desk, lab, pharmacy, accounts, departments) stays hidden.

## 1. Registration (hospital staff on WhatsApp)
- Staff number linked to the hospital sends `REG` then one line: "Sridhar 55 Karimnagar 9876543210" (text or voice note).
- Bot saves to that hospital's patient_register (staff confirms consent in reply) and answers with a patient code (PA SRI 1).
- Reply = one "opening page" box (owner rule): from (hospital), to (patient) with role, code, link, what is needed; admin gets both sides.

## 2. Patient Vault (patient on WhatsApp)
- After REG the patient gets: "Your health vault is ready. Reply YES to open." Nothing opens without YES.
- Patient forwards reports / prescription photos / PDFs → saved in own vault (files only).
- Hospital can add a patient's report to that vault.
- `MY` → numbered list of saved papers; a number → file sent back.
- Reminders: hospital sets "Review visit 5 Dec" → WhatsApp reminder to the patient.
- `HELP` → 108 + the hospital's emergency number.

## 3. Edit patient page (hospital / admin, on screen, no developer)
- Hospital name, logo, welcome line; emergency numbers and emergency-services note; departments and specialities; numbers for front office, OP, pharmacy, lab, ambulance (a pharmacy is only a number to call); promo video links (https); which buttons/words the patient sees, their order and wording (te/en).
- Same settings drive the bot's reply texts and the app's Patient Vault page.

## Rules
- Rule 00: no medicine names, orders, bills, payments or medicine lists on WhatsApp. Prescriptions only as files in the vault.
- Each patient sees only own vault; each hospital only own patients (existing RLS).
- Test with HDEMO and 2–3 family phones first. No DB change, deploy, merge or publish without owner's written OK.

## Steps (one PR each)
1. Bot `REG` → patient_register + code + opening-page reply.
2. Patient YES → vault; forward-to-save into patient vault; `MY`, number → file.
3. Hospital adds report; reminders; `HELP`.
4. Edit patient page screen (settings table + bot texts read from it).
5. Test on HDEMO, then one real hospital.
