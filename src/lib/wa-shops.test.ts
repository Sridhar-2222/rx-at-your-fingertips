import { expect, test } from "bun:test";
import { cleanWord, dayText, endingSoon, goodWord, handleShops, maybeShopWord, parseCaption, pickSection, suggestWord, type Kept, type MyProduct, type Product, type ShopCard, type ShopMe, type ShopOps, type ShopState } from "./wa-shops";
import { outBody, processPayload, type BotStore, type Inbound, type Out } from "./wa-bot";
import type { SevaState } from "./wa-seva";

const APP = "https://app.x";
const OWNER = "919800000001";
const CUST = "919800000009";

function fake(opts: { check?: Kept["check"]; other?: boolean; keep?: "not_configured" } = {}) {
  const db = {
    state: new Map<string, ShopState>(),
    shops: [] as (ShopCard & { active: boolean })[],
    products: [] as (Product & { shop: string; section: string; expires: string | null; active: boolean })[],
    requests: [] as { product: string; customer: string }[],
    kept: 0,
  };
  const sh: ShopOps = {
    botNumber: "917842449808",
    async state(n) { return { shop: db.state.get(n) ?? null, other: !!opts.other && !db.state.has(n) }; },
    async setState(n, s) { db.state.set(n, s); },
    async clearState(n) { db.state.delete(n); },
    async me(n) { const s = db.shops.find((x) => x.owner_wa === n); return s ? { id: s.id, word: s.word, name: s.name, kind: s.kind, area: s.area, active: s.active } as ShopMe : null; },
    async create(n, name, area, kind, word) {
      if (db.shops.some((x) => x.word === word)) throw new Error("word_taken");
      db.shops.push({ id: `s${db.shops.length + 1}`, word, name, kind, area, owner_wa: n, active: true });
      return word;
    },
    async keepPhoto() {
      if (opts.keep) return opts.keep;
      db.kept++;
      return { media_id: `meta${db.kept}`, expires: new Date(Date.now() + 29 * 86_400_000).toISOString(), check: opts.check ?? "ok" };
    },
    async addProduct(n, section, name, price, mediaId, expires) {
      if (/tablet|dolo/i.test(name)) throw new Error("medicine_not_allowed");
      const s = db.shops.find((x) => x.owner_wa === n)!;
      const id = `p${db.products.length + 1}`;
      db.products.push({ id, shop: s.id, section, name, price_paise: price, wa_media_id: mediaId, photo_path: null, expires, active: true });
      return id;
    },
    async myProducts(n) {
      const s = db.shops.find((x) => x.owner_wa === n)!;
      return db.products.filter((p) => p.shop === s.id).reverse().map((p): MyProduct => ({ id: p.id, section: p.section, name: p.name, price_paise: p.price_paise, wa_media_expires: p.expires, active: p.active }));
    },
    async hide(_n, id) { const p = db.products.find((x) => x.id === id); if (p) p.active = false; return !!p; },
    async myRequests() { return db.requests.map((r, i) => ({ id: `r${i}`, product: db.products.find((p) => p.id === r.product)?.name ?? null, customer_wa: r.customer, phone: `+${r.customer}`, status: "new", created_at: new Date().toISOString() })); },
    async shopByWord(word) { const s = db.shops.find((x) => x.word === word.toUpperCase() && x.active); return s ? { id: s.id, word: s.word, name: s.name, kind: s.kind, area: s.area, owner_wa: s.owner_wa } : null; },
    async sections(shop) {
      const secs: string[] = [];
      for (const p of db.products) if (p.shop === shop && p.active && !secs.includes(p.section)) secs.push(p.section);
      return secs.map((section) => ({ section, items: db.products.filter((p) => p.shop === shop && p.section === section && p.active).length }));
    },
    async products(shop, section, offset) { return db.products.filter((p) => p.shop === shop && p.section === section && p.active).reverse().slice(offset, offset + 5); },
    async request(customer, product) {
      const p = db.products.find((x) => x.id === product)!;
      const s = db.shops.find((x) => x.id === p.shop)!;
      db.requests.push({ product, customer });
      return { owner_wa: s.owner_wa, shop_name: s.name, product: p.name };
    },
    photoUrl(path) { return `https://db.x/storage/v1/object/public/bs-photos/${path}`; },
  };
  return { db, sh };
}
const say = (sh: ShopOps, from: string, text: string, lang: "en" | "te" = "en") =>
  handleShops({ id: "x", from, text, kind: "text", phoneNumberId: "pid" }, lang, APP, sh);
