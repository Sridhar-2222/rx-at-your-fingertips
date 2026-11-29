// v31: owner menu for business logins on WhatsApp (v30 + items 3–7 built). Not live until the owner's written OK.
// Login: "<business name> <code>" checked by the database function wa_biz_login (service role only).
// After login the number gets the frozen 1–8 menu. Items 1, 2 and 8 send an app link.
// Items 3–7 answer in chat with counts, money totals and dates only: never a medicine name, a bill line,
// a customer or a supplier (AGENTS.md: nothing medicine-related on WhatsApp beyond business totals).
// Menu state is held per number through the BizMenuOps store (wa_biz_sessions).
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
export const MAX_WORKERS = 50;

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

/** Posted GST bills of one month from the business's Vault books (paise). null = the business has no Vault book. */
export type MonthMoney = { salesPaise: number; salesN: number; buyPaise: number; buyN: number; notPosted: number };

export type Section = "purchase" | "sale" | "product";
export type EntryState = "open" | "check" | "back";
export type EntryRow = { section: Section; state: EntryState };

export type StaffRow = { name: string; role: string; purchase: number; sale: number; product: number };

export type BizMenuOps = {
  /** Calls wa_biz_login(name, code). Returns the matched business and member, or null. */
  login(name: string, code: string): Promise<BizLogin | null>;
  /** The number's menu session, or null when none (or expired). */
  session(n: string): Promise<BizSession | null>;
  setSession(n: string, s: BizSession): Promise<void>;
  clearSession(n: string): Promise<void>;
  appBase: string;
  /** 3: posted sale/purchase totals for invoice dates in [from, to) (YYYY-MM-DD). */
  monthMoney?(businessId: string, from: string, to: string): Promise<MonthMoney | null>;
  /** 4: clerk entries that still need work (not finished, waiting for the owner's check, sent back). */
  openEntries?(businessId: string): Promise<EntryRow[]>;
  /** 5: worker numbers that have a login code. */
  workers?(businessId: string): Promise<number[]>;
  /** 5: saves a new worker login (code stored as SHA-256 only). false when that code or number is taken. */
  addWorker?(businessId: string, n: number, codeHash: string): Promise<boolean>;
  /** 5: removes a worker login and ends that worker's open menu sessions. false when there was none. */
  removeWorker?(businessId: string, n: number): Promise<boolean>;
  /** 6: entries made by each app member since the given time (ISO). */
  staffSince?(businessId: string, sinceIso: string): Promise<StaffRow[]>;
  /** Test hook: fixed clock and code maker. */
  now?(): Date;
  newCode?(): string;
};

function say(text: string): Out[] {
  return [{ text }];
}

const BACK = "Send 0 for the menu.";

// ---------- dates (India time, +05:30, no daylight saving) ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Calendar date in India for a moment: year, month 0–11, day 1–31. */
export function istDate(now: Date): { y: number; m: number; d: number } {
  const t = new Date(now.getTime() + 330 * 60_000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m, d));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};

/** This India month as [first day, first day of next month). */
export function monthRange(now: Date): { from: string; to: string; label: string } {
  const { y, m } = istDate(now);
  return { from: ymd(y, m, 1), to: ymd(y, m + 1, 1), label: `${MONTHS_LONG[m]} ${y}` };
}

function daysBetween(a: { y: number; m: number; d: number }, b: { y: number; m: number; d: number }): number {
  return Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 86_400_000);
}

