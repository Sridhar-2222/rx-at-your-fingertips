// v30: owner menu for business logins on WhatsApp (not deployed until the owner's written OK).
// Login: "<business name> <code>" checked by the database function wa_biz_login (service role only).
// After login the number gets the frozen 1–8 menu. Items 1, 2 and 8 send an app link. Items 3–7
// say "coming soon" until they are built. Medicine items never carry medicine names, amounts or bills.
// Menu state is held per number through the BizMenuOps store (the live store needs its own migration).
import type { Inbound, Lang, Out } from "./bot.ts";

export type Member = { kind: "owner" } | { kind: "worker"; n: number };

export type MenuItem = {
  n: number;
  label: string;
  mode: "bot" | "app";
  path?: string;
  medicine?: boolean;
  ownerOnly?: boolean;
};

// Frozen owner menu (29 Nov 2026, approved by owner).
export const MENU: MenuItem[] = [
  { n: 1, label: "Upload purchase bills", mode: "app", path: "/purchase-invoice", medicine: true },
  { n: 2, label: "Upload sales bills", mode: "app", path: "/sales-bill", medicine: true },
  { n: 3, label: "Profit & loss", mode: "bot", ownerOnly: true },
  { n: 4, label: "Review clerk entries (by section)", mode: "bot", ownerOnly: true },
  { n: 5, label: "Control admin", mode: "bot", ownerOnly: true },
  { n: 6, label: "Staff activity", mode: "bot", ownerOnly: true },
  { n: 7, label: "GST updates", mode: "bot" },
  { n: 8, label: "Customer vault and live data", mode: "app", path: "/business-app" },
];

export const BACK_WORDS = ["0", "back", "menu", "తిరిగి", "మెనూ"];

export function memberName(m: Member): string {
  return m.kind === "owner" ? "Owner" : `Worker ${m.n}`;
}

export function menuText(businessName: string, m: Member): string {
  const lines = MENU.map((i) => `${i.n} ${i.label}${i.mode === "app" ? " (opens app)" : ""}`);
  return `✅ ${businessName} · ${memberName(m)}\n${lines.join("\n")}\nSend a number. 0 = this menu.`;
}

/** Login text: "Mega Pharmacy 1971-15" or "Mega Pharmacy 1234" → name + code. */
export function parseLogin(text: string): { name: string; code: string } | null {
  const m = text.trim().match(/^(.*?)[\s,]+(\d{2,}(?:-\d+)?)$/);
  const name = m?.[1]?.trim() ?? "";
  const code = m?.[2] ?? "";
  if (!name || !code) return null;
  return { name, code };
}

export type BizSession = { business_id: string; business_name: string; member: Member };

export type BizLogin = { business_id: string; legal_name: string; kind: "owner" | "worker"; worker_n: number | null };

export type BizMenuOps = {
  /** Calls wa_biz_login(name, code). Returns the matched business and member, or null. */
  login(name: string, code: string): Promise<BizLogin | null>;
  /** The number's menu session, or null when none (or expired). */
  session(n: string): Promise<BizSession | null>;
  setSession(n: string, s: BizSession): Promise<void>;
  clearSession(n: string): Promise<void>;
  appBase: string;
};

const LOGIN_HELP = "Send your business name and your code, for example: Mega Pharmacy 1234";

function say(text: string): Out[] {
  return [{ text }];
}

/** Handle one message for the owner menu. Returns replies, or undefined to let the rest of the bot handle it. */
export async function handleBizMenu(m: Inbound, lang: Lang, ops: BizMenuOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();
  const s = text.toLowerCase();
  const session = await ops.session(n);

  if (session) {
    if (BACK_WORDS.includes(s) || s === "") return say(menuText(session.business_name, session.member));
    const num = /^\d+$/.test(s) ? Number(s) : NaN;
    const item = Number.isInteger(num) ? MENU.find((i) => i.n === num) : undefined;
    if (!item) return undefined; // not a menu number: let the rest of the bot answer
    if (item.ownerOnly && session.member.kind !== "owner") {
      return say("Only the owner can use this. Send 0 for the menu.");
    }
    if (item.mode === "bot") return say(`${item.label}: coming soon. Send 0 for the menu.`);
    const url = `${ops.appBase}${item.path ?? "/"}`;
    return say(`${item.label}: open it here (free)\n${url}\nWhen you are done, send 0 to come back to this menu.`);
  }

  // No menu session: only a valid login starts one.
  const login = parseLogin(text);
  if (!login) return undefined;
  const hit = await ops.login(login.name, login.code);
  if (!hit) return undefined; // not a business login: the rest of the bot handles the text
  const member: Member = hit.kind === "owner" ? { kind: "owner" } : { kind: "worker", n: hit.worker_n ?? 1 };
  const next: BizSession = { business_id: hit.business_id, business_name: hit.legal_name, member };
  await ops.setSession(n, next);
  return say(menuText(hit.legal_name, member));
}
