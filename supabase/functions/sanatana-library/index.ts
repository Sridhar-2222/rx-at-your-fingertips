// sanatana-library: loads the Bhagavad Gita pilot into the knowledge library (owner, 4 Dec 2026: "apply the library").
// One job only: read the 701 Sanskrit verses from this repository at a pinned commit, check the file's fingerprint,
// add the same text in Telugu letters, and store each verse once with status "collected". Running it again adds nothing.
// It takes no input from the caller, so it needs no sign-in: anyone who calls it can only repeat this same load.
// The Telugu-letter conversion is the same table as src/lib/deva-telugu.ts (kept in step by hand; that file has the tests).
const SOURCE = "https://raw.githubusercontent.com/Sridhar-2222/rx-at-your-fingertips/36a69c393b7c8202afa77a345caefd3ea21a6ccb/supabase/library/gita/verses.json";
const SOURCE_SHA256 = "77c16c5a3768c811f2eddac77e14c775bd314b997ff675c6943ece326e1ad068";
const SOURCE_URL = "https://github.com/gita/gita";

const SAME = (c: number) =>
  (c >= 0x0901 && c <= 0x0903) || (c >= 0x0905 && c <= 0x090c) || c === 0x090f || c === 0x0910 || c === 0x0913 || c === 0x0914 ||
  (c >= 0x0915 && c <= 0x0928) || (c >= 0x092a && c <= 0x0930) || c === 0x0932 || c === 0x0933 || (c >= 0x0935 && c <= 0x0939) ||
  c === 0x093d || (c >= 0x093e && c <= 0x0944) || c === 0x0947 || c === 0x0948 || c === 0x094b || c === 0x094c || c === 0x094d ||
  c === 0x0960 || c === 0x0961 || (c >= 0x0966 && c <= 0x096f);
export function devaToTelugu(input: string): string {
  let out = "";
  for (const ch of input) {
    const c = ch.codePointAt(0)!;
    if (c < 0x0900 || c > 0x097f) out += ch;
    else if (SAME(c)) out += String.fromCodePoint(c + 0x300);
    else if (c === 0x0950) out += "ఓం";
    else if (c === 0x093c) out += "";
    else if (c === 0x0964 || c === 0x0965) out += ch;
    else throw new Error("unmapped_letter_" + c.toString(16));
  }
  return out;
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

async function load(): Promise<Record<string, unknown>> {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const h = { apikey: key, authorization: "Bearer " + key, "content-type": "application/json" };
  const rest = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(url + "/rest/v1/" + path, { ...init, headers: { ...h, ...(init.headers ?? {}) } });
    if (!r.ok) throw new Error("rest_" + r.status + "_" + path.split("?")[0] + "_" + (await r.text()).slice(0, 60));
    return r.status === 204 || r.headers.get("content-length") === "0" ? null : await r.json().catch(() => null);
  };
  const src = await fetch(SOURCE);
  if (!src.ok) throw new Error("source_" + src.status);
  const raw = await src.text();
  if ((await sha(raw)) !== SOURCE_SHA256) throw new Error("source_fingerprint_mismatch");
  const verses = JSON.parse(raw) as [string, string][];
  if (verses.length !== 701) throw new Error("source_count_" + verses.length);

  await rest("sanatana_lib_works?on_conflict=category_id,title", {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ category_id: "itihasa", title: "Bhagavad Gita", title_te: "భగవద్గీత", language: "sa", tradition: "common", region: "all India" }),
  });
  const work = ((await rest("sanatana_lib_works?category_id=eq.itihasa&title=eq.Bhagavad%20Gita&select=id")) as { id: string }[])[0].id;
  let sources = (await rest("sanatana_lib_sources?work_id=eq." + work + "&url=eq." + encodeURIComponent(SOURCE_URL) + "&select=id")) as { id: string }[];
  if (!sources.length) {
    sources = (await rest("sanatana_lib_sources", {
      method: "POST",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({ work_id: work, kind: "original", publisher: "gita/gita on GitHub", url: SOURCE_URL, licence: "public_domain", licence_note: "Ancient Sanskrit original; file data/verse.json, field text only, repository under the Unlicense" }),
    })) as { id: string }[];
  }
  const source = sources[0].id;
  const rows = [];
  for (let i = 0; i < verses.length; i++) {
    const [ref, text] = verses[i];
    rows.push({ work_id: work, source_id: source, ref, seq: i + 1, original: text, original_te: devaToTelugu(text), status: "collected", content_sha: await sha(text) });
  }
  for (let i = 0; i < rows.length; i += 100) {
    await rest("sanatana_lib_passages?on_conflict=source_id,ref", {
      method: "POST",
      headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 100)),
    });
  }
  const count = await fetch(url + "/rest/v1/sanatana_lib_passages?work_id=eq." + work + "&select=id", { method: "HEAD", headers: { ...h, prefer: "count=exact" } });
  return { ok: true, work: "Bhagavad Gita", sent: rows.length, stored: Number((count.headers.get("content-range") ?? "/0").split("/")[1]) };
}

if (import.meta.main) {
  Deno.serve(async (req) => {
    const op = new URL(req.url).pathname.replace(/\/+$/, "").split("/").pop();
    if (op !== "run") return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "content-type": "application/json" } });
    try {
      const out = await load();
      console.log(JSON.stringify({ fn: "sanatana-library", event: "loaded", ...out }));
      return new Response(JSON.stringify(out), { headers: { "content-type": "application/json" } });
    } catch (e) {
      const name = e instanceof Error ? e.message.slice(0, 160) : "unknown";
      console.log(JSON.stringify({ fn: "sanatana-library", event: "failed", name }));
      return new Response(JSON.stringify({ error: "failed" }), { status: 500, headers: { "content-type": "application/json" } });
    }
  });
}
