// v51 (owner, 1 Dec 2026: "full screen for jobs and activities … full size of WhatsApp screen, whole screen"):
// full-screen WhatsApp pages (Flows) for jobs, Kids' Corner, Circles and Learn & Teach. Same machinery as the Temple
// pages (v48): the flow is static, every word comes in the message's data (so one page serves Telugu and English), and
// public.temple_flows switches each page on (name → flow id, enabled). No row / switched off = the typed chat steps,
// which always keep working. Answers come back as Inbound.flow { token, data } and are checked like typed answers.
// Definitions: whatsapp/flows/build.mjs (create / publish: whatsapp/flows/README.md).
import type { Lang, Out } from "./bot.ts";

export type ScreenName = "bharose_job_profile" | "bharose_job_post" | "bharose_kids_play" | "bharose_circle_post"
  | "bharose_class_ask" | "bharose_teach_card" | "bharose_shop_hours";
/** name → published flow id, or null when the page is switched off (handler: temple_flows, cached one minute). */
export type FlowIdFn = (name: string) => Promise<string | null>;
export type Row = { id: string; title: string; description?: string };

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
/** Meta's limit for option titles in dropdowns and radio buttons. */
export const cut30 = (s: string) => (s.length > 30 ? `${s.slice(0, 29)}…` : s);
export const rows = (r: Row[]): Row[] => r.slice(0, 20).map((x) => ({ id: x.id, title: cut30(x.title), ...(x.description ? { description: x.description.slice(0, 300) } : {}) }));

/** A message that opens a full-screen page, or null when that page is switched off (then the chat step is used). */
export async function screenOut(flowId: FlowIdFn | undefined, name: ScreenName, token: string, screen: string, text: string,
  l: Lang, data: Record<string, unknown>): Promise<Out | null> {
  const id = flowId ? await flowId(name).catch(() => null) : null;
  if (!id) return null;
  return { text: text.slice(0, 1024), flow: { id, token, cta: T(l, "📝 తెరవండి", "📝 Open"), screen,
    data: { title: "Bharose AI", cta: T(l, "✅ పంపండి", "✅ Send"), ...data } } };
}

/** The value of one answer field, trimmed and with spaces tidied; "" when it is missing. */
export const field = (d: Record<string, string>, k: string) => (d[k] ?? "").replace(/\s+/g, " ").trim();
/** Line said above a page: the same thing can still be typed in the chat. */
export const orType = (l: Lang) => T(l, "లేదా ఇక్కడే టైప్ చేయండి.", "Or just type here in the chat.");
