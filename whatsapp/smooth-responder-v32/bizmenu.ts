// v32 (owner, 29 Nov 2026: "build v32 sample"): items 3–6 answer with SAMPLE figures, 7 with real GST due dates (sample.ts).
// v31 (owner, 29 Nov 2026, plan B: "the bot is the menu, the ONE main app does the work, no email codes").
// Shop owner / worker menu, re-written from the live v30 bundle (whatsapp/smooth-responder-v30, no source existed):
//   "<business legal name> <code>" → wa_biz_login (5 wrong codes = 15-minute lock) → 15-minute wa_biz_sessions → menu.
// Changes from v30:
//   • App items (1 purchase bills, 2 sales bills, 8 customer vault) send a SIGNED-IN one-time link (wa_go_create,
//     /go/<code>, 10 minutes, single use) instead of a plain link that asked for an email sign-in.
//   • Owner only for now (owner, 29 Nov 2026): the link is made only when the code was the OWNER code AND this WhatsApp
//     number is linked to an app account that is owner/admin of that business. Workers are told it comes soon.
//   • Telugu first (the person's language; Telugu by default), every text in te + en.
// Rules kept: no medicine words in any reply (WhatsApp Commerce Policy); bills are opened in the app, never in chat.
import type { Inbound, Lang, Out } from "./bot.ts";
import { bizBotReply } from "./sample.ts";

export type Member = { kind: "owner" } | { kind: "worker"; n: number };
export type BizSession = { business_id: string; business_name: string; member: Member };
export type BizMenuOps = {
  login(name: string, code: string): Promise<{ business_id: string; legal_name: string; kind: string; worker_n: number | null } | null>;
  session(n: string): Promise<BizSession | null>;
  setSession(n: string, s: BizSession): Promise<void>;
  clearSession(n: string): Promise<void>;
  /** Role of the app account linked to this WhatsApp number in this business (owner/admin/staff), or null. */
  appRole(n: string, businessId: string): Promise<string | null>;
  /** One-time signed-in link code for this number's account (wa_go_create), or null. */
  goCode(n: string, path: string): Promise<string | null>;
  appBase: string;
  /** v32: clock for the sample replies (tests pass a fixed time). */
  now?(): Date;
};

type Item = { n: number; te: string; en: string; mode: "app" | "bot"; path?: string; ownerOnly?: boolean };
export const BIZ_ITEMS: Item[] = [
  { n: 1, te: "కొనుగోలు బిల్లులు అప్‌లోడ్", en: "Upload purchase bills", mode: "app", path: "/purchase-invoice" },
  { n: 2, te: "అమ్మకం బిల్లులు అప్‌లోడ్", en: "Upload sales bills", mode: "app", path: "/sales-bill" },
  { n: 3, te: "లాభం & నష్టం", en: "Profit & loss", mode: "bot", ownerOnly: true },
  { n: 4, te: "క్లర్క్ ఎంట్రీలు చూడండి (విభాగాల వారీగా)", en: "Review clerk entries (by section)", mode: "bot", ownerOnly: true },
  { n: 5, te: "అడ్మిన్ నియంత్రణ", en: "Control admin", mode: "bot", ownerOnly: true },
  { n: 6, te: "సిబ్బంది పనులు", en: "Staff activity", mode: "bot", ownerOnly: true },
  { n: 7, te: "GST అప్‌డేట్స్", en: "GST updates", mode: "bot" },
  { n: 8, te: "కస్టమర్ వాల్ట్ & లైవ్ డేటా", en: "Customer vault and live data", mode: "app", path: "/business-app" },
];
const BACK = ["0", "back", "menu", "తిరిగి", "మెనూ"];
const t = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const one = (text: string): Out[] => [{ text }];

const who = (m: Member, lang: Lang) => (m.kind === "owner" ? t(lang, "యజమాని", "Owner") : t(lang, `సిబ్బంది ${m.n}`, `Worker ${m.n}`));

export function bizMenuText(name: string, m: Member, lang: Lang): string {
  const lines = BIZ_ITEMS.map((i) => `${i.n} – ${t(lang, i.te, i.en)}${i.mode === "app" ? t(lang, " (యాప్ తెరుచుకుంటుంది)", " (opens the app)") : ""}`);
  return [`✅ ${name} · ${who(m, lang)}`, ...lines, t(lang, "సంఖ్య పంపండి. 0 = ఈ మెనూ.", "Send a number. 0 = this menu.")].join("\n");
}