const photo = (sh: ShopOps, from: string, caption: string, mime = "image/jpeg") =>
  handleShops({ id: "x", from, text: "", kind: "image", phoneNumberId: "pid", media: { id: "in1", mime, filename: null, caption } }, "en", APP, sh);
const txt = (r: unknown) => (typeof r === "string" ? r : JSON.stringify(r));

async function makeShop(sh: ShopOps) {
  await say(sh, OWNER, "SHOP");
  await say(sh, OWNER, "Sri Lakshmi Silks");
  await say(sh, OWNER, "Karimnagar");
  await say(sh, OWNER, "1"); // sarees
  return say(sh, OWNER, "1"); // use suggested word
}

test("captions: name and price, section from the template, shop words", () => {
  expect(parseCaption("Pochampally silk 4800")).toEqual({ name: "Pochampally silk", price: 480000 });
  expect(parseCaption("Kanchi silk ₹9,500")).toEqual({ name: "Kanchi silk", price: 950000 });
  expect(parseCaption("6 m cotton saree 1450 rupees")).toEqual({ name: "6 m cotton saree", price: 145000 });
  expect(parseCaption("Red blouse piece")).toEqual({ name: "Red blouse piece", price: null });
  expect(pickSection("sarees", "Pochampally silk 4800")).toBe("Silk");
  expect(pickSection("sarees", "Gadwal cotton")).toBe("Cotton");
  expect(pickSection("sarees", "పెళ్లి చీర")).toBe("Bridal");
  expect(pickSection("sarees", "Something new")).toBe("Silk");
  expect(pickSection("kirana", "Sunflower oil 1 litre 160")).toBe("Oil");
  expect(suggestWord("Sri Lakshmi Silks")).toBe("LAKSHMI");
  expect(suggestWord("AB")).toBe("");
  expect(cleanWord("lakshmi-2")).toBe("LAKSHMI2");
  expect(goodWord("SEVA")).toBe(false);
  expect(goodWord("12345")).toBe(false);
  expect(maybeShopWord("lakshmi")).toBe(true);
  expect(maybeShopWord("hi there")).toBe(false);
  expect(maybeShopWord("demo")).toBe(false);
  expect(dayText("2026-12-24T10:00:00Z")).toBe("24 Dec");
});

test("owner self-join: SHOP → name → area → type → word → ready with wa.me link", async () => {
  const { sh, db } = fake();
  expect(txt(await say(sh, OWNER, "SHOP"))).toContain("free WhatsApp shop");
  expect(txt(await say(sh, OWNER, "Sri Lakshmi Silks"))).toContain("area");
  expect(txt(await say(sh, OWNER, "Karimnagar"))).toContain("What kind of shop?");
  expect(txt(await say(sh, OWNER, "9"))).toContain("What kind of shop?"); // out of range asks again
  expect(txt(await say(sh, OWNER, "1"))).toContain("1 – Use LAKSHMI");
  const done = txt(await say(sh, OWNER, "1"));
  expect(done).toContain("Your shop LAKSHMI is ready");
  expect(done).toContain("https://wa.me/917842449808?text=LAKSHMI");
  expect(done).toContain(`${APP}/shop/LAKSHMI`);
  expect(db.shops[0]).toMatchObject({ word: "LAKSHMI", kind: "sarees", area: "Karimnagar", owner_wa: OWNER });
  // SHOP again = owner menu, not a second shop
  expect(txt(await say(sh, OWNER, "shop"))).toContain("1 – 📥 Customer requests");
});

test("word taken or a bot word asks for another word", async () => {
  const { sh, db } = fake();
  db.shops.push({ id: "s0", word: "LAKSHMI", name: "Other", kind: "other", area: null, owner_wa: "919811111111", active: true });
  await say(sh, OWNER, "SHOP"); await say(sh, OWNER, "Lakshmi Silks"); await say(sh, OWNER, "Town"); await say(sh, OWNER, "1");
  expect(txt(await say(sh, OWNER, "1"))).toContain("LAKSHMI is already another shop's word");
  expect(txt(await say(sh, OWNER, "seva"))).toContain("type your own word");
  expect(txt(await say(sh, OWNER, "LAKSHMI2"))).toContain("Your shop LAKSHMI2 is ready");
});

