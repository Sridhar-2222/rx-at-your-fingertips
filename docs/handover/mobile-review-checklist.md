# Real-account mobile review: checklist

For the owner, on a phone, reviewing draft PR #22 (branch `claude/rx-at-your-fingertips-13x5ia`).

**How to open it:** Lovable normally previews only the branch it is connected to (usually `main`), and this branch is not merged.
- If your Lovable project lets you switch to another GitHub branch, switch to this one.
- Otherwise, choosing to merge first (so it shows in the preview) is your call. Claude will not merge.

The branch uses the same Supabase project as `main`, so anything you save is saved for real. Use only test shops and test patients, never real patient data.

Each step says what to tap and what you should see. Mark ✅ or ❌ and add a note on PR #22.

## Before you start
- [ ] Open the preview on your phone. Tap **English / తెలుగు** at the top right and check that the page switches language. Try every step below in Telugu at least once.
- [ ] Use test accounts only. If you don't have one for a role, create one on **Create account** and choose that role on the Welcome screen.

## 1. Chemist (e.g. the Mega Pharmacy owner account)
- [ ] Sign in. You land on **My pharmacy** with 5 big tiles: Shop stock, Purchase & sales, Shortage list, Orders & bills, Learning videos.
- [ ] Tap each tile. Every screen has **← My home** at the top, and tapping it brings you back.
- [ ] Open **Staff and details**. The staff list opens below. Adding or removing staff still works.
- [ ] **My details:** change your name and tap Save. You should see "Saving…", then "Saved".
- [ ] **Shop stock:** add one test item with photos. The list shows a spinner while loading.

## 2. Distributor
- [ ] Sign in with a distributor test account. The heading is **My distribution business**, with 3 tiles: Orders & bills, Upload stock file, Learning videos.
- [ ] **Orders & bills:** accept or decline a pending chemist link. If it fails, a red message now appears under the list. Before this change nothing happened.
- [ ] **Upload stock file:** download the template and upload it.

## 3. Hospital
- [ ] Sign in with a hospital test account. The heading is **My hospital**, with tiles: Hospital profile, Hospital list, Learning videos.
- [ ] Tap **Hospital profile**. The form opens with **Hospital** already selected. Save a test profile and look for "✓ Profile saved."

## 4. Doctor
- [ ] Sign in with a doctor test account. The heading is **My clinic**, with tiles: My doctor profile, Hospital list, Learning videos.
- [ ] Tap **My doctor profile**. The form opens with **Doctor** selected.

## 5. Patient
- [ ] Sign in with a patient test account. The heading is **My health home**, with tiles: My medicines, Find a doctor, Hospital list, Learning videos.
- [ ] Tap **Find a doctor**. While no doctor has published a profile, you see **"Doctor profiles are not available yet"** with an **Open hospital list** button. You should **not** see a "My profile" form.
- [ ] Type a search that matches nothing (once some profiles exist). You see "No doctor or hospital matches your search" and a **Clear search** button.

## 6. Poor network (any account)
- [ ] Turn on airplane mode. A red bar appears at the bottom: "No internet…".
- [ ] Turn airplane mode off. The bar changes to "Back online." and goes away.
- [ ] With a weak signal, a page that is still loading after 8 seconds says "Still loading. The network looks slow."
- [ ] If a page fails to load, it shows **Try again**, and tapping it reloads.

## 7. Dashboards
- [ ] Open **Dashboards** (footer) and then each role. Items marked **Working** have an **Open** button that goes to the real screen. GST bills, medicine search, patient QR and Hospital Chemist still say Coming soon / Not connected.

## 8. Other
- [ ] Open a wrong address, e.g. `/abcd`. You see a 404 page in your language with a **Go home** button.
- [ ] On a small phone (360px wide), the header fits on one line. Sign out is an icon there; on wider screens it also shows the words.

## How to report
Comment on PR #22 with the step number and what you saw. A screenshot helps. Claude watches the PR and will fix what it can on the branch.
