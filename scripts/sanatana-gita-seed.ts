// Bhagavad Gita pilot for the Sanatana knowledge library (Stage 0A). Prints SQL; it does not touch any database.
//   bun scripts/sanatana-gita-seed.ts > /tmp/gita_pilot.sql
// Input: supabase/library/gita/verses.json = 701 [ref, Sanskrit original] pairs taken on 4 Dec 2026 from the `text` field
// of github.com/gita/gita data/verse.json (repository released under the Unlicense). Only the ancient original is used;
// that dataset's transliteration, word meanings, translations and commentaries are NOT copied (their rights are unclear).
// Every row starts at status 'collected'. Re-running is safe: existing rows are left alone.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { devaToTelugu } from "../src/lib/deva-telugu";

const verses = JSON.parse(readFileSync("supabase/library/gita/verses.json", "utf8")) as [
  string,
  string,
][];
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const out: string[] = [
  "begin;",
  "insert into public.sanatana_lib_works (category_id, title, title_te, language, tradition, region) values",
  "  ('itihasa', 'Bhagavad Gita', 'భగవద్గీత', 'sa', 'common', 'all India') on conflict (category_id, title) do nothing;",
  "insert into public.sanatana_lib_sources (work_id, kind, publisher, url, licence, licence_note)",
  "  select w.id, 'original', 'gita/gita on GitHub', 'https://github.com/gita/gita', 'public_domain',",
  "    'Ancient Sanskrit original; file data/verse.json, field text only, repository under the Unlicense'",
  "  from public.sanatana_lib_works w where w.category_id = 'itihasa' and w.title = 'Bhagavad Gita'",
  "    and not exists (select 1 from public.sanatana_lib_sources s where s.work_id = w.id and s.url = 'https://github.com/gita/gita');",
];
verses.forEach(([ref, text], i) => {
  const te = devaToTelugu(text);
  if (te.unmapped.length) throw new Error(`${ref}: unmapped ${te.unmapped.join(" ")}`);
  const sha = createHash("sha256").update(text).digest("hex");
  out.push(
    "insert into public.sanatana_lib_passages (work_id, source_id, ref, seq, original, original_te, status, content_sha)" +
      ` select w.id, s.id, ${q(ref)}, ${i + 1}, ${q(text)}, ${q(te.text)}, 'collected', '${sha}'` +
      " from public.sanatana_lib_works w join public.sanatana_lib_sources s on s.work_id = w.id" +
      " where w.category_id = 'itihasa' and w.title = 'Bhagavad Gita' and s.url = 'https://github.com/gita/gita'" +
      " on conflict do nothing;",
  );
});
out.push("commit;");
console.log(out.join("\n"));