test("owner photo with caption adds a product; medicine refused; no caption asks for the name", async () => {
  const { sh, db } = fake();
  await makeShop(sh);
  const added = txt(await photo(sh, OWNER, "Pochampally silk 4800"));
  expect(added).toContain("Added: Pochampally silk ₹4,800 (Silk)");
  expect(added).toContain("Shown until");
  expect(db.products[0]).toMatchObject({ section: "Silk", price_paise: 480000, wa_media_id: "meta1" });
  // caption words refuse at once, before the photo is downloaded
  expect(txt(await photo(sh, OWNER, "Dolo 650 tablet strip 30"))).toContain("no medicines");
  expect(db.kept).toBe(1);
  // no caption → photo kept, then name + price
  expect(txt(await photo(sh, OWNER, ""))).toContain("Now send the name and price");
  expect(txt(await say(sh, OWNER, "Gadwal cotton 1450"))).toContain("Added: Gadwal cotton ₹1,450 (Cotton)");
  // not an owner: the photo goes to the other bot parts
  expect(await photo(sh, CUST, "my photo")).toBeUndefined();
  // PDFs are not products
  expect(await photo(sh, OWNER, "list", "application/pdf")).toBeUndefined();
});

test("photo check: medicine refused; unsure asks the owner", async () => {
  const med = fake({ check: "medicine" });
  await makeShop(med.sh);
  expect(txt(await photo(med.sh, OWNER, "Blue box 120"))).toContain("no medicines");
  expect(med.db.products).toHaveLength(0);
  const unsure = fake({ check: "unsure" });
  await makeShop(unsure.sh);
  expect(txt(await photo(unsure.sh, OWNER, "Blue box 120"))).toContain("is this a medicine or health product?");
  expect(txt(await say(unsure.sh, OWNER, "2"))).toContain("not added");
  expect(unsure.db.products).toHaveLength(0);
  await photo(unsure.sh, OWNER, "Steel box 120");
  expect(txt(await say(unsure.sh, OWNER, "1"))).toContain("Added: Steel box ₹120");
});

test("photos wait until the Meta token is set", async () => {
  const { sh } = fake({ keep: "not_configured" });
  await makeShop(sh);
  expect(txt(await photo(sh, OWNER, "Kanchi silk 9500"))).toContain(`${APP}/shop/LAKSHMI`);
});

test("customer: shop word → sections → photos → number = request + alert to the owner", async () => {
  const { sh, db } = fake();
  await makeShop(sh);
  for (const c of ["Pochampally silk 4800", "Kanchi silk 9500", "Gadwal cotton 1450"]) await photo(sh, OWNER, c);
  db.state.clear();
  const card = txt(await say(sh, CUST, "lakshmi"));
  expect(card).toContain("Sri Lakshmi Silks · Karimnagar");
  expect(card).toContain("1 – Silk");
  expect(card).toContain("2 – Cotton");
  const items = await say(sh, CUST, "1") as Out[];
  expect(Array.isArray(items)).toBe(true);
  expect(items[0]).toEqual({ image: { id: "meta2", caption: "1. Kanchi silk · ₹9,500" } });
  expect(items[1]!.image?.caption).toBe("2. Pochampally silk · ₹4,800");
  expect(items[2]!.text).toContain("Reply its number");
  const want = await say(sh, CUST, "I want 2") as Out[];
  expect(want[0]!.text).toContain("Sent to Sri Lakshmi Silks: Pochampally silk");
  expect(want[1]).toMatchObject({ to: OWNER });
  expect(want[1]!.text).toContain(`Customer: +${CUST}`);
  expect(want[1]!.text).toContain(`https://wa.me/${CUST}`);
  expect(db.requests).toEqual([{ product: "p1", customer: CUST }]);
  // owner sees it under MYSHOP → 1
  await say(sh, OWNER, "MYSHOP");
  expect(txt(await say(sh, OWNER, "1"))).toContain(`Pochampally silk · +${CUST}`);
});

