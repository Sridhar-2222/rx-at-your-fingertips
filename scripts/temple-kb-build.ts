// Temple Knowledge DB build (CLAUDE, 12 Dec 2026). Run: bun scripts/temple-kb-build.ts
// Reads every staged Temple source in the repo, merges them into ONE set of rows with no duplicates, and writes:
//   docs/sanatana/db/temple-knowledge.json          (all rows, for review and for other tools)
//   docs/sanatana/db/build-report.json              (counts, merges, skipped duplicates, problems)
//   docs/sanatana/db/readings-batch1.te.json        (readings in the parayana reader's import format, Telugu letters)
//   supabase/migrations/20261212233100_temple_knowledge_seed.sql (idempotent inserts; nothing is deleted or overwritten)
// Sources: PR #748 staged records (docs/sanatana/staged/records*.json), PR #780 discovery data (docs/sanatana/db/sources/
// from-pr780.json), expansion batch 1 and readings batch 1 (docs/sanatana/db/sources/). Exit code 1 on any problem.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { devaToTelugu } from "../src/lib/deva-telugu";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => JSON.parse(readFileSync(root + p, "utf8"));
const problems: string[] = [];

type Rec = { id: string; category: string; kind?: string; entity_type?: string; te: any; en: any; location?: any; source?: string; provenance?: any; uncertainty?: any; tags?: string[] };
const staged: Rec[] = [
  ...read("docs/sanatana/staged/records.json"),
  ...read("docs/sanatana/staged/records-seed-places.json"),
  ...read("docs/sanatana/staged/records-puri-jagannatha.json"),
  ...read("docs/sanatana/staged/records-festivals-philosophy.json"),
];
const pr780 = read("docs/sanatana/db/sources/from-pr780.json");
const exp = read("docs/sanatana/db/sources/expansion-20261212.json");
const rd = read("docs/sanatana/db/sources/readings-batch1.json");

// ---- states -------------------------------------------------------------------------------------------------------
const STATES: Record<string, string> = {
  "తెలంగాణ": "Telangana", "ఆంధ్రప్రదేశ్": "Andhra Pradesh", "తమిళనాడు": "Tamil Nadu", "కర్ణాటక": "Karnataka", "కేరళ": "Kerala",
  "మహారాష్ట్ర": "Maharashtra", "గుజరాత్": "Gujarat", "మధ్యప్రదేశ్": "Madhya Pradesh", "ఉత్తరప్రదేశ్": "Uttar Pradesh",
  "ఉత్తరాఖండ్": "Uttarakhand", "హిమాచల్ ప్రదేశ్": "Himachal Pradesh", "జమ్మూ కశ్మీర్": "Jammu and Kashmir", "రాజస్థాన్": "Rajasthan",
  "బిహార్": "Bihar", "ఝార్ఖండ్": "Jharkhand", "ఒడిశా": "Odisha", "పశ్చిమ బెంగాల్": "West Bengal", "అస్సాం": "Assam",
  "మేఘాలయ": "Meghalaya", "త్రిపుర": "Tripura", "హర్యానా": "Haryana", "నేపాల్": "Nepal", "బంగ్లాదేశ్": "Bangladesh",
  "శ్రీలంక": "Sri Lanka", "టిబెట్": "Tibet", "లద్దాఖ్": "Ladakh", "పాకిస్తాన్ (బలూచిస్తాన్)": "Pakistan (Balochistan)",
};
const STATE_TE = Object.fromEntries(Object.entries(STATES).map(([te, en]) => [en, te]));
function stateOf(raw: string | undefined): { te: string | null; en: string | null; doubt: string | null; area: string | null } {
  if (!raw) return { te: null, en: null, doubt: null, area: null };
  let s = raw.trim(), doubt: string | null = null;
  if (s.includes("(జాబితాలను బట్టి)")) { doubt = "Place depends on which traditional list is used."; s = s.replace("(జాబితాలను బట్టి)", "").trim(); }
  if (STATES[s]) return { te: s, en: STATES[s], doubt, area: null };
  const parts = s.split(",").map((x) => x.trim());
  const last = parts[parts.length - 1]!.replace(/\s*\(.*\)$/, "");
  if (parts.length > 1 && STATES[last]) return { te: last, en: STATES[last], doubt, area: parts.slice(0, -1).join(", ") };
  return { te: null, en: null, doubt, area: s }; // several states, a region or not on earth: kept as text, no state
}

