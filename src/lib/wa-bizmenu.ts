// Prototype (not wired into the bot, not deployed): one WhatsApp login by
// business name + code, then the same numbered 1–9 menu for everyone in the
// business. The member is either the owner or a worker (worker 1, worker 2, …).
// Items marked "app" never run inside WhatsApp: the bot replies with the app
// page link and a back word that returns to the menu. Medicine items never
// carry medicine names, amounts or bill content in WhatsApp (AGENTS.md hard rule).

export type Member = { kind: "owner" } | { kind: "worker"; n: number };

export type MenuItem = {
  n: number;
  label: string;
  // "bot": answered in chat with text only (no medicine data).
  // "app": opens an app page; WhatsApp only carries the link and the back word.
  mode: "bot" | "app";
  path?: string; // app path for mode "app"
  medicine?: boolean; // touches medicines: never answered in chat with data
  ownerOnly?: boolean; // only the owner may use it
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

export type Routed =
  | { kind: "menu"; text: string }
  | { kind: "bot"; item: MenuItem }
  | { kind: "app"; item: MenuItem; url: string; text: string }
  | { kind: "denied"; text: string }
  | { kind: "unknown"; text: string };

/** Route one incoming choice. appBase is e.g. https://app.example (no trailing slash). */
export function routeChoice(businessName: string, m: Member, input: string, appBase: string): Routed {
  const s = input.trim().toLowerCase();
  if (BACK_WORDS.includes(s) || s === "") return { kind: "menu", text: menuText(businessName, m) };
  const n = Number(s);
  const item = Number.isInteger(n) ? MENU.find((i) => i.n === n) : undefined;
  if (!item) return { kind: "unknown", text: "Please send a number from 1 to 8. 0 = menu." };
  if (item.ownerOnly && m.kind !== "owner") {
    return { kind: "denied", text: "Only the owner can use this. Send 0 for the menu." };
  }
  if (item.mode === "bot") return { kind: "bot", item };
  const url = `${appBase}${item.path ?? "/"}`;
  return {
    kind: "app",
    item,
    url,
    text: `${item.label}: open it here (free)\n${url}\nWhen you are done, send 0 to come back to this menu.`,
  };
}

/** Login text: "Mega Pharmacy 1971-15" or "Mega Pharmacy 1234" → name + code (digits, optional hyphen). */
export function parseLogin(text: string): { name: string; code: string } | null {
  const m = text.trim().match(/^(.*?)[\s,]+(\d{2,}(?:-\d+)?)$/);
  const name = m?.[1]?.trim() ?? "";
  const code = m?.[2] ?? "";
  if (!name || !code) return null;
  return { name, code };
}

/** Pick the business for a name. Exact code required; name alone never selects (duplicates). */
export function pickBusiness<T extends { name: string; code: string }>(
  list: T[],
  login: { name: string; code: string },
): { ok: true; business: T } | { ok: false; reason: "no_match" | "wrong_code" } {
  const want = login.name.toLowerCase().replace(/\s+/g, " ");
  const sameName = list.filter((b) => b.name.toLowerCase().replace(/\s+/g, " ") === want);
  if (sameName.length === 0) return { ok: false, reason: "no_match" };
  const exact = sameName.find((b) => b.code === login.code);
  return exact ? { ok: true, business: exact } : { ok: false, reason: "wrong_code" };
}