function whenText(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** 7: next monthly GST return dates (GSTR-1 on the 11th, GSTR-3B on the 20th, for the month before). */
export function gstText(now: Date): string {
  const today = istDate(now);
  const next = (dueDay: number) => {
    let { y, m } = today;
    if (today.d > dueDay) {
      m += 1;
      if (m > 11) { m = 0; y += 1; }
    }
    const due = { y, m, d: dueDay };
    const forM = (m + 11) % 12;
    return { due, forMonth: MONTHS_LONG[forM], days: daysBetween(today, due) };
  };
  const r1 = next(11);
  const r3 = next(20);
  return [
    "GST updates",
    `GSTR-1 (sales of ${r1.forMonth}): due ${r1.due.d} ${MONTHS[r1.due.m]}, ${whenText(r1.days)}.`,
    `GSTR-3B (tax for ${r3.forMonth}): due ${r3.due.d} ${MONTHS[r3.due.m]}, ${whenText(r3.days)}.`,
    "These are the usual monthly dates. Quarterly (QRMP) filers and any date extension: check the GST portal.",
    BACK,
  ].join("\n");
}

// ---------- 3: profit & loss ----------

export function rupees(paise: number): string {
  const r = Math.round(paise / 100);
  const s = String(Math.abs(r));
  // Indian grouping: 12,34,567
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${r < 0 ? "-" : ""}₹${rest ? rest + "," + last3 : last3}`;
}

export function plText(label: string, money: MonthMoney | null): string {
  if (!money) {
    return ["Profit & loss", "Your shop has no GST books yet, so there are no totals to show.", "Upload bills with 1 and 2 to start.", BACK].join("\n");
  }
  const lines = ["Profit & loss · " + label];
  if (money.salesN === 0 && money.buyN === 0) {
    lines.push("No posted bills this month yet.");
  } else {
    lines.push(`Sales: ${rupees(money.salesPaise)} (${money.salesN} bill${money.salesN === 1 ? "" : "s"})`);
    lines.push(`Purchases: ${rupees(money.buyPaise)} (${money.buyN} bill${money.buyN === 1 ? "" : "s"})`);
    lines.push(`Sales minus purchases: ${rupees(money.salesPaise - money.buyPaise)}`);
    lines.push("Before GST. A rough figure: stock still on the shelf and expenses are not counted.");
  }
  if (money.notPosted > 0) lines.push(`${money.notPosted} bill${money.notPosted === 1 ? " is" : "s are"} not posted yet and not counted.`);
  lines.push(BACK);
  return lines.join("\n");
}

// ---------- 4: clerk entries ----------

const SECTION_NAME: Record<Section, string> = { purchase: "Purchase bills", sale: "Sales bills", product: "Product photos" };

export function entriesText(rows: EntryRow[], appBase: string): string {
  const out = ["Clerk entries that need work"];
  let total = 0;
  for (const sec of ["purchase", "sale", "product"] as Section[]) {
    const mine = rows.filter((r) => r.section === sec);
    const c = (s: EntryState) => mine.filter((r) => r.state === s).length;
    const open = c("open"), check = c("check"), back = c("back");
    total += mine.length;
    if (mine.length === 0) {
      out.push(`${SECTION_NAME[sec]}: nothing waiting`);
      continue;
    }
    const parts: string[] = [];
    if (check) parts.push(`${check} to check`);
    if (open) parts.push(`${open} not finished`);
    if (back) parts.push(`${back} sent back`);
    out.push(`${SECTION_NAME[sec]}: ${parts.join(", ")}`);
  }
  if (total > 0) out.push(`Check them here (free)\n${appBase}/photo-review`);
  out.push(BACK);
  return out.join("\n");
}

// ---------- 5: control admin (worker login codes) ----------

export function adminText(workers: number[]): string {
  const list = workers.length ? workers.sort((a, b) => a - b).map((n) => `Worker ${n}`).join(", ") : "none yet";
  return [
    "Control admin",
    `Workers with a login code: ${list}`,
    "Send ADD to make a new worker login.",
    workers.length ? `Send REMOVE and the number to stop one, for example REMOVE ${workers[0]}.` : "",
    BACK,
  ].filter(Boolean).join("\n");
}

/** ADD / REMOVE n, only meaningful for the owner inside a session. */
export function parseAdmin(text: string): { kind: "add" } | { kind: "remove"; n: number } | null {
  const s = text.trim().toLowerCase();
  if (s === "add" || s === "add worker") return { kind: "add" };
  const m = s.match(/^(?:remove|delete|stop)\s*(?:worker\s*)?(\d{1,2})$/);
  if (m) return { kind: "remove", n: Number(m[1]) };
  return null;
}

/** Six random digits (100000–999999). */
export function randomCode(): string {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function firstFree(taken: number[]): number | null {
  for (let i = 1; i <= MAX_WORKERS; i++) if (!taken.includes(i)) return i;
  return null;
}

// ---------- 6: staff activity ----------

export function staffText(rows: StaffRow[]): string {
  const out = ["Staff activity · last 7 days (entries in the app)"];
  const busy = rows.filter((r) => r.purchase + r.sale + r.product > 0);
  if (!busy.length) out.push("No entries in the last 7 days.");
  for (const r of busy.sort((a, b) => (b.purchase + b.sale + b.product) - (a.purchase + a.sale + a.product))) {
    const total = r.purchase + r.sale + r.product;
    const parts = [r.purchase && `${r.purchase} purchase`, r.sale && `${r.sale} sales`, r.product && `${r.product} product`].filter(Boolean);
    out.push(`${r.name} (${r.role}): ${total} — ${parts.join(", ")}`);
  }
  out.push(BACK);
  return out.join("\n");
}

const NOT_READY = (label: string) => `${label}: not available right now. Please try again later. ${BACK}`;

async function answerItem(item: MenuItem, s: BizSession, ops: BizMenuOps): Promise<Out[]> {
  const now = ops.now?.() ?? new Date();
  const bid = s.business_id;
  try {
    switch (item.n) {
      case 3: {
        if (!ops.monthMoney) break;
        const r = monthRange(now);
        return say(plText(r.label, await ops.monthMoney(bid, r.from, r.to)));
      }
      case 4: {
        if (!ops.openEntries) break;
        return say(entriesText(await ops.openEntries(bid), ops.appBase));
      }
      case 5: {
        if (!ops.workers) break;
        return say(adminText(await ops.workers(bid)));
      }
      case 6: {
        if (!ops.staffSince) break;
        const since = new Date(now.getTime() - 7 * 86_400_000).toISOString();
        return say(staffText(await ops.staffSince(bid, since)));
      }
      case 7:
        return say(gstText(now));
    }
  } catch (e) {
    console.error("bizmenu_item_error", item.n, String(e));
    return say(NOT_READY(item.label));
  }
  return say(`${item.label}: coming soon. ${BACK}`);
}

async function runAdmin(cmd: { kind: "add" } | { kind: "remove"; n: number }, s: BizSession, ops: BizMenuOps): Promise<Out[]> {
  if (!ops.workers || !ops.addWorker || !ops.removeWorker) return say(NOT_READY("Control admin"));
  try {
    if (cmd.kind === "remove") {
      const ok = await ops.removeWorker(s.business_id, cmd.n);
      return say(ok ? `Worker ${cmd.n} can no longer log in. ${BACK}` : `There is no Worker ${cmd.n}. Send 5 to see your workers.`);
    }
    const taken = await ops.workers(s.business_id);
    const n = firstFree(taken);
    if (n === null) return say(`You already have ${MAX_WORKERS} workers. Remove one first. ${BACK}`);
    for (let i = 0; i < 3; i++) {
      const code = `${ops.newCode?.() ?? randomCode()}`;
      if (await ops.addWorker(s.business_id, n, await sha256Hex(code))) {
        return say([
          `New login for Worker ${n}:`,
          `${s.business_name} ${code}`,
          "Give this to your worker. They send it to this number to log in.",
          "It is shown only once. If it is lost, send REMOVE " + n + " and ADD again.",
          BACK,
        ].join("\n"));
      }
    }
    return say(NOT_READY("Control admin"));
  } catch (e) {
    console.error("bizmenu_admin_error", String(e));
    return say(NOT_READY("Control admin"));
  }
}

/** Handle one message for the owner menu. Returns replies, or undefined to let the rest of the bot handle it. */
export async function handleBizMenu(m: Inbound, lang: Lang, ops: BizMenuOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();
  const s = text.toLowerCase();
  const session = await ops.session(n);

  if (session) {
    await ops.setSession(n, session); // each message keeps the session open 15 more minutes
    if (BACK_WORDS.includes(s) || s === "") return say(menuText(session.business_name, session.member));
    const admin = session.member.kind === "owner" ? parseAdmin(text) : null;
    if (admin) return runAdmin(admin, session, ops);
    const num = /^\d+$/.test(s) ? Number(s) : NaN;
    const item = Number.isInteger(num) ? MENU.find((i) => i.n === num) : undefined;
    if (!item) return undefined; // not a menu number: let the rest of the bot answer
    if (item.ownerOnly && session.member.kind !== "owner") {
      return say(`Only the owner can use this. ${BACK}`);
    }
    if (item.mode === "bot") return answerItem(item, session, ops);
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