// ---- places -------------------------------------------------------------------------------------------------------
const PLACE_CATS = ["jyotirlinga", "chardham", "chotachar", "saptapuri", "pancharama", "panchabhuta", "ashtavinayak", "navagraha", "shakti18", "shakti51", "divyadesam", "seed-places"];
// Same physical temple listed under several lists: keep one row, the other id becomes an alias (membership kept).
const SAME: Record<string, string> = {
  "chotachar-3": "jl-kedarnath", "chardham-4": "jl-rameshwaram", "chotachar-4": "chardham-1", "divya-24": "chardham-1",
  "saptapuri-7": "chardham-2", "divya-20": "chardham-2", "divya-22": "saptapuri-1", "divya-21": "saptapuri-2",
  "chardham-3": "temple-puri-jagannatha",
  "shakti51-18": "shakti18-2", "shakti51-15": "shakti18-5", "shakti51-14": "shakti18-6", "shakti51-21": "shakti18-7",
  "shakti51-17": "shakti18-10", "shakti51-16": "shakti18-12", "shakti51-1": "shakti18-13", "shakti51-4": "shakti18-15",
  "shakti51-23": "shakti18-16", "shakti51-2": "shakti18-17",
};
const PARENT: Record<string, string> = { "seed-vimala-puri": "temple-puri-jagannatha" };
const canon = (id: string) => SAME[id] ?? id;

type Place = {
  id: string; name_te: string; name_en: string; aliases: string[]; deity_te: string | null; deity_en: string | null;
  state_te: string | null; state_en: string | null; district_en: string | null; place_en: string | null; entity_type: string;
  parent_id: string | null; summary_te: string | null; summary_en: string | null; source_note: string | null; doubt: string | null;
  provenance: Record<string, unknown>;
};
const places = new Map<string, Place>();
const merges: { alias: string; into: string }[] = [];
const cut = (s: unknown, n: number) => (typeof s === "string" && s.trim() ? s.trim().slice(0, n) : null);

