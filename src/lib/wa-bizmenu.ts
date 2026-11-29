// Prototype (not wired into the bot, not deployed): one WhatsApp login by
// business name + code, then a numbered 1–9 menu per role. Features marked
// "app" never run inside WhatsApp; the bot replies with the app page link and
// a "back" word that returns to the same menu. Medicine items never carry
// medicine names, amounts or bill content in WhatsApp (AGENTS.md hard rule).

export type Role = "chemist" | "distributor" | "driver";

export type MenuItem = {
  n: number;
  label: string;
  // "bot": answered in chat with text only (no medicine data).
  // "app": opens an app page; WhatsApp only carries the link and the back word.
  mode: "bot" | "app";
  path?: string; // app path for mode "app"
  medicine?: boolean; // touches medicines: never answered in chat with data
};

export const MENUS: Record<Role, MenuItem[]> = {
  chemist: [
    { n: 1, label: "Today's list", mode: "bot" },
    { n: 2, label: "Reminders", mode: "bot" },
    { n: 3, label: "Stock check", mode: "app", path: "/shop-stock", medicine: true },
    { n: 4, label: "Purchase bills (photos)", mode: "app", path: "/purchase-invoice", medicine: true },
    { n: 5, label: "Sales bills (photos)", mode: "app", path: "/sales-bill", medicine: true },
    { n: 6, label: "Alerts", mode: "bot" },
    { n: 7, label: "Profit & loss", mode: "app", path: "/gst-books" },
    { n: 8, label: "Shop unlock (owner)", mode: "bot" },
    { n: 9, label: "Staff & help", mode: "bot" },
  ],
  distributor: [
    { n: 1, label: "Today's list", mode: "bot" },
    { n: 2, label: "Orders", mode: "app", path: "/orders", medicine: true },
    { n: 3, label: "Chemists", mode: "app", path: "/distributor" },
    { n: 4, label: "Dues", mode: "app", path: "/orders?task=dues" },
    { n: 5, label: "Stock", mode: "app", path: "/shop-stock", medicine: true },
    { n: 6, label: "Alerts", mode: "bot" },
    { n: 7, label: "Reports", mode: "app", path: "/business-analytics" },
    { n: 8, label: "Shop unlock (owner)", mode: "bot" },
    { n: 9, label: "Staff & help", mode: "bot" },
  ],
  driver: [
    { n: 1, label: "Go online", mode: "bot" },
    { n: 2, label: "Today's rides", mode: "bot" },
    { n: 3, label: "Ride details", mode: "app", path: "/auto-live" },
    { n: 4, label: "Earnings", mode: "app", path: "/auto-live" },
    { n: 5, label: "Vehicle papers", mode: "app", path: "/vault" },
    { n: 6, label: "Alerts", mode: "bot" },
    { n: 7, label: "Help", mode: "bot" },
    { n: 8, label: "Staff & help", mode: "bot" },
    { n: 9, label: "Switch business", mode: "bot" },
  ],
};

export const BACK_WORDS = ["0", "back", "menu", "తిరిగి", "మెనూ"];

export function menuText(role: Role, businessName: string): string {
  const lines = MENUS[role].map((m) => `${m.n} ${m.label}${m.mode === "app" ? " (opens app)" : ""}`);
  return `✅ ${businessName}\n${lines.join("\n")}\nSend a number. 0 = this menu.`;
}

export type Routed =
  | { kind: "menu"; text: string }
  | { kind: "bot"; item: MenuItem }
  | { kind: "app"; item: MenuItem; url: string; text: string }
  | { kind: "unknown"; text: string };

/** Route one incoming choice from the menu. appBase is e.g. https://fingertip.example (no trailing slash). */
export function routeChoice(role: Role, businessName: string, input: string, appBase: string): Routed {
  const s = input.trim().toLowerCase();
  if (BACK_WORDS.includes(s) || s === "") return { kind: "menu", text: menuText(role, businessName) };
  const n = Number(s);
  const item = Number.isInteger(n) ? MENUS[role].find((m) => m.n === n) : undefined;
  if (!item) return { kind: "unknown", text: `Please send a number from 1 to 9. 0 = menu.` };
  if (item.mode === "bot") return { kind: "bot", item };
  const url = `${appBase}${item.path ?? "/"}`;
  return {
    kind: "app",
    item,
    url,
    text: `${item.label}: open it here (free)\n${url}\nWhen you are done, send 0 to come back to this menu.`,
  };
}

/** Login text: "Mega Pharmacy 1234" → name + 4-digit code. Returns null when no code. */
export function parseLogin(text: string): { name: string; code: string } | null {
  const m = text.trim().match(/^(.*?)[\s,-]*(\d{4})$/);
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
