# Security basics before the pilot (8 Nov 2026)

Short, plain steps. Each one takes 5–15 minutes in a browser. Tick them off before real chemists and patients use the app.

## 1. Two-step sign-in on every admin account

Anyone who gets into these accounts can see or change everything, so each needs a second step (a code from an app such as Google Authenticator).

- [ ] **Supabase**: supabase.com → your picture (top right) → Account → Security → Multi-factor authentication → Add.
- [ ] **GitHub**: github.com → your picture → Settings → Password and authentication → Enable two-factor authentication.
- [ ] **Lovable**: lovable.dev → Settings → Account → enable two-factor sign-in (or sign in with the Google account that has it).
- [ ] **Meta / WhatsApp Business**: business.facebook.com → Security Centre → Two-factor authentication → Everyone.
- [ ] **Google account** (sridharrenukunta91@gmail.com): myaccount.google.com → Security → 2-Step Verification.

## 2. One backup you have tried to restore

- [ ] Supabase → your project → Database → Backups. The free plan keeps short daily backups only; note what it offers.
- [ ] Once a week, download a copy: Supabase → Database → Backups → Download (or ask Claude to make a data-only export).
- [ ] Once before the pilot, restore a backup into a spare project and check that a shop, its stock and its invoices are there.

## 3. Who can do what

- [ ] Only you are owner of the Supabase project, the GitHub repositories, Lovable and the Meta business.
- [ ] Shop staff are added only by the shop owner, by email (My pharmacy → Team management). Remove staff the same day they leave.
- [ ] Never share the Supabase "service role" key or database password with anyone, including in WhatsApp or email.

## 4. A short privacy note for chemists and patients

The app's /privacy page already says what is collected. Before the pilot, tell each shop in one message:

> Your shop's records are private to your shop. Patients' health records are private to each patient and are shared only when the patient chooses, for 1, 3 or 7 days. Bill photos are kept as proof for your accounts. We never sell data.

## 5. If something leaks or looks wrong

1. Write down what you saw and when (screenshot).
2. Remove the person's access (shop owner removes staff; you remove any admin).
3. In Supabase → Project Settings → API, rotate the keys if a key may have leaked; then update Lovable's settings with the new public key.
4. Tell the affected shop or patient within 72 hours, in plain words.
5. Ask Claude to check the logs and fix the cause before turning access back on.

## Already in place (no action needed)

- The database itself decides who sees what (row-level rules on every table); one shop cannot see another's data.
- Changes go only through checked steps that confirm the person and their role.
- Files are private and open only with links that expire in minutes.
- Accounts must balance; posted entries cannot be edited, only reversed; staff cannot post.
- Bills read from photos need a person to tick "checked against paper".
- Left as built by the owner's decision (8 Nov 2026): the business-code check works without sign-in; Supabase "automatically expose new tables" is on.
