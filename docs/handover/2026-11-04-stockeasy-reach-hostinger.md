# StockEasy AI upgrade: Reach dashboards, business analytics, Hostinger kit (4 Nov 2026)

Branch `claude/stockeasy-ai-upgrade-deploy-kwyytz`. Not merged to `main` (main syncs to Lovable).

## Built
- Reach home per role (src/lib/reach-home.ts): doctor 1 button, hospital 3, distributor 2, chemist 3×3, patient 3×3.
  Each opens /reach/<area> with items that open existing screens or say "Not built yet".
- Old task list kept one tap away ("All tasks"). For chemists this now holds the parallel session's
  nine-menu ChemistMenus (main, b9583c1/74fe21d). **Owner decision needed:** keep one set of nine chemist labels.
- /business-analytics (distributor + hospital): Excel/CSV, validated in the browser, never uploaded or saved.
- deploy/hostinger: Node build, nginx, systemd, deploy.sh with automatic rollback, rollback.sh, access checklist;
  .github/workflows/deploy-hostinger.yml (manual, needs 3 secrets).

## Checked (build session)
- 492 unit tests pass, typecheck clean, Lovable build and Node build both succeed.
- Built Node server driven in Chromium at 390 px with synthetic TEST accounts for all five roles
  (all Supabase calls answered locally, no live data): every home, a Reach page per role, role blocking,
  analytics with a CSV holding 3 deliberately bad rows (rejected, totals match a hand calculation), click-through and back.
- deploy.sh / rollback.sh rehearsed against a throwaway folder with a simulated service restart.

## Not done / not verified
- Not deployed: no Hostinger access. aipharmacy.in shows a parked page (A records 3.33.130.190 / 15.197.148.33).
- Not tested with real sign-in against the live Supabase project.
- Doctor/hospital announcements, emergency declarations, appointments, departments, hospital billing,
  WhatsApp patient messaging, GST invoicing, distributor batch/expiry alerts: shown as "Not built yet";
  they need new tables + RLS (a migration for owner approval) and, for WhatsApp, the live-send approval.
- Google Sheets: the 4SAI AppSheet/Sheets pilot is separate; this app has no Sheets connection to preserve.
