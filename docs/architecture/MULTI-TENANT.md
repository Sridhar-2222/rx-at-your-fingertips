# Fingertip multi-tenant architecture: spec vs. what exists

Written 3 Nov 2026 against the "Fingertip Multi-Tenant Technical Architecture & Developer Implementation Specification".
The spec says: **extend the existing application, do not rebuild it.** Most of the spec already exists in this
repo under different names, so this file maps each spec item to the real table, function or screen, and lists what
migration `20261103100000_tenant_foundation.sql` adds. That migration is **written and tested locally but not applied
to the live database** (it is listed in `supabase/tests/pending-migrations.txt`); applying it needs the owner's yes.

## 1. Name mapping (spec → this codebase)

| Spec | Here | Notes |
|---|---|---|
| `tenants` | `businesses` (`kind`, `legal_name`, **new `status`**) | `kind` = chemist, distributor, hospital, clinic. A new industry adds `kind` values, not tables. |
| `tenant_id` | `business_id` | Every business-owned row carries it; RLS checks it. |
| `profiles` | `profiles` (keyed by `user_id`) | Already exists, owner-only RLS. |
| `tenant_memberships` | `business_members` (**new `status`**) | Primary key `(business_id, user_id)`. |
| `is_tenant_member` / `is_tenant_admin` | `is_business_member` / `is_business_admin` | SECURITY DEFINER, fixed `search_path`, read the membership table (never a browser-supplied id or JWT claim). Now also require an active member of an active business. |
| roles `owner, admin, employee` | `owner, admin, staff` | `staff` = employee. Unchanged. |
| role `manager` | departments (new) | A manager is an admin or a staff member assigned to a department; no new role, so no existing check changes meaning. |
| role `customer` | `patient_shop_links` (QR join with consent) | Customers are deliberately **not** members: a member can see shop records, a customer only sees their own rows. Keep it that way. |
| role `pilot_user` | `pilot_access_codes` + pilot sign-in | Pilot access is a sign-in path, not a role. |
| `departments`, `membership_departments` | `departments`, `member_departments` (new) | Composite FKs keep the department and the member in the same business. |
| `customers`, `customer_transactions` | `patient_shop_links`, `patient_preorders`, `orders`, `bills`, `party_payments`, `stock_movements` | Domain tables already exist; no generic copy is added (it would duplicate data and RLS). |
| `product_submissions` (Chemist Photo Desk) | `chemist_capture_drafts` + private `chemist-captures` bucket | Own drafts only, member check, consent time, photos at `<business>/<draft>/…`, OCR fills only empty fields and a person confirms. |
| `audit_logs` | `audit_logs` | Written by every RPC, readable by business admins. |
| `tenant_settings` | `business_settings` (new) | One JSON object per business, max 16 KB. |
| `tenant_domains` | `business_domains` (new) | Request by owner/admin, verified only by the server. |
| Storage buckets | `shop-photos`, `bill-files`, `rx-scans`, `patient-vault`, `chemist-captures`, `edu-videos` | All private, first folder = owner business/user, short signed URLs, MIME allow-lists per bucket. |

## 2. What the new migration adds

1. **Business status** `active | suspended | closed`. Clients only have SELECT on `businesses`, so only the server or SQL
   can change it. A non-active business loses all member/admin access at once (every policy goes through the helpers),
   and its custom domain stops resolving.
2. **Member status** `active | suspended` via `set_business_member_status` (owner/admin; never the owner, never yourself,
   only the owner can suspend an admin; audited). The row is kept for history.
3. **Helpers narrowed, not rewritten**: `is_business_member`, `is_business_admin`, `member_role`, `can_publish_videos`
   now require active member + active business. The three `shop-photos` storage policies that read
   `business_members` directly now go through `is_business_member`.
4. **Departments**: `save_department` (create/rename/switch off, max 50 per business) and `set_member_department`
   (assign/unassign; switched-off departments refuse new assignments). `in_department(business, department)` is ready
   for future policies such as "only Billing can record a payment". No existing policy uses it yet.