for (const r of staged.filter((x) => PLACE_CATS.includes(x.category))) {
  const id = canon(r.id);
  const st = stateOf(r.location?.state ?? r.location?.state_en);
  if (!st.en && r.location?.state_en) { st.en = r.location.state_en; st.te = STATE_TE[r.location.state_en] ?? st.te; }
  const existing = places.get(id);
  if (id !== r.id) {
    merges.push({ alias: r.id, into: id });
    if (existing) { if (!existing.aliases.includes(r.en.name) && r.en.name !== existing.name_en) existing.aliases.push(r.en.name); (existing.provenance.merged_from as string[]).push(r.id); continue; }
  }
  if (existing) {
    // The canonical record arrived after its alias: keep the canonical text, keep the alias history.
    if (existing.name_en !== r.en.name && !existing.aliases.includes(existing.name_en)) existing.aliases.push(existing.name_en);
    existing.aliases = existing.aliases.filter((x) => x !== r.en.name);
    existing.name_te = r.te.name; existing.name_en = r.en.name; (existing.provenance as any).category = r.category; existing.summary_te = cut(r.te.summary, 1500) ?? existing.summary_te; existing.summary_en = cut(r.en.summary, 1500) ?? existing.summary_en;
    continue;
  }
  const otherWorld = /దివ్య లోకం/.test(r.location?.state ?? "");
  places.set(id, {
    id, name_te: r.te.name, name_en: r.en.name, aliases: [], deity_te: cut(r.te.deity, 120), deity_en: cut(r.en.deity, 120),
    state_te: st.te, state_en: st.en, district_en: null,
    place_en: cut(r.location?.place_en, 160),
    entity_type: otherWorld ? "other" : r.entity_type === "city" ? "city" : r.category === "seed-places" ? (r.entity_type === "temple" ? "temple" : "other") : "temple",
    parent_id: PARENT[id] ?? null, summary_te: cut(r.te.summary, 1500), summary_en: cut(r.en.summary, 1500),
    source_note: null, doubt: st.doubt ?? (typeof r.uncertainty === "string" ? cut(r.uncertainty, 400) : null),
    provenance: { from: "PR #748 staged records", category: r.category, source: r.source ?? null, place_te: r.location?.place ?? null, area_te: st.area, merged_from: id !== r.id ? [r.id] : ([] as string[]), method: r.provenance?.method ?? null },
  });
}
// The merged-away aliases that came first: copy the canonical's own record in when it arrives (handled above).
// PR #780: English district / locality for 35 canonical records.
for (const t of pr780.DISCOVERY_TEMPLES as any[]) {
  const p = places.get(canon(t.canonical));
  if (!p) { problems.push(`PR780 ${t.id}: canonical ${t.canonical} not found`); continue; }
  p.district_en ??= t.district || null; p.place_en ??= t.locality || null;
  if (!p.state_en && t.state) { p.state_en = t.state; p.state_te = STATE_TE[t.state] ?? p.state_te; }
  (p.provenance as any).pr780_id = t.id;
}
// Expansion batch 1.
for (const row of exp.places as any[]) {
  const [id, name_en, name_te, deity_en, deity_te, state_en, district_en, place_en, entity_type, parent_id, note] = row;
  if (places.has(id)) { problems.push(`expansion: duplicate id ${id}`); continue; }
  places.set(id, {
    id, name_te, name_en, aliases: [], deity_te, deity_en, state_te: STATE_TE[state_en] ?? null, state_en, district_en, place_en,
    entity_type, parent_id, summary_te: null, summary_en: null, source_note: null, doubt: note,
    provenance: { from: "expansion-20261212", method: "Written by the AI agent from general knowledge; no web source fetched", merged_from: [] },
  });
}
// No two rows for one physical place: same English name in the same state.
const seen = new Map<string, string>();
for (const p of places.values()) {
  const k = `${p.name_en.toLowerCase()}|${(p.state_en ?? "").toLowerCase()}`;
  if (seen.has(k)) problems.push(`duplicate place ${p.id} = ${seen.get(k)} (${p.name_en})`);
  seen.set(k, p.id);
  if (p.parent_id && !places.has(p.parent_id)) problems.push(`${p.id}: parent ${p.parent_id} missing`);
}

