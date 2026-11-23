import { expect, test } from "bun:test";
import { cleanName, handleSeva, isSevaWord, peopleText, phoneOf, type Listing, type Person, type SevaKind, type SevaOps, type SevaState, type Side } from "./wa-seva";
import { processPayload, type BotStore } from "./wa-bot";
import { handleOps } from "./wa-ops";

const APP = "https://app.x";
const KINDS: SevaKind[] = [
  { id: "services", icon: "🛠", en: "Services", te: "సేవలు", a_en: "I do this work", a_te: "నేను ఈ పని చేస్తాను", b_en: "I need this work", b_te: "నాకు ఈ పని కావాలి",
    items: [{ id: "tailor", icon: "🧵", en: "Tailor", te: "దర్జీ" }, { id: "plumber", icon: "🚰", en: "Plumber", te: "ప్లంబర్" }] },
  { id: "jobs", icon: "💼", en: "Jobs", te: "ఉద్యోగాలు", a_en: "Employer: hiring", a_te: "యజమాని", b_en: "Employee: want work", b_te: "ఉద్యోగి",
    items: [{ id: "driver", icon: "🚗", en: "Driver", te: "డ్రైవర్" }] },
];

function fake(opts: { ready?: boolean; other?: boolean } = {}) {
  const db = {
    state: new Map<string, SevaState>(),
    members: new Map<string, { code: string; name: string; area: string; phone: string; free: boolean }>(),
    listings: [] as (Listing & { n: string })[],
    own: [] as string[],
  };
  const sv: SevaOps = {
    ready: opts.ready ?? true,
    async state(n) { return { seva: db.state.get(n) ?? null, other: !!opts.other && !db.state.has(n) }; },
    async setState(n, s) { db.state.set(n, s); },
    async clearState(n) { db.state.delete(n); },
    async catalog() { return KINDS; },
    async me(n) { const m = db.members.get(n); return m ? { code: m.code, name: m.name, area: m.area, free_today: m.free } : null; },
    async myListings(n) { return db.listings.filter((l) => l.n === n).map(({ kind, item, side }) => ({ kind, item, side })); },
    async join(n, name, area) { const code = `KNR-${1000 + db.members.size}`; db.members.set(n, { code, name, area, phone: phoneOf(n), free: false }); return code; },
    async list(n, kind, item, side, on) {
      db.listings = db.listings.filter((l) => !(l.n === n && l.kind === kind && l.item === item && l.side === side));
      if (on) db.listings.push({ n, kind, item, side });
    },
    async addItem(n, kind, label, side) {
      if (/medic|tablet/i.test(label)) throw new Error("not_allowed");
      db.own.push(label); await sv.list(n, kind, "u1", side, true); return "u1";
    },
    async people(kind, item, side) {
      return db.listings.filter((l) => l.kind === kind && l.item === item && l.side === side).map((l): Person => {
        const m = db.members.get(l.n)!; return { code: m.code, name: m.name, area: m.area, phone: m.phone, free_today: m.free };
      }).sort((a, b) => Number(b.free_today) - Number(a.free_today));
    },
    async freeToday(n, on) {
      if (on && !db.listings.some((l) => l.n === n)) throw new Error("no_listing");
      db.members.get(n)!.free = on;
    },
  };
  return { db, sv };
}
const say = (sv: SevaOps, from: string, text: string, lang: "en" | "te" = "en") =>
  handleSeva({ id: "x", from, text, kind: "text", phoneNumberId: "p" }, lang, APP, sv);

test("Seva words open the Seva menu; 8 only when nothing else is waiting", async () => {
  expect(isSevaWord("SEVA")).toBe(true);
  expect(isSevaWord("సేవ")).toBe(true);
  expect(isSevaWord("join")).toBe(true);
  expect(isSevaWord("JOIN UETJ9F6X")).toBe(false); // shop join codes stay with the shop-code reply
  const { sv } = fake();
  expect(await say(sv, "919000000001", "SEVA")).toContain("Fingertip Seva");
  expect(await say(sv, "919000000002", "8")).toContain("1 – 🔎 Find someone");
  const busy = fake({ other: true });
  expect(await say(busy.sv, "919000000003", "8")).toBeUndefined(); // e.g. a Vault category number
  expect(await say(sv, "919000000009", "hello")).toBeUndefined(); // ordinary messages are not Seva's
});

test("join → list as tailor → someone else finds them with the WhatsApp number; free today comes first", async () => {
  const { sv, db } = fake();
  const ravi = "919000000011";
  await say(sv, ravi, "seva");
  expect(await say(sv, ravi, "2")).toContain("this WhatsApp number");
  expect(await say(sv, ravi, "1")).toContain("2 to 40"); // a number is not a name
  expect(await say(sv, ravi, "Ravi")).toContain("area");
  const joined = await say(sv, ravi, "Kothirampur");
  expect(joined).toContain("KNR-1000");
  expect(await say(sv, ravi, "1")).toContain("Which are you?");
  expect(await say(sv, ravi, "1")).toContain("Tailor");
  expect(await say(sv, ravi, "1")).toContain("✅ Listed: 🧵 Tailor – I do this work");
  expect(db.members.get(ravi)?.phone).toBe("+919000000011");

  const lata = "919000000012"; // second tailor, free today
  await say(sv, lata, "seva"); await say(sv, lata, "2"); await say(sv, lata, "Lata"); await say(sv, lata, "Mukarampura");
  await say(sv, lata, "1"); await say(sv, lata, "1"); await say(sv, lata, "1");
  expect(await say(sv, lata, "3")).toContain("free today until midnight");

  const asha = "919000000013"; // customer: finds a tailor, not joined
  await say(sv, asha, "seva");
  expect(await say(sv, asha, "1")).toContain("What are you looking for?");
  await say(sv, asha, "1");
  expect(await say(sv, asha, "2")).toContain("Tailor"); // "I need this work"
  const found = (await say(sv, asha, "1"))!;
  expect(found).toContain("📞 +919000000011");
  expect(found.indexOf("Lata")).toBeLessThan(found.indexOf("Ravi")); // free today first
  expect(found).toContain(`${APP}/seva`);
  expect(found).not.toMatch(/medicine|order|bill/i);
});