/** "<business name> <code>" → name + code (code = 2+ digits, optional -n for worker n). */
export function parseLogin(text: string): { name: string; code: string } | null {
  const m = text.trim().match(/^(.*?)[\s,]+(\d{2,}(?:-\d+)?)$/);
  const name = m?.[1]?.trim() ?? "", code = m?.[2] ?? "";
  return name && code ? { name, code } : null;
}

const notLinked = (lang: Lang) => t(lang,
  "ఈ WhatsApp నంబర్ ఇంకా మీ యాప్ ఖాతాకు లింక్ కాలేదు. యాప్‌లో ఒకసారి: ఖాతా → WhatsApp లింక్ → కోడ్ తీసుకుని, ఇక్కడ LINK <కోడ్> పంపండి. 0 = మెనూ.",
  "This WhatsApp number is not linked to your app account yet. Once, in the app: Account → Link WhatsApp → get the code, then send LINK <code> here. 0 = menu.");

/** undefined = not ours (the next part of the bot handles it). */
export async function handleBizMenu(m: Inbound, lang: Lang, ops: BizMenuOps): Promise<Out[] | undefined> {
  const n = m.from, text = (m.text ?? "").trim(), low = text.toLowerCase();
  const s = await ops.session(n);
  if (s) {
    if (BACK.includes(low)) return one(bizMenuText(s.business_name, s.member, lang));
    const num = /^\d+$/.test(low) ? Number(low) : NaN;
    const item = Number.isInteger(num) ? BIZ_ITEMS.find((i) => i.n === num) : undefined;
    if (!item) return undefined;
    const label = t(lang, item.te, item.en);
    if (item.ownerOnly && s.member.kind !== "owner") return one(t(lang, "ఇది యజమాని మాత్రమే వాడగలరు. 0 = మెనూ.", "Only the owner can use this. Send 0 for the menu."));
    // v32: 3–6 answer with clearly marked SAMPLE figures; 7 = real GST due dates (sample.ts).
    if (item.mode === "bot") return one(bizBotReply(item.n, lang, ops.now?.() ?? new Date()) ?? t(lang, `${label}: త్వరలో వస్తుంది. 0 = మెనూ.`, `${label}: coming soon. Send 0 for the menu.`));
    // App items: owner only for now (owner, 29 Nov 2026).
    if (s.member.kind !== "owner") {
      return one(t(lang, `${label}: సిబ్బందికి యాప్ లింక్ త్వరలో వస్తుంది. ఇప్పటికి యజమానిని అడగండి. 0 = మెనూ.`,
        `${label}: app links for workers are coming soon. For now, please ask the owner. Send 0 for the menu.`));
    }
    const role = await ops.appRole(n, s.business_id);
    if (role !== "owner" && role !== "admin") return one(notLinked(lang));
    const code = item.path ? await ops.goCode(n, item.path) : null;
    if (!code) return one(t(lang, "ఇప్పుడు లింక్ చేయలేకపోయాం. కాసేపాగి మళ్ళీ సంఖ్య పంపండి.", "Could not make the link now. Please send the number again in a little while."));
    return one(t(lang,
      `${label}: ఇక్కడ నొక్కండి — యాప్ నేరుగా తెరుచుకుంటుంది, సైన్ ఇన్ అవసరం లేదు:\n${ops.appBase}/go/${code}\n⏱ 10 నిమిషాలు, ఒక్కసారి మాత్రమే పనిచేస్తుంది. అయ్యాక 0 పంపండి.`,
      `${label}: tap here — the app opens straight away, no sign-in needed:\n${ops.appBase}/go/${code}\n⏱ Works once, for 10 minutes. Send 0 when you are done.`));
  }
  const login = parseLogin(text);
  if (!login) return undefined;
  const hit = await ops.login(login.name, login.code);
  if (!hit) return undefined;
  const member: Member = hit.kind === "owner" ? { kind: "owner" } : { kind: "worker", n: hit.worker_n ?? 1 };
  const sess = { business_id: hit.business_id, business_name: hit.legal_name, member };
  await ops.setSession(n, sess);
  return one(bizMenuText(hit.legal_name, member, lang));
}