test("one section opens the photos straight away; app photos go by public link; more pages", async () => {
  const { sh, db } = fake();
  await makeShop(sh);
  for (let i = 1; i <= 6; i++) await photo(sh, OWNER, `Silk saree ${i} 1000`);
  db.products[0]!.wa_media_id = null; db.products[0]!.photo_path = "s1/a.jpg";
  db.state.clear();
  const first = await say(sh, CUST, "LAKSHMI") as Out[];
  expect(first[0]!.text).toContain("Sri Lakshmi Silks");
  expect(first.filter((o) => o.image)).toHaveLength(5);
  expect(first[first.length - 1]!.text).toContain("M – see more");
  const more = await say(sh, CUST, "m") as Out[];
  const last = more.filter((o) => o.image);
  expect(last).toHaveLength(1);
  expect(last[0]!.image).toEqual({ link: "https://db.x/storage/v1/object/public/bs-photos/s1/a.jpg", caption: "6. Silk saree 1 · ₹1,000" });
  expect(txt(await say(sh, CUST, "m"))).toContain("That's all");
});

test("MYSHOP: products with expiry, remove one, link; ending-soon warning", async () => {
  const { sh, db } = fake();
  await makeShop(sh);
  await photo(sh, OWNER, "Pochampally silk 4800");
  await photo(sh, OWNER, "Kanchi silk 9500");
  db.products[1]!.expires = new Date(Date.now() - 3600_000).toISOString();
  expect(txt(await say(sh, OWNER, "MYSHOP"))).toContain("1 photo(s) end soon");
  const list = txt(await say(sh, OWNER, "2"));
  expect(list).toContain("Pochampally silk ₹4,800 · until");
  expect(list).toContain("Kanchi silk ₹9,500 · ⛔ photo ended – send again");
  expect(txt(await say(sh, OWNER, "1"))).toContain("Taken off");
  expect(db.products.find((p) => p.name === "Kanchi silk")!.active).toBe(false);
  expect(txt(await say(sh, OWNER, "3"))).toContain("https://wa.me/917842449808?text=LAKSHMI");
  expect(endingSoon([{ id: "a", section: "s", name: "n", price_paise: null, wa_media_expires: new Date(Date.now() + 10 * 86_400_000).toISOString(), active: true }])).toHaveLength(0);
});

test("menu words leave the shop chat; unknown words and other waiting steps are not taken", async () => {
  const { sh } = fake();
  await say(sh, OWNER, "SHOP");
  expect(await say(sh, OWNER, "0")).toBeUndefined();
  expect(await say(sh, CUST, "NOSUCH")).toBeUndefined();
  expect(await say(sh, CUST, "1")).toBeUndefined();
});

test("outBody builds image and text bodies and refuses bad ones", () => {
  expect(outBody({ text: "hi" }, CUST)).toEqual({ messaging_product: "whatsapp", to: CUST, type: "text", text: { body: "hi", preview_url: false } });
  expect(outBody({ image: { id: "abc", caption: "1. X" } }, CUST)).toEqual({ messaging_product: "whatsapp", to: CUST, type: "image", image: { id: "abc", caption: "1. X" } });
  expect(outBody({ image: { link: "http://insecure/x.jpg" } }, CUST)).toBeNull();
  expect(outBody({ to: "abc", text: "x" }, CUST)).toBeNull();
  expect(outBody({}, CUST)).toBeNull();
});

test("processPayload sends several messages, records each, and the owner alert as 'alert'", async () => {
  const { sh } = fake();
  await makeShop(sh);
  await photo(sh, OWNER, "Pochampally silk 4800");
  const sent: { to: string; type: string }[] = [];
  const rec: { kind: string; reply_to: string; to: string }[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact() {}, async recordOutbound(o) { rec.push(o); }, async applyStatus() {} };
  const msg = (id: string, from: string, body: string) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "pid" }, messages: [{ id, from, type: "text", text: { body } }] } }] }] });
  const send = async (b: unknown) => { sent.push(b as { to: string; type: string }); return { id: null, status: "dry_run", error: null }; };
  const hook = (m: Inbound, lang: "en" | "te") => handleShops(m, lang, APP, sh);
  await processPayload(msg("a", CUST, "LAKSHMI"), store, send, APP, hook);
  expect(sent.map((s) => s.type)).toEqual(["text", "image", "text"]);
  await processPayload(msg("b", CUST, "1"), store, send, APP, hook);
  expect(sent.slice(3).map((s) => s.to)).toEqual([CUST, OWNER]);
  expect(rec.slice(3)).toMatchObject([{ kind: "reply", reply_to: "b", to: CUST }, { kind: "alert", reply_to: "b#1", to: OWNER }]);
});

