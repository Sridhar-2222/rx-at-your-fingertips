import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleRoleMenu, MENU_ROLES, parseRow, ROLE_MENUS, roleMenu, rowTap, type RoleMenuOps } from "./rolemenu.ts";
import { outBody, type Inbound } from "./bot.ts";

const msg = (text: string, from = "919000000001"): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null });
function fake(desk: "yes" | "not_linked" | "no_shop" = "yes") {
  const remembered: string[] = [];
  const ops: RoleMenuOps = {
    async remember(_n, role) { remembered.push(role); },
    async hasDesk() { return desk; },
    linkPage: "https://rx-fingertip.lovable.app/whatsapp-link",
  };
  return { ops, remembered };
}
const textOf = (r: { text?: string }[] | undefined) => (r ?? []).map((x) => x.text ?? "").join("\n");

/** Every word the bot answers today (v36). A row must carry one of them, so a tap always gets a chat answer. */
const CHAT_WORDS = ["TODAY", "MONEY", "DUES", "STAFF", "GST", "MY PAPERS", "HOSPITALS", "AUTO", "LATER", "SEVA", "JOBS", "SHOP", "MYSHOP", "REG"];

Deno.test("rolemenu v36: a front-desk role choice opens that role's chat menu and is remembered", async () => {
  const f = fake();
  const r = await handleRoleMenu(msg("2"), "en", "chemist", f.ops);
  assert(r && r[0]!.list);
  assertEquals(r[0]!.list!.rows[0]!.id, "rm.chemist.1");
  assertEquals(r[0]!.list!.rows.length, ROLE_MENUS.chemist.items.length);
  assertEquals(f.remembered, ["chemist"]);
  assertStringIncludes(r[0]!.text!, "right here in this chat");
});

Deno.test("rolemenu: not ours = undefined (other intents, media, unknown text)", async () => {
  const f = fake();
  assertEquals(await handleRoleMenu(msg("hello"), "en", "menu", f.ops), undefined);
  assertEquals(await handleRoleMenu(msg("8"), "en", "unknown", f.ops), undefined);
  assertEquals(await handleRoleMenu({ ...msg("1"), media: { id: "m1", mime: "image/jpeg", filename: null } }, "en", "patient", f.ops), undefined);
  assertEquals(await rowTap(msg("rm.admin.1"), "en", f.ops), null);
  assertEquals(await rowTap(msg("hello"), "en", f.ops), null);
});

Deno.test("rolemenu: rows parse only for known roles and existing items (old .new buttons still read)", () => {
  assertEquals(parseRow("rm.patient.3"), { role: "patient", n: 3 });
  assertEquals(parseRow("rm.chemist.2.new"), { role: "chemist", n: 2 });
  assertEquals(parseRow("rm.chemist.0"), null);
  assertEquals(parseRow("rm.chemist.99"), null);
  assertEquals(parseRow("rm.patient.1 extra"), null);
  assertEquals(parseRow("2"), null);
});

Deno.test("rolemenu v36: every row is a chat word the bot answers — never a page path", () => {
  for (const role of MENU_ROLES) for (const it of ROLE_MENUS[role].items) {
    assert(CHAT_WORDS.includes(it.chat), `${role}: ${it.chat}`);
    assert(!("path" in it), `${role}: ${it.chat} still has a page path`);
  }
});

Deno.test("rolemenu v36: a tap becomes its chat word; desk words check the shop link first", async () => {
  assertEquals(await rowTap(msg("rm.patient.2"), "en", fake().ops), { word: "AUTO" });
  assertEquals(await rowTap(msg("rm.chemist.2"), "en", fake("yes").ops), { word: "MONEY" });
  const nl = await rowTap(msg("rm.chemist.2"), "en", fake("not_linked").ops);
  assert(nl && "reply" in nl);
  assertStringIncludes(textOf(nl.reply), "LINK <code>");
  assertStringIncludes(textOf(nl.reply), "/whatsapp-link");
  const ns = await rowTap(msg("rm.distributor.1"), "te", fake("no_shop").ops);
  assert(ns && "reply" in ns);
  // Patient rows never need a shop link.
  assertEquals(await rowTap(msg("rm.patient.1"), "en", fake("not_linked").ops), { word: "HOSPITALS" });
});

Deno.test("rolemenu: WhatsApp limits — at most 10 rows, titles ≤ 24, notes ≤ 72", () => {
  for (const role of MENU_ROLES) {
    const items = ROLE_MENUS[role].items;
    assert(items.length >= 1 && items.length <= 10, role);
    for (const it of items) for (const t of [...it.title]) assert([...t].length <= 24, `${role}: title too long: ${t}`);
    for (const it of items) for (const t of [...it.note]) assert([...t].length <= 72, `${role}: note too long: ${t}`);
  }
});

Deno.test("rolemenu: never a medicine word, \"app\" or a page promise in WhatsApp (rule 00, v36)", async () => {
  const bad = /medicin|tablet|prescri|order|dose|మందు|ఆర్డర్|ప్రిస్క్రిప్షన్|\bapp\b|యాప్|\bpage\b|పేజీ/i;
  for (const role of MENU_ROLES) {
    for (const lang of ["te", "en"] as const) {
      const r = roleMenu(role, lang);
      const all = [r[0]!.text, ...r[0]!.list!.rows.flatMap((x) => [x.title, x.description ?? ""])].join("\n");
      assert(!bad.test(all), `${role}/${lang}: ${all.match(bad)}`);
      for (let n = 1; n <= ROLE_MENUS[role].items.length; n++) {
        for (const d of ["not_linked", "no_shop"] as const) {
          const t = await rowTap(msg(`rm.${role}.${n}`), lang, fake(d).ops);
          const said = t && "reply" in t ? textOf(t.reply).replace(/https?:\/\/\S+/g, "") : "";
          assert(!/medicin|tablet|prescri|order|dose|మందు|ఆర్డర్|\bapp\b|యాప్/i.test(said), `${role}.${n}/${lang}: ${said}`);
        }
      }
    }
  }
});

Deno.test("rolemenu: the list becomes a valid WhatsApp interactive list body", () => {
  const b = outBody(roleMenu("patient", "en")[0]!, "919000000001") as Record<string, any>;
  assertEquals(b.type, "interactive");
  assertEquals(b.interactive.type, "list");
  assertEquals(b.interactive.action.button, "Open menu");
  assertEquals(b.interactive.action.sections[0].rows[0].id, "rm.patient.1");
  assert(b.interactive.action.sections[0].rows.length <= 10);
});
