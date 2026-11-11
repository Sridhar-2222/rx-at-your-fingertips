// Received-vs-missed for one chemist order (the "morning shortage paper"):
// what was asked for, what actually arrived, and what is still missing.
// Pure logic; the message carries medicine names and quantities only - no prices, no patient data.

type T = { en: string; te: string };

export type OutcomeItem = {
  id: string;
  product_name: string;
  requested_qty: number;
  confirmed_qty: number | null;
};
export type OutcomeLine = { name: string; asked: number; got: number; missed: number };
export type Outcome = {
  /** null = nothing to summarise yet (order still waiting, or billed but goods not checked in). */
  state: "received" | "not_supplied" | null;
  received: OutcomeLine[];
  missed: OutcomeLine[];
  totals: { asked: number; got: number; missed: number };
};

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * - Goods checked in (a receipt exists): got = received quantity per line (0 when the line has no receipt row).
 * - Order rejected or cancelled by the distributor: nothing arrived, everything asked for is missed.
 * - Anything else: no summary yet.
 */
export function orderOutcome(
  status: string,
  items: readonly OutcomeItem[],
  receiptLines: readonly { order_item_id: string; received_qty: number }[] | null | undefined,
  hasReceipt: boolean,
): Outcome {
  const state: Outcome["state"] = hasReceipt
    ? "received"
    : status === "rejected"
      ? "not_supplied"
      : null;
  const empty: Outcome = {
    state,
    received: [],
    missed: [],
    totals: { asked: 0, got: 0, missed: 0 },
  };
  if (!state) return empty;
  const gotById = new Map((receiptLines ?? []).map((l) => [l.order_item_id, num(l.received_qty)]));
  const lines = items.map((i): OutcomeLine => {
    const asked = num(i.requested_qty);
    const got = state === "received" ? Math.min(asked, Math.max(0, gotById.get(i.id) ?? 0)) : 0;
    return { name: i.product_name.trim(), asked, got: r3(got), missed: r3(asked - got) };
  });
  return {
    state,
    received: lines.filter((l) => l.got > 0),
    missed: lines.filter((l) => l.missed > 0),
    totals: {
      asked: r3(lines.reduce((s, l) => s + l.asked, 0)),
      got: r3(lines.reduce((s, l) => s + l.got, 0)),
      missed: r3(lines.reduce((s, l) => s + l.missed, 0)),
    },
  };
}

/** Marker stored in the shortage note so the same order's missed items are added only once. */
export const missedNote = (orderId: string) => `Missed in order ${orderId.slice(0, 8)}`;

/** Rows to put back on the shortage list for the next order. */
export function missedShortageRows(
  orderId: string,
  outcome: Outcome,
): { product_name: string; qty: number; note: string }[] {
  return outcome.missed.map((l) => ({
    product_name: l.name.slice(0, 200),
    qty: l.missed,
    note: missedNote(orderId),
  }));
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

/** WhatsApp text, Telugu first then English. Long lists are cut at 40 lines per section with a count of the rest. */
export function outcomeMessage(
  shopName: string,
  distributorName: string,
  orderedAt: string,
  o: Outcome,
): string {
  const list = (ls: OutcomeLine[], f: (l: OutcomeLine) => string) => {
    const shown = ls.slice(0, 40).map((l) => `• ${f(l)}`);
    return ls.length > 40 ? [...shown, `… +${ls.length - 40}`] : shown;
  };
  const got = (l: OutcomeLine) => `${l.name} — ${l.got}${l.got < l.asked ? ` / ${l.asked}` : ""}`;
  const miss = (l: OutcomeLine) => `${l.name} — ${l.missed}`;
  const out = [`${shopName} ⇄ ${distributorName}`, `${day(orderedAt)} · Rx Fingertip`, ""];
  if (o.received.length)
    out.push(`✅ అందినవి / Received (${o.received.length})`, ...list(o.received, got), "");
  if (o.missed.length)
    out.push(`❌ రానివి / Not received (${o.missed.length})`, ...list(o.missed, miss), "");
  if (!o.missed.length) out.push("అన్నీ అందాయి. / Everything was received.", "");
  out.push(`మొత్తం / Total: ${o.totals.got} / ${o.totals.asked}`);
  return out.join("\n");
}

export const ooUi = {
  title: { en: "Received and missed", te: "అందినవి, రానివి" },
  received: { en: "Received", te: "అందినవి" },
  missed: { en: "Not received", te: "రానివి" },
  allReceived: { en: "Everything you asked for was received.", te: "మీరు అడిగినవన్నీ అందాయి." },
  notSupplied: {
    en: "The distributor did not supply this order.",
    te: "డిస్ట్రిబ్యూటర్ ఈ ఆర్డర్ సరఫరా చేయలేదు.",
  },
  of: { en: "of", te: "లో" },
  addMissed: {
    en: "Put missed items back on the shortage list",
    te: "రాని వాటిని మళ్ళీ కొరత జాబితాలో చేర్చండి",
  },
  added: { en: "Added to the shortage list.", te: "కొరత జాబితాలో చేర్చారు." },
  alreadyAdded: { en: "Already on the shortage list.", te: "ఇప్పటికే కొరత జాబితాలో ఉన్నాయి." },
  openShortages: { en: "Open shortage list", te: "కొరత జాబితా తెరవండి" },
  failed: { en: "Not saved. Try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
} satisfies Record<string, T>;