5. **Settings**: `set_business_settings` (owner/admin, JSON object, ≤ 16 KB, audit stores key names only).
6. **Custom domains**: `request_business_domain` / `remove_business_domain` (owner/admin, max 5 per business, unique
   hostname, stored lower-case). Only `service_role` sets `verification_status = 'verified'`, after a DNS check.
   `resolve_business_domain(host)` returns `(business_id, kind, legal_name)` for verified domains of active businesses.
   It is the **only new function anon can call**, because a hostname is public DNS data and picks only which
   business's sign-in page and branding to show. It grants no access: RLS still checks membership on every read.

All new tables: RLS on, SELECT only for signed-in members (domains: admins only), every write through an audited RPC,
`service_role` full access. Tested in `supabase/tests/96_tenant_foundation.sql` (cross-business isolation, role limits,
suspension of member and business, domain spoofing, audit rows).

## 3. Deliberate differences from the spec, and what still needs the owner

| Topic | Decision | Owner action |
|---|---|---|
| Parallel `tenants`/`tenant_memberships` tables | Not created. Two membership systems would split RLS and break every existing screen. | None. |
| Platform administrator | Not built (see `supabase/AGENTS.md`: "Platform admin role does not exist yet"). Status and domain verification are done with SQL / service role for now. | Decide who the platform admins are and what they may see. A platform admin must **not** read tenant records by default; design it as audited support access. |
| Pilot vs. production data | Not mixed into one table with an `environment` column. The spec's stronger option is recommended: a **second Supabase project for the pilot**, same migrations, separate keys. | Approve creating the pilot project (free tier). |
| `FORCE ROW LEVEL SECURITY` | Not added. Tables are owned by `postgres`, which Supabase uses for migrations; the API roles never own tables, so RLS already applies to them. | None. |
| Department-scoped permissions | Data model and `in_department` ready; existing RPCs unchanged. | Name the first rule (for example payments → Billing only). |
| Hosting | The app is built for Cloudflare Workers through Lovable today. A Hostinger VPS needs a Node build target (TanStack Start/Nitro `node-server` preset). Not switched. | Decide whether to move hosting. Config below is ready if so. |

## 4. Request flow with custom domains

1. DNS for `shop.example.com` points to the server (VPS or Cloudflare).
2. Nginx accepts **only** hostnames in its allow-list map (generated from verified `business_domains`) plus the platform
   host; anything else gets connection-closed (444). See `deploy/nginx/fingertip.conf`.
3. The app calls `resolve_business_domain(location.hostname)` to show that business's name and sign-in.
4. The user signs in with Supabase Auth.
5. Every read/write is checked by RLS through `is_business_member` / `is_business_admin`; the hostname is never used as
   proof of anything.

## 5. Applying the migration (owner approval needed)

```sh
# 1. Local proof (throwaway Postgres; no credentials)
PGURL="postgres://postgres@localhost:54329/postgres" scripts/local-db-test.sh        # 334 PASS, 0 FAIL on 3 Nov
PGURL="postgres://postgres@localhost:54329/postgres" scripts/check-dry-run-atomic.sh # 325 passed, atomic in every mode
# 2. Optional read-only rehearsal on live: run supabase/tests/live-dry-run.sql (always rolls back)
# 3. Apply 20261103100000_tenant_foundation.sql, then rename the file to the version the live ledger records
#    and empty pending-migrations.txt (see supabase/AGENTS.md).
```

After applying, regenerate `src/integrations/supabase/types.ts` from the live project (the new tables and functions were
added to it by hand ahead of time, matching the migration).

## 6. Screens

- **/pharmacy → Team management**: a "Paused" badge plus Pause access / Restore access buttons, shown only where
  `canChangeStatus` allows (same rules as the RPC). There is also a link to Business setup for owners and admins.
- **/business-setup?b=<business>** (owners/admins): Departments (add, rename, switch off/on, tick the people in each) and
  Your web address (request, status Waiting for check / Working / Check failed, remove).
- **Before the migration is live** both sections show "Not switched on yet" and the pause buttons stay hidden
  (`isNotLive` recognises PostgREST's missing function/table/column errors), so the existing staff list is unchanged.
- Settings (`business_settings`) has no screen yet.
