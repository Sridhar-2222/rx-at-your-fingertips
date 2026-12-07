# హాస్పిటల్ AI (Hospital AI) — Workspace 1: Patient Vault + Departments

This document describes what is built today for hospitals in Rx Fingertip, focusing on **workspace 1, "Patient Vault +
departments"**. It is written so it can be pasted into Meta AI (or another assistant) to design the next steps. It contains
no passwords, keys, personal phone numbers or real patient data.

---

## 0. Instruction to give Meta AI (copy this first)

> You are helping me design "హాస్పిటల్ AI (Hospital AI)", workspace 1: Patient Vault + hospital departments, for small and
> mid-size hospitals and clinics in Telangana (start: Karimnagar). Below is what already exists. Keep the same safety
> rules. Answer in simple Telugu and English. RULES you must not break:
> - No medicine names, medicine orders, bills, payments or medicine lists on WhatsApp. Prescriptions travel only as files saved in the patient's own vault.
> - Each patient sees only their own vault.
> - Each hospital sees only its own patients.
> - Inside a hospital, each staff member sees only what their department needs.
> - Nothing opens in a patient's vault without the patient's YES.
> - The app never gives medical advice; emergencies always point to 108.

---

## 1. The five Hospital AI workspaces (audit, 6 Dec 2026)

| # | Workspace | Status |
|---|---|---|
| **1** | **Patient Vault + departments** | **Partial: the main parts are built; joining them together is the open work** |
| 2 | Emergency staff + recruitment | Partial (jobs exist; emergency roster missing) |
| 3 | Department circles | Partial (circles exist; per-department videos and training missing) |
| 4 | Hospital Vault (staff upload codes, revisions, restricted retrieval) | Missing |
| 5 | Voice patient registration | Missing as its own screen (voice fill exists in the patient register) |

**Hospital AI home** (`/hospital-home`, Telugu first) shows the live tiles: Bharose Store and Department circles, plus a
WhatsApp button ("Hi Hospital"). The planned tiles (emergency staff, hospital store, voice registration) are hidden; they show
greyed out only in demo mode (`?demo=1`).

**Important today:** the site is in **bot-only mode**. Most web pages show "use WhatsApp" instead of their screen, and only
listed pages stay open (the hospital home is one of them). The hospital desk screens described below are built, and their
database rules are live, but they are hidden on the website until the owner turns them back on.

---

## 2. Workspace 1 in one picture

```
            HOSPITAL (business account; owner / admin / staff)
                              │
   ┌──────────────────────────┼─────────────────────────────┐
   │                          │                             │
 PATIENT REGISTER        HOSPITAL DESK                PATIENT PAGE SETTINGS
 (who the patients are)  (departments + visits)       (what patients see)
   │                          │                             │
   │   ┌──────────┬───────────┼──────────┬──────────┐       │
   │   OP desk   Emergency   IP ward    Lab /      Pharmacy │
   │   (token,   (token)     (bed,      Radiology  worklist │
   │   consult)              notes,     worklist            │
   │                         discharge)                     │
   │                          │                             │
   └──────────────► REMINDERS (review visit) ◄──────────────┘
                              │
                     PATIENT VAULT (patient's own)
          reports / prescription photos / PDFs, shared only with consent
```

---

## 3. Patient register (`/patient-register`)

- **Who uses it:** hospital, clinic and chemist staff (the "Patients" button).
- **Fields (all optional, at least one needed):**
  - name, age, sex
  - conditions (from a fixed list)
  - height (cm or feet), weight
  - phone
  - food habit (veg / egg / non-veg)
  - note
- **Voice fill:** staff say one line in Telugu or English, for example "Sridhar 55 male diabetes 170 cm 72 kg 98…". The page fills the fields, and staff check them before saving.
- **Staff consent tick** before saving. Who gave consent, and when, is recorded and cannot be changed afterwards.
- **Also on this screen:**
  - Body mass index (BMI) is shown.
  - Search, and edit.
  - Only the owner or an admin can delete.
- **"Diet chart"** opens the diet plan with only the first condition, age group, food habit, sex, weight and height. The name and phone are never passed.
- **Share per patient:** opens the phone's own Share list.
- **Data rules:** table `patient_register`. Members of the same hospital read, add and edit. Visitors get nothing.

## 4. Hospital desk (`/hospital-desk`) — departments

**Departments tab:**
- A hospital starts with ready-made departments: **OP, Emergency, IP Ward, Lab, Radiology, Pharmacy, Admin**.
- A clinic starts with OP and Pharmacy.
- The owner or an admin places staff in departments.

**OP / Emergency tab:**
- A **token** per department per day, taken from the patient register.
- Consultation by voice.
- Medicines written in a consultation become **pharmacy orders**.
- Tests become **lab / radiology orders**.
- Saving again does not make duplicate orders.
- Prescription text with the hospital name.
- **Admit to IP ward**, with a bed.

**Lab / Radiology / Pharmacy tabs:** their own worklists.
- Staff mark an order "done" and add a note.
- They can attach a report file. Files go to the private storage area `hospital-files` and are viewed or sent only through a 60-second link.

**IP tab:**
- Ward notes.
- A discharge summary drafted with the phone's own Meta AI through the Share list, so the app makes no AI call. A person checks it.
- Discharge.

**Follow-ups tab:** a reminder from the hospital's own WhatsApp (the wa.me link names no medicine).

