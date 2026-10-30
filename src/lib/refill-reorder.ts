// Text and pure logic for one-tap refill re-order: a due refill reminder becomes a pre-order to a joined shop.
type T = { en: string; te: string };

export const rrUi = {
  reorder: { en: "Re-order from my chemist", te: "నా మెడికల్ షాప్ నుండి మళ్ళీ ఆర్డర్" },
  reorderTo: { en: "Send to {shop}", te: "{shop}కి పంపండి" },
  qty: { en: "How many (strips / bottles)?", te: "ఎన్ని (స్ట్రిప్‌లు / సీసాలు)?" },
  shop: { en: "Shop", te: "షాప్" },
  joinFirst: {
    en: "Join your chemist to re-order in one tap",
    te: "ఒక్క ట్యాప్‌లో ఆర్డర్ చేయడానికి మీ మెడికల్ షాప్‌లో చేరండి",
  },
  sent: {
    en: "Sent to {shop}. You'll see it under My chemist shops.",
    te: "{shop}కి పంపబడింది. నా మెడికల్ షాపులు పేజీలో చూడవచ్చు.",
  },
  see: { en: "See my pre-orders", te: "నా ప్రీ-ఆర్డర్లు చూడండి" },
  note: { en: "Refill reminder", te: "రీఫిల్ రిమైండర్" },
  close: { en: "Close", te: "మూసివేయండి" },
} satisfies Record<string, T>;

/** Remind (and offer re-order) when the refill is due within this many days, or overdue. */
export const REORDER_WINDOW_DAYS = 3;
export const showReorder = (daysLeft: number) => daysLeft <= REORDER_WINDOW_DAYS;

/** Pre-order line name: "Dolo 650 (1 tab twice a day)"; fits the 120-character limit. */
export function reorderName(name: string, dose: string | null): string {
  const n = name.trim().replace(/\s+/g, " ");
  const d = (dose ?? "").trim().replace(/\s+/g, " ");
  const full = d ? `${n} (${d})` : n;
  return full.length <= 120 ? full : n.slice(0, 120);
}

/** Whole number 1..1000 or null. */
export function parseQty(v: string): number | null {
  const s = v.trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 1000 ? n : null;
}

/**
 * Same id for the same medicine, refill cycle and shop, so tapping twice (or on two phones)
 * never sends two pre-orders for one refill. Formatted as a UUID from SHA-256.
 */
export async function cycleRequestId(
  medId: string,
  lastRefill: string,
  shopId: string,
): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`refill:${medId}:${lastRefill}:${shopId}`),
  );
  const h = [...new Uint8Array(buf)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0"));
  h[6] = ((parseInt(h[6]!, 16) & 0x0f) | 0x50).toString(16); // version 5 style
  h[8] = ((parseInt(h[8]!, 16) & 0x3f) | 0x80).toString(16); // RFC 4122 variant
  const x = h.join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