// ---- groups -------------------------------------------------------------------------------------------------------
type Group = { id: string; kind: string; name_te: string; name_en: string; about_te: string | null; about_en: string | null; variant_note: string | null; expected_count: number | null; river_topic: string | null; members: string[]; from: string };
const CAT_GROUPS: Record<string, [string, string, number, string | null]> = {
  jyotirlinga: ["ద్వాదశ జ్యోతిర్లింగాలు", "Twelve Jyotirlingas", 12, "Vaidyanath and Nageshwar have other sites in some lists."],
  chardham: ["చార్ ధామ్ (నాలుగు ధామాలు)", "Char Dham (four dhams)", 4, null],
  chotachar: ["చోటా చార్ ధామ్ (ఉత్తరాఖండ్)", "Chota Char Dham (Uttarakhand)", 4, "Seasonal: opening dates only from official notices."],
  saptapuri: ["సప్త పురులు (మోక్షదాయక నగరాలు)", "Sapta Puri (seven sacred cities)", 7, null],
  pancharama: ["పంచారామాలు", "Pancharama Kshetras", 5, null],
  panchabhuta: ["పంచభూత స్థలాలు", "Pancha Bhuta Sthalams", 5, null],
  ashtavinayak: ["అష్టవినాయక క్షేత్రాలు", "Ashtavinayak", 8, null],
  navagraha: ["నవగ్రహ ఆలయాలు (తమిళనాడు)", "Navagraha temples (Tamil Nadu)", 9, null],
  shakti18: ["అష్టాదశ శక్తి పీఠాలు", "Ashtadasa Shakti Peethas", 18, "The Ashtadasa list attributed to Adi Shankara; some places differ by list."],
  shakti51: ["51 శక్తి పీఠాలు (ఒక సంప్రదాయ జాబితా)", "51 Shakti Peethas (one traditional list)", 51, "51, 52 and 108 lists differ; this is one list, not the only one."],
  divyadesam: ["108 దివ్య దేశాలు", "108 Divya Desams", 108, "Only part of the 108 is written so far; the rest are still to be added."],
};
const groups = new Map<string, Group>();
for (const [cat, [te, en, n, note]] of Object.entries(CAT_GROUPS)) {
  const members = staged.filter((r) => r.category === cat).map((r) => canon(r.id));
  groups.set(cat, { id: cat, kind: "traditional", name_te: te, name_en: en, about_te: null, about_en: null, variant_note: note, expected_count: n, river_topic: null, members: [...new Set(members)], from: "PR #748 category" });
}
const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const skippedGroups: { id: string; same_as: string }[] = [];
const pr780Canon = new Map((pr780.DISCOVERY_TEMPLES as any[]).map((t) => [t.id, canon(t.canonical)]));
for (const g of pr780.DISCOVERY_GROUPS as any[]) {
  const members = [...new Set((g.members as string[]).map((m) => pr780Canon.get(m) ?? m))];
  const dup = [...groups.values()].find((x) => sameSet(x.members, members));
  if (dup) { skippedGroups.push({ id: g.id, same_as: dup.id }); continue; }
  if (groups.has(g.id)) { problems.push(`PR780 group id clash ${g.id}`); continue; }
  groups.set(g.id, { id: g.id, kind: g.kind === "traditional" ? "traditional" : "curated", name_te: g.te, name_en: g.en, about_te: null, about_en: null, variant_note: null, expected_count: null, river_topic: null, members, from: "PR #780" });
}
for (const g of exp.groups as any[]) {
  const members = (g.members as string[]).map(canon);
  const dup = [...groups.values()].find((x) => sameSet(x.members, members));
  if (dup) { skippedGroups.push({ id: g.id, same_as: dup.id }); continue; }
  groups.set(g.id, { id: g.id, kind: g.kind, name_te: g.te, name_en: g.en, about_te: g.about_te ?? null, about_en: g.about_en ?? null, variant_note: g.variant_note ?? null, expected_count: members.length, river_topic: g.river ?? null, members, from: "expansion-20261212" });
}
for (const g of groups.values()) for (const m of g.members) if (!places.has(m)) problems.push(`group ${g.id}: member ${m} missing`);

