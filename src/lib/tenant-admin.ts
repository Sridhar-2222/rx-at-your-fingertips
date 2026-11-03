// Pure rules for the business setup screens (departments, staff pause, web address).
// The database (20261103100000_tenant_foundation) enforces all of these again; this only decides what to show.

export type MemberStatus = "active" | "suspended";

/** Same rule as public.request_business_domain: lower-case, no spaces, trailing dot dropped. */
export function normalizeDomain(v: string): string {
  return v.trim().toLowerCase().replace(/\.+$/, "");
}

const DOMAIN_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
/** Mirrors the SQL check, so the form can refuse obvious mistakes before sending. */
export function isValidDomain(v: string): boolean {
  const d = normalizeDomain(v);
  return d.length <= 253 && DOMAIN_RE.test(d);
}

/** Department names: 1–60 characters after trimming (same as the database). */
export function cleanDepartmentName(v: string): string {
  return v.trim().replace(/\s+/g, " ");
}
export function isValidDepartmentName(v: string): boolean {
  const n = cleanDepartmentName(v);
  return n.length >= 1 && n.length <= 60;
}

/** Can `myRole` pause or restore this person? Same limits as public.set_business_member_status. */
export function canChangeStatus(myRole: string, targetRole: string, isSelf: boolean): boolean {
  if (isSelf || targetRole === "owner") return false;
  if (myRole === "owner") return true;
  return myRole === "admin" && targetRole === "staff";
}

export function isManagerRole(role: string | null | undefined): boolean {
  return role === "owner" || role === "admin";
}

/**
 * True when the server says the tenant-foundation update is not applied yet (missing function, table or column).
 * Screens then show "not switched on yet" instead of an error.
 */
export function isNotLive(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  if (["PGRST202", "PGRST204", "PGRST205", "42703", "42883", "42P01"].includes(err.code ?? ""))
    return true;
  const m = err.message ?? "";
  return /could not find the (function|table)|schema cache|does not exist/i.test(m);
}

export const TENANT_ERRORS = [
  "not_allowed",
  "bad_name",
  "duplicate_name",
  "too_many",
  "not_found",
  "not_member",
  "inactive_department",
  "bad_domain",
  "domain_taken",
  "bad_status",
] as const;
export type TenantError = (typeof TENANT_ERRORS)[number] | "not_live" | "generic";

export function tenantErrorKey(
  err: { message?: string; code?: string } | null | undefined,
): TenantError {
  if (!err) return "generic";
  if (isNotLive(err)) return "not_live";
  const m = err.message ?? "";
  return TENANT_ERRORS.find((k) => m.includes(k)) ?? "generic";
}

/** Map of user id → set of department ids, from member_departments rows. */
export function assignmentMap(
  rows: readonly { user_id: string; department_id: string }[],
): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const r of rows) {
    const set = out.get(r.user_id) ?? new Set<string>();
    set.add(r.department_id);
    out.set(r.user_id, set);
  }
  return out;
}

/** Accepts only a UUID as the ?b= business id, so a bad link shows "not found" instead of a server error. */
export function parseBusinessId(v: unknown): string | undefined {
  return typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
    ? v.toLowerCase()
    : undefined;
}