test("photo captions reach the hook through parsePayload", async () => {
  const seen: Inbound[] = [];
  const store: BotStore = { async claimEvent() { return true; }, async finishEvent() {}, async getContact() { return { opted_in: true, lang: "en" }; }, async upsertContact() {}, async recordOutbound() {}, async applyStatus() {} };
  const msg = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "pid" }, messages: [{ id: "i", from: OWNER, type: "image", image: { id: "MID1", mime_type: "image/jpeg", caption: "Kanchi silk 9500" } }] } }] }] };
  await processPayload(msg, store, async () => ({ id: null, status: "dry_run", error: null }), APP, async (m) => { seen.push(m); return null; });
  expect(seen[0]!.media).toEqual({ id: "MID1", mime: "image/jpeg", filename: null, caption: "Kanchi silk 9500" });
});

test("a Seva step keeps its numbers: the shop chat steps aside", async () => {
  const { sh } = fake();
  await makeShop(sh);
  const sevaWaiting = new Map<string, SevaState>([[CUST, { step: "name" }]]);
  const shOther: ShopOps = { ...sh, async state(n) { return sevaWaiting.has(n) ? { shop: null, other: true } : sh.state(n); } };
  expect(await say(shOther, CUST, "LAKSHMI")).toBeUndefined(); // the Seva name step gets "LAKSHMI"
  expect(await say(shOther, "919800000005", "LAKSHMI")).toBeTruthy();
});

test("business front desk mentions SHOP", async () => {
  const { replyFor } = await import("./wa-bot");
  expect(replyFor("business", "en", APP)).toContain("send SHOP");
  expect(replyFor("business", "te", APP)).toContain("SHOP");
  expect(replyFor("patient", "en", APP)).not.toContain("SHOP");
});

test("shop logic matches the smooth-responder v14 copy", async () => {
  const a = await Bun.file(new URL("./wa-shops.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v15/shops.ts", import.meta.url)).text();
  expect(a).toBe(b.replace('"./bot.ts"', '"./wa-bot"'));
});

test("templates match the app's shop templates (sections per business type)", async () => {
  const { TEMPLATES } = await import("./bs-shop");
  const { KINDS } = await import("./wa-shops");
  for (const t of TEMPLATES) {
    const k = KINDS.find((x) => x.kind === t.kind)!;
    expect(k.sections).toEqual(t.sections);
    expect(k.welcome).toEqual(t.welcome);
  }
  expect(KINDS).toHaveLength(TEMPLATES.length);
});

test("v14: captions carry Telugu name, unit price and details; shop card both names + about; link has credit", async () => {
  const { productCaption, bothNames } = await import("./wa-shops");
  const x = { id: "p", name: "Kanchi silk", name_te: "కంచి పట్టు", price_paise: 950000, unit: "piece", colour: "Maroon", size: "6.3 m", brand: null, fabric: "Pure silk", note: "With blouse", wa_media_id: "m", photo_path: null };
  expect(productCaption(1, x, "en")).toBe("1. Kanchi silk (కంచి పట్టు) · ₹9,500 / piece\nColour: Maroon · Fabric: Pure silk · Size: 6.3 m · With blouse");
  expect(productCaption(2, x, "te")).toBe("2. కంచి పట్టు (Kanchi silk) · ₹9,500 / piece\nరంగు: Maroon · బట్ట: Pure silk · సైజు: 6.3 m · With blouse");
  expect(productCaption(3, { id: "q", name: "Cotton", price_paise: null, wa_media_id: null, photo_path: null }, "en")).toBe("3. Cotton");
  expect(bothNames({ name: "Lakshmi Silks", name_te: "లక్ష్మి సిల్క్స్" }, "en")).toBe("Lakshmi Silks (లక్ష్మి సిల్క్స్)");
  expect(bothNames({ name: "Lakshmi Silks", name_te: null }, "te")).toBe("Lakshmi Silks");
});