// ---- topics -------------------------------------------------------------------------------------------------------
type Topic = { id: string; kind: string; name_te: string; name_en: string; summary_te: string | null; summary_en: string | null; provenance: Record<string, unknown> };
const topics = new Map<string, Topic>();
const TOPIC_KIND: Record<string, string> = { rivers: "river", festival: "festival", philosophy: "philosophy", "sanatana-knowledge": "knowledge", "astrology-basics": "knowledge", "palmistry-basics": "knowledge", "vastu-basics": "knowledge" };
for (const r of staged.filter((x) => TOPIC_KIND[x.category])) {
  if (topics.has(r.id)) { problems.push(`topic duplicate ${r.id}`); continue; }
  topics.set(r.id, { id: r.id, kind: TOPIC_KIND[r.category]!, name_te: r.te.name, name_en: r.en.name, summary_te: cut(r.te.summary, 2000), summary_en: cut(r.en.summary, 2000), provenance: { from: "PR #748 staged records", category: r.category, source: r.source ?? null } });
}
for (const [id, kind, name_en, name_te, summary_en, summary_te] of exp.topics as string[][]) {
  if (topics.has(id!)) { problems.push(`expansion topic duplicate ${id}`); continue; }
  topics.set(id!, { id: id!, kind: kind!, name_te: name_te!, name_en: name_en!, summary_te: summary_te!, summary_en: summary_en!, provenance: { from: "expansion-20261212" } });
}
const placeTopics = (exp.place_topics as string[][]).map(([p, t]) => [canon(p!), t!] as const);
for (const [p, t] of placeTopics) { if (!places.has(p)) problems.push(`place_topic: place ${p} missing`); if (!topics.has(t)) problems.push(`place_topic: topic ${t} missing`); }
for (const g of groups.values()) if (g.river_topic && !topics.has(g.river_topic)) problems.push(`group ${g.id}: river ${g.river_topic} missing`);

// ---- readings -----------------------------------------------------------------------------------------------------
const CAT_LIB: Record<string, [string, string, string, number]> = {
  mantra: ["mantra", "మంత్రాలు", "Mantras", 160], shloka: ["shloka", "శ్లోకాలు", "Shlokas", 162], stotra: ["stotra", "స్తోత్రాలు, సహస్రనామాలు", "Stotras and Sahasranamas", 170],
  ashtaka: ["ashtaka", "అష్టకాలు", "Ashtakas", 171], ashtottara: ["ashtottara", "అష్టోత్తర శతనామావళులు", "Ashtottara Shatanamavalis", 172],
  sahasranama: ["sahasranama", "సహస్రనామాలు", "Sahasranamas", 173], mangala: ["mangala", "మంగళాశాసనాలు", "Mangalashasanams", 174], suprabhata: ["suprabhata", "సుప్రభాతాలు", "Suprabhatams", 175],
};
const toTe = (s: string) => { const c = devaToTelugu(s); if (c.unmapped.length) problems.push(`Telugu letters: unmapped ${c.unmapped.join(" ")}`); return c.text; };
const sha = (s: string) => createHash("sha256").update(s.normalize("NFC")).digest("hex");
type Verse = { ref: string; seq: number; original: string; original_te: string };
const readings = (rd.readings as any[]).map((r) => {
  if (!CAT_LIB[r.category]) problems.push(`reading ${r.id}: unknown category ${r.category}`);
  const verses: Verse[] = [];
  let buf: string[] = [];
  for (const line of (r.text as string).split("\n")) {
    buf.push(line);
    if (line.includes("॥")) { const original = buf.join("\n"); verses.push({ ref: String(verses.length + 1), seq: verses.length + 1, original, original_te: toTe(original) }); buf = []; }
  }
  if (buf.length) { const original = buf.join("\n"); verses.push({ ref: String(verses.length + 1), seq: verses.length + 1, original, original_te: toTe(original) }); }
  for (const v of verses) if (/[ऀ-ॿ]/.test(v.original_te.replace(/[।॥]/g, ""))) problems.push(`reading ${r.id}: Devanagari left after Telugu conversion`);
  return { ...r, verses };
});
const ids = new Set<string>();
for (const r of readings) { if (ids.has(r.id)) problems.push(`reading duplicate ${r.id}`); ids.add(r.id); }
const catalogue = (rd.catalogue as any[]).filter((c) => !readings.some((r) => r.title_en === c.title_en));
for (const c of catalogue) if (!CAT_LIB[c.category]) problems.push(`catalogue ${c.title_en}: unknown category`);

