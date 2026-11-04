// Which Reach pages a person may open. This only decides what the UI shows; the data on every
// linked screen is still protected by Supabase RLS, which is unchanged.
import type { HomeKind } from "./role-home";

/**
 * A business Reach page opens only for members of a workspace of that kind.
 * The patient pages open for patient accounts and for people with no workspace (personal use).
 */
export function canOpenReach(
  areaKind: HomeKind,
  accountType: string | null | undefined,
  kinds: readonly string[],
): boolean {
  if (areaKind === "patient") return accountType === "patient" || kinds.length === 0;
  return kinds.includes(areaKind);
}

/** Business analytics: distributor and hospital members only (file stays on the device). */
export function canOpenAnalytics(kinds: readonly string[]): boolean {
  return kinds.includes("distributor") || kinds.includes("hospital");
}
