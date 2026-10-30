// Pure logic + text for the patient's "ready for pickup" / "not available" alerts.
type T = { en: string; te: string };

export const paUi = {
  ready: { en: "Ready for pickup at {shop}", te: "{shop}లో తీసుకెళ్ళడానికి సిద్ధం" },
  unavailable: { en: "Not available at {shop}", te: "{shop}లో అందుబాటులో లేదు" },
  unavailableHint: {
    en: "Try another shop or ask the shop for a substitute.",
    te: "ఇంకో షాప్ ప్రయత్నించండి లేదా ప్రత్యామ్నాయం అడగండి.",
  },
  shopSays: { en: "Shop says:", te: "షాప్ సందేశం:" },
  gotIt: { en: "Got it", te: "సరే" },
  view: { en: "View", te: "చూడండి" },
} satisfies Record<string, T>;

export type AlertOrder = {
  id: string;
  shop_name: string;
  status: string;
  shop_reply: string | null;
  updated_at: string;
  items: unknown;
};
export type PickupAlert = AlertOrder & { kind: "ready" | "unavailable" };

/** "Not available" news is shown for this long after the shop marked it. */
export const UNAVAILABLE_SHOW_MS = 2 * 86_400_000;

/** Key for "Got it": a new shop update (new updated_at) shows the alert again. */
export const alertKey = (o: Pick<AlertOrder, "id" | "updated_at">) => `${o.id}@${o.updated_at}`;

/** Ready orders always; recently unavailable ones too; minus those the patient dismissed. Ready first, newest first. */
export function pickupAlerts(
  orders: AlertOrder[],
  dismissed: ReadonlySet<string>,
  now: number,
): PickupAlert[] {
  return orders
    .flatMap((o): PickupAlert[] => {
      if (dismissed.has(alertKey(o))) return [];
      if (o.status === "ready") return [{ ...o, kind: "ready" }];
      const at = Date.parse(o.updated_at);
      if (o.status === "unavailable" && !Number.isNaN(at) && now - at <= UNAVAILABLE_SHOW_MS)
        return [{ ...o, kind: "unavailable" }];
      return [];
    })
    .sort((a, b) =>
      a.kind === b.kind
        ? Date.parse(b.updated_at) - Date.parse(a.updated_at)
        : a.kind === "ready"
          ? -1
          : 1,
    );
}

export const DISMISS_KEY = "rxf-dismissed-alerts";
/** Keep only the most recent dismissals so storage stays small. */
export function addDismissed(list: string[], key: string, max = 100): string[] {
  return [key, ...list.filter((k) => k !== key)].slice(0, max);
}
export function parseDismissed(raw: string | null): string[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
