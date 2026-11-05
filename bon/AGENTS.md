# BON application

This is an independent Next.js application. Keep every BON change inside bon/.
Never change root scripts, Rx routes, existing migrations, Lovable configuration,
or another agent's branch. Do not merge this branch into the live main branch.

Use a separate BON Supabase project. No healthcare records or secrets are copied.
Server requests use the caller's session and publishable key, never service role.
Every tenant table needs RLS and explicit grants. Tenant IDs from URLs are untrusted.
Keep privileged helpers in bon_private, fix search_path, check auth.uid(), and
revoke PUBLIC execution. Mutations that affect balances must be transactional.
No claim of GST compliance, automated payroll, OCR, or WhatsApp delivery until
those workflows are implemented and tested. Record limitations in README.md.

Run npm run check, npm run test:e2e and npm audit before committing.
