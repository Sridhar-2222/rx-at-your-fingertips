// Test-copy adapter (not wired into the live bot, not deployed).
// Maps rows shaped like the real tables into the Business list used by
// wa-bizmenu-session.ts. Real tables (from migrations):
//   public.businesses        (id, legal_name)
//   public.business_members  (business_id, user_id, role)  role: owner | admin | staff
// There is NO per-person WhatsApp code in the database yet. The code in this
// adapter is a placeholder that must come from a new table (needs owner OK).

import type { Business } from "./wa-bizmenu-session";
import type { Member } from "./wa-bizmenu";

export type BusinessRow = { id: string; legal_name: string };
export type MemberRow = { business_id: string; user_id: string; role: "owner" | "admin" | "staff" };

/** code_for(user_id) must return the 4-digit code for that person; null = not set up yet. */
export function toBusinesses(
  businesses: BusinessRow[],
  members: MemberRow[],
  codeFor: (userId: string) => string | null,
): Business[] {
  return businesses.map((b) => {
    const rows = members.filter((m) => m.business_id === b.id);
    let worker = 0;
    const out: { code: string; member: Member }[] = [];
    for (const r of rows) {
      const code = codeFor(r.user_id);
      if (!code) continue; // no code yet: this person cannot log in on WhatsApp
      const member: Member = r.role === "owner" ? { kind: "owner" } : { kind: "worker", n: ++worker };
      out.push({ code, member });
    }
    return { name: b.legal_name, members: out };
  });
}