### Need-to-know access (enforced in the database, not only on screen)

| Person | Sees |
|---|---|
| Hospital owner / admin | Everything in their hospital |
| Staff | Only the departments they are placed in, and those departments' visits |
| Doctor | Keeps seeing the visits they consulted |
| Lab / Radiology / Pharmacy staff | Only orders of their kind, and the visits those orders belong to |
| Visitors / other hospitals | Nothing |

**Tables:**
- `hospital_departments`
- `department_staff`
- `hospital_visits`
- `hospital_orders`
- private bucket `hospital-files`

**Helper checks:** `is_hospital_manager`, `in_department`, `in_department_kind`, `can_see_visit`, `can_treat_visit`.

## 5. Patient page settings (what a hospital's patients see)

One row per hospital (`hospital_patient_page`). The owner or an admin edits it, every member can read it, and visitors get nothing.

**Fields:**
- title
- welcome line (Telugu and English)
- emergency phone and emergency note
- departments (max 30) and specialities (max 30)
- contacts (front office, OP, pharmacy, lab, ambulance). A pharmacy is only a number to call.
- promo video links (https only)
- which words or buttons the patient sees, in what order and with what wording

The same settings are meant to drive both the WhatsApp bot's replies and the patient's page.

## 6. Reminders (`hospital_reminders`)

- Staff set a reminder for a registered patient of the **same hospital**, for example "Review visit 5 Dec".
- **Saved only:** nothing is sent from the screen. Sending on WhatsApp needs an approved WhatsApp message template and the owner's OK.
- Wording is checked (no medicines, orders, bills or payments). The database limits length and dates.
- Any member adds and reads. The owner or an admin deletes.

## 7. Patient Vault (the patient's own)

- **On the website:** My Records (`/my-records`) keeps reports, prescriptions and lab papers.
  - Upload by camera, gallery or "any file / WhatsApp".
  - A patient can **share a record with a joined shop or hospital for 1, 3 or 7 days**. Sharing ends by itself.
- **On WhatsApp:** a person who only uses WhatsApp gets an account for their number automatically, with no email and no password.
  - Forwarding a photo or PDF saves it at once.
  - **UNDO** removes the last save within 1 hour.
  - **MY PAPERS** lists saved papers. A word such as "PAN" finds papers by title.
- **RULE:** each patient sees only their own vault. A hospital sees a patient's record only while the patient's share is active.

## 8. The WhatsApp plan for hospitals (owner, 28 Nov 2026)

The owner's plan: "Keep only patient registration and patient vault, and the entire plan in WhatsApp."

| Step | What | Status |
|---|---|---|
| 1 | Staff send `REG Sridhar 55 Karimnagar 98…` → saved in that hospital's patient register → patient code (e.g. "PA SRI 1") + an "opening page" reply | Database function live (`wa_reg_patient`); built in an older bot version; **not in the current live bot** |
| 2 | Patient gets "Your health vault is ready. Reply YES to open." Forwarded reports go to their own vault; `MY` → list; a number → file back | Vault saving works on WhatsApp for everyday papers; **health-paper flow for hospitals not live** |
| 3 | Hospital adds a report to the patient's vault; reminders; `HELP` → 108 + the hospital's emergency number | Reminder table live (saved only); sending not live |
| 4 | Edit-patient-page screen (settings drive bot texts) | Table live; screen built |
| 5 | Test with the demo hospital (HDEMO) and 2–3 family phones, then one real hospital | **Not done** |

**What the live bot offers a hospital today** (Hi → Hospital):
- Jobs (hire staff)
- My papers (File Bank)
- Seva

Patients get "Hospital & ambulance" (108 and nearby hospital phone numbers).

## 9. What is missing to finish workspace 1

1. Put `REG` back into the live bot, with the opening-page reply and a patient code.
2. Patient YES → hospital-linked vault. The hospital can add a report file to that vault, and the patient can see who added what.
3. Send the review-visit reminders through an approved WhatsApp template. Push notifications in the app are the other option.
4. Turn the hospital desk back on for chosen hospitals (it is hidden by bot-only mode). Test it on phones (it has not been walked through on a real phone).
5. A simple "join this hospital by code or QR" for patients. Not built yet.
6. Fill in the demo hospital's patient page, then onboard one real hospital.

## 10. Safety and privacy rules (keep these)

1. **No medicines on WhatsApp:** no names, orders, order updates, bills, receipts, payments or lists. Prescriptions are files in the patient's own vault only.
2. The patient's consent comes first: the staff consent tick in the register, YES before the vault opens, and time-limited shares.
3. Need-to-know inside the hospital (section 4 table). It is enforced in the database.
4. Report files are private, opened only through short (60-second) links.
5. AI drafts (discharge summaries, diet plans) are made in the phone's own Meta AI, and a person checks them before sending. They contain no name or phone.
6. Always show "Emergency: call 108". The page gives no medical advice.
7. Test with demo data first. Real patient data only after the owner's written OK.

## 11. Ideas to ask Meta AI next

- Telugu wording for the REG reply and the patient's YES message (short, kind, no medicine words).
- A one-page front-desk checklist for a small hospital's first week.
- A list of words OP staff actually say, for the voice consultation (Telugu and English mixed).
- A simple poster or QR text: "Save your hospital papers on WhatsApp".
