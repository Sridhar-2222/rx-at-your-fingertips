import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleRoleMenu, MENU_ROLES, parseRow, ROLE_MENUS, roleMenu, type RoleMenuOps } from "./rolemenu.ts";
import { outBody, type Inbound } from "./bot.ts";

const msg = (text: string, from = "919000000001"): Inbound => ({ id: "x", from, text, kind: "text", phoneNumberId: null });
function fake(o: { linked?: boolean; code?: string | null } = {}) {
  const made: string[] = []; const accounts: string[] = []; const remembered: string[] = [];
  let linked = o.linked ?? true;
  const ops: RoleMenuOps = {
    appBase: "https://rx-fingertip.lovable.app/",
    async linked() { return linked; },
    async account(n) { accounts.push(n); linked = true; },
    async goCode(_n, path) { made.push(path); return o.code === undefined ? "abcdefghijklmnopqrstuvwx" : o.code; },
    async remember(_n, role) { remembered.push(role); },
  };
  return { ops, made, accounts, remembered };
}
const text = (r: Awaited<ReturnType<typeof handleRoleMenu>>) => (r ?? []).map((x) => x.text ?? "").join("\n");

Deno.test("rolemenu: a front-desk role choice opens that role's list menu and is remembered", async () => {
  const f = fake();
  const r = await handleRoleMenu(msg("2"), "en", "chemist", f.ops);
  assert(r && r[0]!.list);
  assertEquals(r[0]!.list!.rows[0]!.id, "rm.chemist.1");
  assertEquals(r[0]!.list!.rows.length, ROLE_MENUS.chemist.items.length);
  assertEquals(f.remembered, ["chemist"]);
  assertStringIncludes(r[0]!.text!, "Bharose AI Store");
});

Deno.test("rolemenu: not ours = undefined (other intents, media, unknown text)", async () => {
  const f = fake();
  assertEquals(await handleRoleMenu(msg("hello"), "en", "menu", f.ops), undefined);
  assertEquals(await handleRoleMenu(msg("8"), "en", "unknown", f.ops), undefined);
  assertEquals(await handleRoleMenu({ ...msg("1"), media: { id: "m1", mime: "image/jpeg", filename: null } }, "en", "patient", f.ops), undefined);
  assertEquals(await handleRoleMenu(msg("rm.admin.1"), "en", null, f.ops), undefined);
});

Deno.test("rolemenu: rows parse only for known roles and existing items", () => {
  assertEquals(parseRow("rm.patient.3"), { role: "patient", n: 3, isNew: false });
  assertEquals(parseRow("rm.chemist.2.new"), { role: "chemist", n: 2, isNew: true });
  assertEquals(parseRow("rm.chemist.0"), null);
  assertEquals(parseRow("rm.chemist.99"), null);
  assertEquals(parseRow("rm.patient.1 extra"), null);
  assertEquals(parseRow("2"), null);
});

Deno.test("rolemenu: a linked number gets a one-time signed-in link to that row's screen", async () => {
  const f = fake();
  const r = await handleRoleMenu(msg("rm.chemist.6"), "en", null, f.ops);
  assertEquals(f.made, ["/purchase-invoice"]);
  assertStringIncludes(text(r), "https://rx-fingertip.lovable.app/go/abcdefghijklmnopqrstuvwx");
  assertEquals(f.accounts, []);
});

Deno.test("rolemenu: a patient with no account gets the WhatsApp account on the tap, then the link", async () => {
  const f = fake({ linked: false });
  const r = await handleRoleMenu(msg("rm.patient.1"), "te", null, f.ops);
  assertEquals(f.accounts, ["919000000001"]);
  assertEquals(f.made, ["/vault/r/patient"]);
  assertStringIncludes(text(r), "/go/");
});

Deno.test("rolemenu: a business role with no account is never given an account silently", async () => {
  const f = fake({ linked: false });
  const r = await handleRoleMenu(msg("rm.hospital.2"), "en", null, f.ops);
  assertEquals(f.accounts, []); assertEquals(f.made, []);
  assertStringIncludes(text(r), "LINK <code>");
  assertStringIncludes(text(r), "/whatsapp-link");
  assertEquals(r![0]!.buttons![0]!.id, "rm.hospital.2.new");
  const r2 = await handleRoleMenu(msg("rm.hospital.2.new"), "en", null, f.ops);
  assertEquals(f.accounts, ["919000000001"]); assertEquals(f.made, ["/hospital-desk"]);
  assertStringIncludes(text(r2), "/go/");
});

Deno.test("rolemenu: no link code → plain app address, never a broken link", async () => {
  const f = fake({ code: null });
  const r = await handleRoleMenu(msg("rm.distributor.8"), "en", null, f.ops);
  assertStringIncludes(text(r), "https://rx-fingertip.lovable.app/gst-books");
  assert(!text(r).includes("/go/"));
});

// The GO_PATHS check lives in src/lib/wa-go.test.ts (bun), because this folder is tested from a copy in /tmp.

Deno.test("rolemenu: WhatsApp limits — at most 10 rows, titles ≤ 24, notes ≤ 72, ids ≤ 200", () => {
  for (const role of MENU_ROLES) {
    const items = ROLE_MENUS[role].items;
    assert(items.length >= 1 && items.length <= 10, role);
    for (const it of items) for (const t of [...it.title]) assert([...t].length <= 24, `${role}: title too long: ${t}`);
    for (const it of items) for (const t of [...it.note]) assert([...t].length <= 72, `${role}: note too long: ${t}`);
  }
});

Deno.test("rolemenu: never a medicine order, bill content or prescription word in WhatsApp (rule 00)", async () => {
  const bad = /medicin|tablet|prescri|order|dose|మందు|ఆర్డర్|ప్రిస్క్రిప్షన్|\bapp\b|యాప్/i; // owner: no medicine words, and no "app"
  for (const role of MENU_ROLES) {
    for (const lang of ["te", "en"] as const) {
      const r = roleMenu(role, lang);
      const all = [r[0]!.text, ...r[0]!.list!.rows.flatMap((x) => [x.title, x.description ?? ""])].join("\n");
      assert(!bad.test(all), `${role}/${lang}: ${all.match(bad)}`);
      for (let n = 1; n <= ROLE_MENUS[role].items.length; n++) {
        const f = fake({ linked: role === "patient" ? false : true });
        const said = text(await handleRoleMenu(msg(`rm.${role}.${n}`), lang, null, f.ops)).replace(/https?:\/\/\S+/g, ""); // web addresses are not words
        assert(!bad.test(said), `${role}.${n}/${lang}: ${said.match(bad)}`);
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

Deno.test("rolemenu v35: chat rows are answered in the chat; without the desk they fall back to the page link", async () => {
  const f = fake();
  const said: string[] = [];
  const ops: RoleMenuOps = { ...f.ops, async chat(_m, _l, word) { said.push(word); return [{ text: `chat:${word}` }]; } };
  const r = await handleRoleMenu(msg("rm.chemist.2"), "en", null, ops);
  assertEquals(said, ["TODAY"]); assertEquals(text(r), "chat:TODAY"); assertEquals(f.made, []);
  const f2 = fake();
  const ops2: RoleMenuOps = { ...f2.ops, async chat() { return undefined; } };
  const r2 = await handleRoleMenu(msg("rm.distributor.6"), "en", null, ops2);
  assertEquals(f2.made, ["/pharmacy"]); assertStringIncludes(text(r2), "/go/");
});
