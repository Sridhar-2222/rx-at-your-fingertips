# Self-service access: clarification and review

Nothing in this plan has been done yet. No code, database, users, roles or settings were changed while reviewing.

## The rule as I understand it
- Development carries on with the full roadmap: chemist, distributor, patient, hospital and doctor; photo reading for stock, expiry, ordering, bills and ledger, and patient services. No feature is being dropped.
- Nobody needs an administrator's approval to use the app. Anyone can sign up and reach their own workspace right away.
- Security stays in place: each business sees only its own data, patient details stay private, and owner/admin powers stay protected. Nobody gets admin access to everything, and no existing accounts are removed.
- Mega Pharmacy stays as it is now, with fingertrip2027@gmail.com as owner.
- Joining a business that already exists (for example, Mega staff) still needs that business's owner or admin to add the person. That is the business deciding who works there, not a platform gatekeeper.

## Review: anything that still blocks people who should get in
Checked: sign-in page, Welcome screen, My pharmacy page, Shop stock screen, and the workspace-creation rule in the database.

No admin approval is needed anywhere. Sign-up, choosing an account type, and opening your own workspace all work without one. I found four things that can still get in the way:

1. **Duplicate shop names are refused.** A second "Sri Sai Medicals" in another town can't be created because any matching name, in any city, is rejected. This blocks real shops. Proposed fix: allow repeated names. Workspaces are already kept apart by their own ID, so repeated names don't weaken security.
2. **An account type can't be changed.** Once someone picks Patient, or taps "I'm staff, skip", there's no way back to open their own workspace later. The Patient view doesn't show the "Open my own workspace" button. Proposed fix: show that button to everyone who has no workspace, and let people change their account type from My pharmacy.
3. **Email confirmation can stall sign-up.** If confirmation is switched on in Supabase, new users wait for an email. One account, fingertrip2026@gmail.com, is still unconfirmed. This isn't admin approval, but if emails don't arrive, people are stuck. I haven't checked how Supabase is set up. Options: keep confirmation on and check that emails arrive, or turn it off for the pilot. You'd choose this in your Supabase settings.
4. **The wording sounds like a gatekeeper.** The "Waiting for Mega Pharmacy admin" text is still in the app, and the menu says "My pharmacy" even to doctors and patients. Proposed fix: neutral wording like "My workspace", and staff-join text that names no particular shop.

These are intended protections, not blocks, so they stay:
- A limit of 3 workspaces per owner (stops spam). This can be raised.
- Joining an existing business needs that business's owner or admin.
- Shop stock shows only businesses you belong to.

## Once you authorise it
- Fixes 2 and 4: wording and buttons only, no database change.
- Fix 1: one additive database change that relaxes the name rule. No rows are touched.
- Fix 3: your decision in Supabase. I'll only test it.
- Save this rule to project memory, and add tests: a repeated shop name is allowed, an outsider still can't see another business, and a patient can still open a workspace.