test("own item by typing; medicine words are refused; my listings can remove one", async () => {
  const { sv, db } = fake();
  const n = "919000000021";
  await say(sv, n, "seva"); await say(sv, n, "2"); await say(sv, n, "Sita"); await say(sv, n, "Rekurthi");
  await say(sv, n, "1"); await say(sv, n, "1");
  expect(await say(sv, n, "Medicine delivery")).toContain("no medicines");
  expect(await say(sv, n, "Wedding cook")).toContain("✍️ Wedding cook");
  expect(db.own).toEqual(["Wedding cook"]);
  const mine = (await say(sv, n, "4"))!;
  expect(mine).toContain("1. ");
  expect(await say(sv, n, "1")).toContain("Removed");
  expect(db.listings.length).toBe(0);
});

test("free today needs a listing; FREE / BUSY words work from anywhere for members", async () => {
  const { sv } = fake();
  const n = "919000000031";
  expect(await say(sv, n, "FREE")).toContain("Join first");
  await say(sv, n, "seva"); await say(sv, n, "2"); await say(sv, n, "Kumar"); await say(sv, n, "Jyothinagar");
  await say(sv, n, "0"); // leave Seva
  expect(await say(sv, n, "free")).toContain("List yourself");
});

test("without the secret, finding works and joining waits (link to the web page)", async () => {
  const { sv } = fake({ ready: false });
  const n = "919000000041";
  expect(await say(sv, n, "seva")).toContain("opens soon");
  expect(await say(sv, n, "2")).toContain(`${APP}/seva`);
  await say(sv, n, "seva");
  expect(await say(sv, n, "1")).toContain("What are you looking for?");
});

test("0, menu words, links and forwards leave Seva so the rest of the bot answers", async () => {
  const { sv, db } = fake();
  const n = "919000000051";
  await say(sv, n, "seva");
  expect(await say(sv, n, "0")).toBeUndefined();
  expect(db.state.has(n)).toBe(false);
  await say(sv, n, "seva");
  expect(await say(sv, n, "see https://example.com")).toBeUndefined();
  await say(sv, n, "seva");
  expect(await handleSeva({ id: "x", from: n, text: "a note", kind: "text", phoneNumberId: "p", forwarded: true }, "en", APP, sv)).toBeUndefined();
});

test("Telugu replies and names", async () => {
  const { sv } = fake();
  const n = "919000000061";
  expect(await say(sv, n, "సేవ", "te")).toContain("ఫింగర్‌టిప్ సేవ");
  expect(await say(sv, n, "1", "te")).toContain("సేవలు");
  expect(cleanName("  రమేష్  ")).toBe("రమేష్");
  expect(peopleText("te", KINDS[0]!, KINDS[0]!.items[0]!, "a" as Side, [], APP)).toContain("ఇంకా ఎవరూ లేరు");
});

test("inside the bot: a Seva '1' is not stored as the patient group, and the front desk shows 8", async () => {
  const { sv } = fake();
  const saved: unknown[] = []; const sent: string[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact(_n, c) { saved.push(c); }, async recordOutbound() {}, async applyStatus() {} };
  const send = async (b: unknown) => { sent.push((b as { text: { body: string } }).text.body); return { id: null, status: "dry_run", error: null }; };
  const msg = (id: string, body: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "p" }, messages: [{ id, from: "919000000071", type: "text", text: { body } }] } }] }] });
  const hook = async (m: Parameters<typeof handleOps>[0], lang: "en" | "te") => handleSeva(m, lang, APP, sv);
  await processPayload(msg("a", "hi"), store, send, APP, hook);
  expect(sent[0]).toContain("8 – 🤝 Fingertip Seva");
  await processPayload(msg("b", "8"), store, send, APP, hook);
  await processPayload(msg("c", "1"), store, send, APP, hook);
  expect(sent[2]).toContain("What are you looking for?");
  expect(saved.some((c) => (c as { segment?: string }).segment === "patient")).toBe(false);
});

test("Seva logic matches the smooth-responder v11 copy", async () => {
  const a = await Bun.file(new URL("./wa-seva.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v11/seva.ts", import.meta.url)).text();
  expect(a).toBe(b.replace('"./bot.ts"', '"./wa-bot"'));
});

test("HOTEL still opens the hotel app (kept from live version 33) and is not swallowed by Seva", async () => {
  const { sv } = fake();
  const sent: unknown[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact() {}, async recordOutbound() {}, async applyStatus() {} };
  const msg = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "p" }, messages: [{ id: "h", from: "919000000081", type: "text", text: { body: "hotel" } }] } }] }] };
  await processPayload(msg, store, async (b) => { sent.push(b); return { id: null, status: "dry_run", error: null }; }, APP, async (m, lang) => handleSeva(m, lang, APP, sv));
  expect(JSON.stringify(sent[0])).toContain("fingertip-easy-hotel");
  expect((sent[0] as { type: string }).type).toBe("interactive");
});
