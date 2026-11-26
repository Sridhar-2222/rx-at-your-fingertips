// Handover codes (owner, 26 Nov 2026, "like Rapido"): the customer's screen shows a 4-digit code; the other party
// types the code the customer tells them, to confirm the handover. Never sent by SMS / WhatsApp / email.
// Database: supabase/migrations/20261126044329_handover_codes.sql (my_handover_code, confirm_handover, handover_done).
export type HandoverKind = "trade_order" | "biz_order" | "bs_request" | "preorder" | "hospital";
export type ShowCode = { ready: false } | { ready: true; code: string } | { ready: true; confirmedAt: string };
export type CheckResult = { ok: true } | { ok: false; reason: "wrong" | "locked" | "not_ready" | "no_code_yet" | "failed"; left?: number };

const p = (en: string, te: string) => ({ en, te });
export const handoverUi = {
  yourCode: p("Delivery code", "డెలివరీ కోడ్"),
  tellIt: p("Tell this code only when you receive the goods.", "సరుకు అందినప్పుడు మాత్రమే ఈ కోడ్ చెప్పండి."),
  received: p("Received ✅", "అందింది ✅"),
  askCode: p("Delivered? Type the code the customer tells you", "డెలివరీ చేశారా? కస్టమర్ చెప్పిన కోడ్ టైప్ చేయండి"),
  check: p("Confirm", "నిర్ధారించండి"),
  delivered: p("Delivered ✅", "డెలివరీ అయింది ✅"),
  wrong: p("Wrong code. Tries left:", "తప్పు కోడ్. మిగిలిన ప్రయత్నాలు:"),
  locked: p("Too many wrong tries. Try again in 15 minutes.", "ఎక్కువ తప్పు ప్రయత్నాలు. 15 నిమిషాల తర్వాత ప్రయత్నించండి."),
  notReady: p("Not ready for delivery yet.", "ఇంకా డెలివరీకి సిద్ధంగా లేదు."),
  noCode: p("Ask the customer to open this order in the app first.", "ముందు కస్టమర్‌ను యాప్‌లో ఈ ఆర్డర్ తెరవమని చెప్పండి."),
  failed: p("Could not check. Try again.", "తనిఖీ కాలేదు. మళ్లీ ప్రయత్నించండి."),
};

/** Only digits, at most 4. */
export const cleanCode = (v: string) => v.replace(/\D/g, "").slice(0, 4);

export function parseShowCode(v: unknown): ShowCode {
  const r = v && typeof v === "object" ? v as Record<string, unknown> : {};
  if (r["ready"] !== true) return { ready: false };
  if (typeof r["confirmed_at"] === "string") return { ready: true, confirmedAt: r["confirmed_at"] };
  if (typeof r["code"] === "string" && /^\d{4}$/.test(r["code"])) return { ready: true, code: r["code"] };
  return { ready: false };
}

export function parseCheck(v: unknown): CheckResult {
  const r = v && typeof v === "object" ? v as Record<string, unknown> : {};
  if (r["ok"] === true) return { ok: true };
  const reason = r["reason"];
  const left = typeof r["left"] === "number" ? r["left"] : undefined;
  if (reason === "wrong" || reason === "locked" || reason === "not_ready" || reason === "no_code_yet") return left === undefined ? { ok: false, reason } : { ok: false, reason, left };
  return { ok: false, reason: "failed" };
}

/** Orders in these states can be handed over (matches handover_party() in the database). */
export const tradeOrderReady = (status: string) => ["accepted", "part_fulfilled", "billed"].includes(status);
