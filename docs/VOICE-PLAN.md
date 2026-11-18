# Voice plan: Talk to Fingertip (18 Nov 2026)

Owner's request: voice-based AI that gives every role (patient, chemist, distributor, hospital, practising doctor) a real service end to end, collecting the needed details by **talking, beyond clicking**.

## 1. What already existed before this work

| Piece | What it does | Limit |
|---|---|---|
| Mic button on every page (`voice-assistant.tsx`) | One sentence → a button on the page, or a shop question (stock, expiry, dues, sales) | One-shot only; cannot gather several details |
| Say It on homes (`say-it.tsx`) | One sentence → open a page, order, send a prescription photo, emergency, diet, maps, Google/Gemini | One-shot; the whole order has to be said in one breath |
| Page audio (`page-audio.tsx`) | Reads a page's steps aloud; voice proposes a field value | Help, not a task |
| Voice fill (patient register, hospital consultation, khata) | Fills a form from one sentence | You still have to find the form and fix it by hand |
| Voice Confirm (`voice-confirm.ts`) | Speaks back "photos uploaded", "order sent" | Output only |

**The gap:** nothing *talked with* the person. A real service needs several details, such as which medicines, which shop, how many and any note. People who don't read or type well need to be **asked**, one thing at a time.

## 2. What is built now: step-by-step voice tasks

The app asks a question aloud, listens, understands the answer, asks the next question, then reads everything back. It does the work **only after one tap**. If something isn't understood, it asks again and never guesses.

| Role | Voice task | What happens at the end | Benefit |
|---|---|---|---|
| Patient | Order medicines | Order goes to their joined shop (`submit_preorder`) | No typing, no reading; the shop keeps the medicines ready |
| Everyone | Find nearby help | Opens Google Maps: hospital, lab, pharmacy, doctor, blood bank, ambulance | Fast help in a hurry |
| Chemist, distributor | Ask my shop | Answer is read out: stock, expiry, dues, sales (read-only) | Answers while their hands are busy at the counter |
| Chemist, distributor | Payment reminder | Their own WhatsApp opens with a polite reminder, amount included | Collects dues with no typing and no cost |
| Hospital, clinic, chemist | Register a patient | Saved in the patient register after the consent tick | Details captured while the patient is sitting there |
| Doctor (clinic), hospital | Prescription by voice | A clean typed prescription for WhatsApp or Copy, after "I checked every medicine and dose" | A readable prescription, no handwriting mistakes |

Languages: Telugu, English and Hindi. Answers are understood in all three: "ఐదు వేలు", "five thousand", "1.5 lakh", phone numbers said with spaces, "లేదు / no / नहीं".

Safety rules kept:
- Nothing is done from speech alone.
- Passwords and codes are refused.
- No recording is stored.
- No AI decides any number or medicine.
- Every database action uses the same checked path as the buttons.

## 3. Research: which voice technology, and what it costs

| Option | Telugu | Cost | Privacy | Decision |
|---|---|---|---|---|
| **Phone browser speech** (Chrome Web Speech API) | Yes, via Google speech on Android | **Free** | Chrome may send audio to Google's speech service. On-device mode exists on desktop Chrome but is not on Android yet. | **Use now.** This is what's built. |
| **Phone's voice for reading aloud** (speechSynthesis) | Yes, if the phone has a Google Telugu voice | Free | On the phone | **Use now** |
| Google Gemini API: transcription of WhatsApp voice notes | Likely (language codes supported) | Free tier exists | **Free-tier data may be used to improve Google's products.** Not for patient health details. | Later, only for non-health business voice notes, or on a paid tier |
| **Bhashini** (Government of India) | Yes, built for Indian languages | Reported free for developers (to confirm on bhashini.gov.in) | Government platform | **Best next step** for WhatsApp voice notes and for phones whose browser can't listen. Needs the owner to register and get a key. |
| Sarvam AI (Saaras speech-to-text, Bulbul voice) | Yes, very good Indian voices | About ₹30 per hour of speech, ₹100 free credit | Indian company, paid | Only if pilot users ask for better voices |
| Whisper running on the phone | Weak in Telugu for small models; downloads are large | Free | Fully on the phone | Not now: too heavy for low-cost phones |

## 4. Next steps (in order)

1. **Pilot what's built** with 2 chemists, 1 distributor, 1 clinic and 10 patients. Count how many answers are "asked again". Add the words people really use.
2. **More voice tasks using existing paths:**
   - Patient: "Refill my last order", "When is my order ready?", "Send my prescription photo".
   - Chemist: "Shortage order to distributor", "Today's sales bill".
   - Distributor: "Record money received" (khata draft, posted only after the check).
   - Hospital: "OP token for a patient", "Lab result ready → tell the patient".
   - Doctor: "Save this prescription to the patient's record" (needs the patient's consent link).
3. **WhatsApp voice notes:** a patient sends a voice note to the shop's WhatsApp, it is turned into text (Bhashini), and the same order steps follow. Needs the owner's WhatsApp Business number and a Bhashini key.
4. **Phone call line, later, only if needed:** a missed-call or IVR line for people without smartphones. This is paid (telephony), so the owner decides.

## 5. Problems to expect, and the fix for each

| Problem | Fix |
|---|---|
| Noisy counter, wrong words heard | The "Heard:" line is shown, the app asks again, and big tap choices and a typing box are always there |
| Medicine names misheard | The read-back is required before anything is sent; the shop also checks every order. Later: match against the shop's own stock names. |
| Phone browser can't listen (some phones, iPhone in-app browsers) | The app says so and the person types. Phase 3 adds Bhashini. |
| No Telugu reading voice on the phone | The question is still shown in big text. Tell users to install the Google Telugu voice (Settings → Text-to-speech). |
| Privacy of health details | No recording is kept. Browser speech is labelled honestly. Free AI tiers are never used for patient data. |
| Wrong action from speech | One tap after the read-back is always required. Prescriptions and registrations need a tick. |
| Many users at once | Speech runs on each person's phone, so there is no server cost and nothing to scale |
