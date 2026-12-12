// Chatflow Builder, slice 1 (owner brief 11 Dec 2026): the Hi menu as validated DATA instead of code.
// Pure rules only: no database, no network. An owner-edited config can change WORDS and ORDER and hide a row,
// but can never invent a destination: every row id and every destination must already exist in the approved registry
// (HOME_ROWS / ROLE_SCREENS in homemenu.ts). A bad config is refused as a whole and the built-in menu is used.
// WhatsApp limits: list title ≤ 24, description ≤ 72, body ≤ 1024, button ≤ 20, ≤ 10 rows.
import type { Lang, Out } from "./bot.ts";
import { HOME_ROWS, homeMenu } from "./homemenu.ts";

export interface ChatflowRow { id: string; te: string; en: string; descTe?: string; descEn?: string; hidden?: boolean }
export interface Chatflow { welcomeTe: string; welcomeEn: string; buttonTe?: string; buttonEn?: string; rows: ChatflowRow[] }
export type Checked = { ok: true; flow: Chatflow } | { ok: false; errors: string[] };

const LIMIT = { title: 24, desc: 72, body: 1024, button: 20, rows: 10 };
// Never allowed in menu text: medicine-order wording (HARD RULE: no medicine orders on WhatsApp) or links/phone numbers.
const BANNED = /(order|medicine|tablet|prescription|bill|receipt|payment|ఆర్డర్|మందు|బిల్లు|https?:\/\/|www\.|\d{8,})/iu;
const body = (s: unknown) => (typeof s === "string" ? s.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim() : "");
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

/** Validate an owner-supplied config. Returns every problem found (so the editor can show them all), never throws. */
export function checkChatflow(input: unknown): Checked {
  const errors: string[] = [];
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const welcomeTe = body(o.welcomeTe), welcomeEn = body(o.welcomeEn);
  const buttonTe = clean(o.buttonTe), buttonEn = clean(o.buttonEn);
  if (!welcomeTe || !welcomeEn) errors.push("welcome text needed in Telugu and English");
  for (const [k, v, max] of [["welcomeTe", welcomeTe, LIMIT.body], ["welcomeEn", welcomeEn, LIMIT.body], ["buttonTe", buttonTe, LIMIT.button], ["buttonEn", buttonEn, LIMIT.button]] as const)
    if (v.length > max) errors.push(`${k} longer than ${max}`);
  for (const v of [welcomeTe, welcomeEn, buttonTe, buttonEn]) if (BANNED.test(v)) errors.push(`not allowed in menu text: "${v.slice(0, 30)}"`);
  const rowsIn = Array.isArray(o.rows) ? o.rows : [];
  const seen = new Set<string>();
  const rows: ChatflowRow[] = [];
  for (const r of rowsIn) {
    const x = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const id = clean(x.id);
    if (!(id in HOME_ROWS)) { errors.push(`unknown destination: ${id || "(empty)"}`); continue; }
    if (seen.has(id)) { errors.push(`duplicate row: ${id}`); continue; }
    seen.add(id);
    const row: ChatflowRow = { id, te: clean(x.te), en: clean(x.en), descTe: clean(x.descTe), descEn: clean(x.descEn), hidden: x.hidden === true };
    if (!row.te || !row.en) errors.push(`${id}: name needed in Telugu and English`);
    for (const [k, v, max] of [["te", row.te, LIMIT.title], ["en", row.en, LIMIT.title], ["descTe", row.descTe ?? "", LIMIT.desc], ["descEn", row.descEn ?? "", LIMIT.desc]] as const)
      if (v.length > max) errors.push(`${id}.${k} longer than ${max}`);
    for (const v of [row.te, row.en, row.descTe ?? "", row.descEn ?? ""]) if (BANNED.test(v)) errors.push(`${id}: not allowed in menu text: "${v.slice(0, 30)}"`);
    rows.push(row);
  }
  if (rows.filter((r) => !r.hidden).length === 0) errors.push("at least one row must be visible");
  if (rows.length > LIMIT.rows) errors.push(`more than ${LIMIT.rows} rows`);
  return errors.length ? { ok: false, errors } : { ok: true, flow: { welcomeTe, welcomeEn, buttonTe: buttonTe || undefined, buttonEn: buttonEn || undefined, rows } };
}

/** The Hi menu for a checked config; with no config (or an unchecked one) the built-in menu, byte for byte. */
export function menuFrom(flow: Chatflow | null | undefined, lang: Lang): Out[] {
  if (!flow) return homeMenu(lang);
  const checked = checkChatflow(flow);
  if (!checked.ok) return homeMenu(lang);
  const f = checked.flow, te = lang === "te";
  return [{
    text: te ? f.welcomeTe : f.welcomeEn,
    list: { button: (te ? f.buttonTe : f.buttonEn) ?? (te ? "పాత్ర ఎంచుకోండి" : "Pick your role"),
      rows: f.rows.filter((r) => !r.hidden).map((r) => ({
        id: r.id, title: (te ? r.te : r.en).slice(0, LIMIT.title), description: (te ? (r.descTe || HOME_ROWS[r.id]![2]) : (r.descEn || HOME_ROWS[r.id]![3])).slice(0, LIMIT.desc) })) },
  }];
}

/** The config that reproduces today's built-in menu exactly: the editor's starting point and the "reset" target. */
export function defaultChatflow(): Chatflow {
  const b = homeMenu("te")[0]!, e = homeMenu("en")[0]!;
  return {
    welcomeTe: b.text!, welcomeEn: e.text!, buttonTe: b.list!.button, buttonEn: e.list!.button,
    rows: Object.entries(HOME_ROWS).map(([id, r]) => ({ id, te: r[0], en: r[1], descTe: r[2], descEn: r[3] })),
  };
}