// ---- outputs ------------------------------------------------------------------------------------------------------
const q = (s: unknown) => (s === null || s === undefined ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const arr = (a: string[]) => (a.length ? `array[${a.map(q).join(", ")}]::text[]` : `'{}'::text[]`);
const js = (o: unknown) => `${q(JSON.stringify(o))}::jsonb`;
const L: string[] = [];
L.push(`-- GENERATED by scripts/temple-kb-build.ts on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand: change the sources and rebuild.`);
L.push(`-- Seed for 20261212233000_temple_knowledge.sql. Idempotent: every insert is "on conflict do nothing", so a rerun or an`);
L.push(`-- existing row is never overwritten or deleted. Every row arrives unverified and hidden.`);
L.push(`-- Readings go into the existing Sanatana library tables (20261204130000_sanatana_library) with status 'collected'.`);
L.push(`-- LIVE 12 Dec 2026 (owner "Yes, please go ahead"; ledger 20261212233100; row fingerprints equal to a local run). Rollback: delete from public.temple_kb_places / _groups / _topics (cascades) and the library rows whose`);
L.push(`--   source publisher starts with 'Typed by Claude from recall (12 Dec 2026)'.`);
L.push("");
const sorted = [...places.values()].sort((a, b) => (a.parent_id ? 1 : 0) - (b.parent_id ? 1 : 0) || a.id.localeCompare(b.id));
// Main seed = what the screens need (kept small enough to apply through the database connector). Long texts (English
// summaries, provenance) and the 117 general knowledge notes go to a second, insert/fill-only file (EXTRA below).
const mainTopics = [...topics.values()].filter((t) => t.kind !== "knowledge");
L.push(`insert into public.temple_kb_topics (id, kind, name_te, name_en, summary_te) values`);
L.push(mainTopics.map((t) => `  (${q(t.id)}, ${q(t.kind)}, ${q(t.name_te)}, ${q(t.name_en)}, ${q(t.summary_te)})`).join(",\n") + "\non conflict do nothing;\n");
L.push(`insert into public.temple_kb_places (id, name_te, name_en, aliases, deity_te, deity_en, state_te, state_en, district_en, place_en, entity_type, parent_id, doubt) values`);
L.push(sorted.map((p) => `  (${q(p.id)}, ${q(p.name_te)}, ${q(p.name_en)}, ${arr(p.aliases)}, ${q(p.deity_te)}, ${q(p.deity_en)}, ${q(p.state_te)}, ${q(p.state_en)}, ${q(p.district_en)}, ${q(p.place_en)}, ${q(p.entity_type)}, ${q(p.parent_id)}, ${q(p.doubt)})`).join(",\n") + "\non conflict do nothing;\n");
L.push(`insert into public.temple_kb_groups (id, kind, name_te, name_en, about_te, about_en, variant_note, expected_count, river_topic) values`);
L.push([...groups.values()].map((g) => `  (${q(g.id)}, ${q(g.kind)}, ${q(g.name_te)}, ${q(g.name_en)}, ${q(g.about_te)}, ${q(g.about_en)}, ${q(g.variant_note)}, ${g.expected_count ?? "null"}, ${q(g.river_topic)})`).join(",\n") + "\non conflict do nothing;\n");
const memberRows = [...groups.values()].flatMap((g) => g.members.map((m, i) => `  (${q(g.id)}, ${q(m)}, ${i + 1})`));
L.push(`insert into public.temple_kb_members (group_id, place_id, seq) values\n${memberRows.join(",\n")}\non conflict do nothing;\n`);
L.push(`insert into public.temple_kb_place_topics (place_id, topic_id) values\n${placeTopics.map(([p, t]) => `  (${q(p)}, ${q(t)})`).join(",\n")}\non conflict do nothing;\n`);
// library
const usedCats = [...new Set([...readings.map((r) => r.category), ...catalogue.map((c) => c.category)])];
L.push(`insert into public.sanatana_lib_categories (id, te, en, sort, personal) values\n${usedCats.map((c) => { const [id, te, en, s] = CAT_LIB[c]!; return `  (${q(id)}, ${q(te)}, ${q(en)}, ${s}, false)`; }).join(",\n")}\non conflict do nothing;\n`);
const works = [...readings.map((r) => ({ category: r.category, title: r.title_en, title_te: r.title_te, author: r.author ?? null })), ...catalogue.map((c) => ({ category: c.category, title: c.title_en, title_te: c.title_te, author: null }))];
L.push(`insert into public.sanatana_lib_works (category_id, title, title_te, language, author) values\n${works.map((w) => `  (${q(w.category)}, ${q(w.title)}, ${q(w.title_te)}, 'sa', ${q(w.author)})`).join(",\n")}\non conflict do nothing;\n`);
const PUB = "Typed by Claude from recall (12 Dec 2026); not yet checked against a printed edition";
// Sources and passages in two set-based inserts (joined by work title), so the file stays small.
L.push(`insert into public.sanatana_lib_sources (work_id, kind, publisher, licence, licence_note)\n  select w.id, 'original', ${q(PUB)}, 'public_domain', 'Ancient text (' || v.ref || '); words are public domain. Typed from recall, no edition copied.'\n  from (values\n${readings.map((r) => `    (${q(r.category)}, ${q(r.title_en)}, ${q(r.ref)})`).join(",\n")}\n  ) v(cat, title, ref) join public.sanatana_lib_works w on w.category_id = v.cat and w.title = v.title\n  where not exists (select 1 from public.sanatana_lib_sources s where s.work_id = w.id and s.publisher = ${q(PUB)});\n`);
const pv = readings.flatMap((r) => (r.verses as Verse[]).map((v) => { const first = v.seq === 1; return `    (${q(r.category)}, ${q(r.title_en)}, ${q(v.ref)}, ${v.seq}, ${q(v.original)}, ${q(v.original_te)}, ${first ? q(r.meaning_te) : "null"}, ${first ? q(r.note_te ?? r.scope ?? null) : "null"}, ${first ? "'ai_draft'" : "'source'"}, ${q(sha(v.original))})`; }));
L.push(`insert into public.sanatana_lib_passages (work_id, source_id, ref, seq, original, original_te, meaning_te, variation_note, meaning_by, status, content_sha)\n  select w.id, s.id, v.ref, v.seq, v.original, v.original_te, v.meaning_te, v.note, v.mby, 'collected', v.sha\n  from (values\n${pv.join(",\n")}\n  ) v(cat, title, ref, seq, original, original_te, meaning_te, note, mby, sha)\n  join public.sanatana_lib_works w on w.category_id = v.cat and w.title = v.title\n  join public.sanatana_lib_sources s on s.work_id = w.id and s.publisher = ${q(PUB)}\non conflict do nothing;`);
L.push("");
writeFileSync(root + "supabase/migrations/20261212233100_temple_knowledge_seed.sql", L.join("\n"));
// EXTRA: fills only empty columns (never overwrites) and adds the general knowledge notes. Staged in supabase/pending/.
const X: string[] = [`-- GENERATED by scripts/temple-kb-build.ts. Second part of the Temple Knowledge seed: long texts and general knowledge notes.`,
  `-- Insert / fill-empty only: an existing value is never replaced. NOT APPLIED (supabase/pending/, owner OK needed).`, ""];
for (const p of sorted) if (p.summary_te || p.summary_en) X.push(`update public.temple_kb_places set summary_te = coalesce(summary_te, ${q(p.summary_te)}), summary_en = coalesce(summary_en, ${q(p.summary_en)}), provenance = case when provenance = '{}'::jsonb then ${js(p.provenance)} else provenance end where id = ${q(p.id)};`);
  else X.push(`update public.temple_kb_places set provenance = case when provenance = '{}'::jsonb then ${js(p.provenance)} else provenance end where id = ${q(p.id)};`);
for (const t of mainTopics) X.push(`update public.temple_kb_topics set summary_en = coalesce(summary_en, ${q(t.summary_en)}), provenance = case when provenance = '{}'::jsonb then ${js(t.provenance)} else provenance end where id = ${q(t.id)};`);
const know = [...topics.values()].filter((t) => t.kind === "knowledge");
X.push(`insert into public.temple_kb_topics (id, kind, name_te, name_en, summary_te, summary_en, provenance) values`);
X.push(know.map((t) => `  (${q(t.id)}, ${q(t.kind)}, ${q(t.name_te)}, ${q(t.name_en)}, ${q(t.summary_te)}, ${q(t.summary_en)}, ${js(t.provenance)})`).join(",\n") + "\non conflict do nothing;\n");
writeFileSync(root + "supabase/pending/20261212233200_temple_knowledge_seed_texts.sql", X.join("\n"));

const verseCount = readings.reduce((n, r) => n + r.verses.length, 0);
const byCat = (xs: { category: string }[]) => xs.reduce<Record<string, number>>((a, x) => ((a[x.category] = (a[x.category] ?? 0) + 1), a), {});
const report = {
  built: new Date().toISOString(),
  places: { total: places.size, from_pr748: [...places.values()].filter((p) => p.provenance.from === "PR #748 staged records").length, from_expansion: [...places.values()].filter((p) => p.provenance.from === "expansion-20261212").length, with_district: [...places.values()].filter((p) => p.district_en).length, with_state: [...places.values()].filter((p) => p.state_en).length, by_state: [...places.values()].reduce<Record<string, number>>((a, p) => ((a[p.state_en ?? "(none)"] = (a[p.state_en ?? "(none)"] ?? 0) + 1), a), {}), merged_duplicates: merges.length, merges },
  groups: { total: groups.size, memberships: memberRows.length, skipped_same_members: skippedGroups, by_kind: [...groups.values()].reduce<Record<string, number>>((a, g) => ((a[g.kind] = (a[g.kind] ?? 0) + 1), a), {}) },
  topics: { total: topics.size, by_kind: [...topics.values()].reduce<Record<string, number>>((a, t) => ((a[t.kind] = (a[t.kind] ?? 0) + 1), a), {}), place_links: placeTopics.length },
  readings: { texts: readings.length, verses: verseCount, by_category: byCat(readings), catalogue_text_pending: catalogue.length, catalogue_by_category: byCat(catalogue) },
  verified: 0, public: 0, photos_licensed: 0, coordinates: 0,
  problems,
};
writeFileSync(root + "docs/sanatana/db/build-report.json", JSON.stringify(report, null, 1) + "\n");
writeFileSync(root + "docs/sanatana/db/temple-knowledge.json", JSON.stringify({ note: "Generated; every row unverified and hidden.", places: sorted, groups: [...groups.values()], topics: [...topics.values()], place_topics: placeTopics }, null, 1) + "\n");
// Parayana reader import format (PR #781 parseCollection: {records:[...]}) in Telugu letters.
writeFileSync(root + "docs/sanatana/db/readings-batch1.te.json", JSON.stringify({ records: readings.map((r) => ({ id: r.id, category: r.category, deity: r.deity_te, title: r.title_te, aliases: `${r.title_en} ${r.id.replace(/-/g, " ")}`, text: r.verses.map((v: Verse) => v.original_te).join("\n"), original: r.text, meaning: r.meaning_te, occasion: "", source: `${r.ref}; ${PUB}`, review: "draft", scope: r.scope, reference: r.ref })) }, null, 1) + "\n");
console.log(JSON.stringify({ places: report.places.total, merged: merges.length, groups: report.groups.total, memberships: report.groups.memberships, topics: report.topics.total, readings: readings.length, verses: verseCount, catalogue: catalogue.length, problems: problems.length }));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
