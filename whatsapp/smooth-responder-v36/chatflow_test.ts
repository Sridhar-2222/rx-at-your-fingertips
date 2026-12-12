import { assertEquals } from "jsr:@std/assert@1";
import { checkChatflow, defaultChatflow, menuFrom } from "./chatflow.ts";
import { homeMenu } from "./homemenu.ts";

Deno.test("chatflow: the default config reproduces the built-in Hi menu exactly, in both languages", () => {
  const d = defaultChatflow();
  const c = checkChatflow(d);
  assertEquals(c.ok, true);
  for (const lang of ["te", "en"] as const) assertEquals(menuFrom(d, lang), homeMenu(lang));
  assertEquals(menuFrom(null, "te"), homeMenu("te"));
});

Deno.test("chatflow: renamed, reordered and hidden rows change only words and order", () => {
  const d = defaultChatflow();
  const rows = [...d.rows].reverse().map((r) => (r.id === "hm.r.pujari" ? { ...r, hidden: true } : r.id === "hm.r.devotee" ? { ...r, en: "🛕 Temple home" } : r));
  const out = menuFrom({ ...d, rows }, "en")[0]!;
  const ids = out.list!.rows.map((r) => r.id);
  assertEquals(ids.includes("hm.r.pujari"), false);
  assertEquals(ids[0], rows[0]!.id);
  assertEquals(out.list!.rows.find((r) => r.id === "hm.r.devotee")!.title, "🛕 Temple home");
});

Deno.test("chatflow: unknown destinations, duplicates, over-long text and medicine/link wording are refused as a whole", () => {
  const d = defaultChatflow();
  const bad = (rows: unknown[], extra: Record<string, unknown> = {}) => checkChatflow({ ...d, rows, ...extra });
  assertEquals(bad([{ id: "hm.r.hacked", te: "a", en: "a" }]).ok, false);
  assertEquals(bad([d.rows[0], d.rows[0]]).ok, false);
  assertEquals(bad([{ ...d.rows[0], en: "x".repeat(25) }]).ok, false);
  assertEquals(bad([{ ...d.rows[0], en: "Order medicines" }]).ok, false);
  assertEquals(bad([{ ...d.rows[0], descEn: "see https://evil.example" }]).ok, false);
  assertEquals(bad(d.rows.map((r) => ({ ...r, hidden: true }))).ok, false);
  assertEquals(checkChatflow({ ...d, welcomeTe: "" }).ok, false);
  assertEquals(checkChatflow(null).ok, false);
  assertEquals(bad([...d.rows, ...d.rows.map((r) => ({ ...r, id: r.id + "x" }))]).ok, false);
});

Deno.test("chatflow: a broken config at run time falls back to the built-in menu", () => {
  const broken = { welcomeTe: "", welcomeEn: "", rows: [] } as never;
  assertEquals(menuFrom(broken, "te"), homeMenu("te"));
});
