# Fingertip launch checklist

Status: working list. Nothing here is live. Live steps (merge to main, Lovable publish, Supabase deploy, bot deploy, live WhatsApp sending) each need the owner's written OK.

## A. Build (on branches, tested locally)
- [ ] Simple front screen: four big choices (Medicine, Auto, Job, Shop), voice-first, no long text
- [ ] Elderly auto screen: Call an auto, Call my family, Emergency 108 (nothing else on the page)
- [ ] Helper: person picks a helper once; taps and speaks to contact them; helper sees only ride details
- [ ] Voice relay: voice note goes to the assigned driver or chosen helper only, with a short text line
- [ ] Bot menu 1 to 9 and login by name and code (prototype done, tests passing)
- [ ] App-first notice: phone notification plus an "Open WhatsApp" button with a pre-filled message (no medicine words)
- [ ] Owner-issued one-time code for workers who can't log in on WhatsApp
- [ ] Shop unlock with 15-minute idle lock (agreed design, not built)
- [ ] Chemist daily work: photo of bills in the app, stock and profit view, alerts (not built)
- [ ] Job posting by a relative for a worker (not built)

## B. Test before launch
- [ ] One real test per persona: elderly person, auto driver, chemist, relative posting a job
- [ ] Each person completes their task without help; note every stop
- [ ] Phone check on a low-end Android phone and on a slow connection
- [ ] Voice works in Telugu and English; text fallback works if voice fails
- [ ] Medicine rule check: no medicine names, amounts or bills in any WhatsApp message
- [ ] Privacy check: nothing shared with a helper or driver without the person's tap

## C. Approvals (owner, in writing)
- [ ] Approve the app-first flow in the plan
- [ ] Approve the front screen and the elderly screen wording
- [ ] Merge to main (GitHub) and publish in Lovable (owner presses Publish)
- [ ] Bot deploy and live WhatsApp sending
- [ ] Turn on phone secrets (VAPID, cron) only when reminders are ready

## D. HOLD for review (not blocking build)
- [ ] WhatsApp message cost: the India rate, and whether user-started messages are free
- [ ] Who pays proactive message fees, and the monthly cap per person
- [ ] Whether to charge anyone for messages (decision: free core, no service pause)
- [ ] Paid optional plan: price and contents
- [ ] Consumer-protection and data-protection check (legal review)
- [ ] Meta template approval for any template message
- [ ] Group chat for three-way voice (unverified in Meta docs)
- [ ] Bill photos through the bot (WhatsApp policy grey area; app route stays default)

## E. Blocked outside our control
- [ ] GitHub Actions billing (CI cannot run on GitHub until cleared)
- [ ] Supabase connector access on the account that owns the project
- [ ] Google key rules after September 2026
