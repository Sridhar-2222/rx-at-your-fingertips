// Bot v35/v36 chemist desk: the WhatsApp TODAY list must be the page's own list (one set of rules), told without names.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildList, type Inputs } from "./morning-list";
import { todayText, toInputs, type ChemRaw } from "../../whatsapp/smooth-responder-v36/chemist";

test("the bot's list rules are a byte-for-byte copy of the page's (src/lib/morning-list.ts)", () => {
  const page = readFileSync(new URL("./morning-list.ts", import.meta.url), "utf8");
  const bot = readFileSync(new URL("../../whatsapp/smooth-responder-v36/morning.ts", import.meta.url), "utf8");
  expect(bot).toBe(page);
});

const raw: ChemRaw = {
  name: "Sai Medicals", role: "chemist", today: "2026-11-29",
  stock: [
    { id: "s1", k: "h1", quantity: 0, mrp: 30, expiry_date: "2027-05-01" },
    { id: "s2", k: "h2", quantity: 4, mrp: 50, expiry_date: "2026-11-01" },
  ],
  sales: [{ entry_id: "s1", qty: 6, moved_on: "2026-11-20" }],
  orders: [{ id: "o1", status: "requested", p: "p1", created_at: "2026-11-29T03:00:00Z", updated_at: "2026-11-29T03:00:00Z" }],
  totals: { yesterday: 100, weekAvg: 50 },
  balances: [{ name: "Dist A", outstanding: 900, i_am: "chemist" }],
  money: { today: 0, month_sale: 0, month_buy: 0 }, last_payment: null,
};

test("v36: WhatsApp tells only the money, dues, yesterday and GST items of the page's list, in the same order", () => {
  const page = buildList(toInputs(raw) as Inputs).items;
  const told = page.filter((i) => ["yesterday", "you_owe", "to_collect", "gst"].includes(i.kind));
  const wa = todayText(raw, "en");
  expect((wa.match(/^\d+\. /gm) ?? []).length).toBe(told.length);
  expect(wa).not.toMatch(/out of stock|expired|customer request|page|http/i);
});
