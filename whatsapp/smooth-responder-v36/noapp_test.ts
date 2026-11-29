// Owner (29 Nov 2026): "Let us refrain from the word app" / "remove app words across WhatsApp". No reply text in
// this bot may say "app" or "యాప్" (web addresses and code names excluded). Words people may SEND (inputs) stay.
import { assert } from "jsr:@std/assert@1";

const ALLOWED = [
  /ఆటో యాప్\)/,                     // autos.ts isRegister: a word people may type to register (input, not a reply)
  /Register for the app: \\"REGISTER\\"/, // handler.ts voice prompt to the speech model (never shown to people)
  /^"app"$/, /\| "app" \|/,          // bizmenu.ts item mode names (code)
  /lovable\.app"$/,                   // chatonly.ts: our own web addresses (the links it cuts), not words
];
Deno.test("no reply says app / యాప్ (whole bot)", async () => {
  const STR = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/gs;
  const bad: string[] = [];
  for await (const e of Deno.readDir(new URL(".", import.meta.url))) {
    if (!e.name.endsWith(".ts") || e.name.endsWith("_test.ts")) continue;
    // Comments are not replies: drop /* */ blocks and whole-line // comments first.
    const src = (await Deno.readTextFile(new URL(e.name, import.meta.url)))
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
      // Regular-expression lines (e.g. ops.ts URL_RE, which contains quote characters) are code, not text.
      .replace(/^.*=\s*\/.*\/[gimsuy]*;\s*$/gm, "");
    for (const m of src.matchAll(STR)) {
      const t = m[0].replace(/https?:\/\/[^\s"'`]*/g, "").replace(/\$\{[^}]*\}/g, "").replace(/(^|[\s"'`(])\/[a-z0-9/_-]+/g, "$1");
      if (!/\b[Aa]pps?\b|యాప్/.test(t)) continue;
      const line = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
      if (ALLOWED.some((r) => r.test(m[0]) || r.test(line))) continue;
      bad.push(`${e.name}: ${m[0].slice(0, 90)}`);
    }
  }
  assert(bad.length === 0, bad.join("\n"));
});
