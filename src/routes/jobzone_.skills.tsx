import { createFileRoute } from "@tanstack/react-router";
// Job seeker skills, kept on this phone; "Nearby jobs" can show only jobs that match them.
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/role/role-shell";
import { THEMES } from "@/lib/role-shell";
import { BOOK_KEYS, readBook, writeBook } from "@/lib/phone-books";

export const Route = createFileRoute("/jobzone_/skills")({
  head: () => ({ meta: [{ title: "నా నైపుణ్యాలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
const COMMON = ["Driver", "Delivery", "Helper", "Sales", "Nurse", "Cook", "Security", "Electrician", "Plumber", "Tailor", "Computer", "Teacher"];
function Page() {
  const th = THEMES.seeker;
  const [skills, setSkills] = useState<string[]>([]);
  const [add, setAdd] = useState("");
  useEffect(() => { setSkills(readBook<string[]>(BOOK_KEYS.skills, [])); }, []);
  const save = (n: string[]) => { setSkills(n); writeBook(BOOK_KEYS.skills, n); };
  const toggle = (s: string) => save(skills.includes(s) ? skills.filter((x) => x !== s) : [...skills, s].slice(0, 20));
  return (
    <RoleShell role="seeker" title={{ te: "నా నైపుణ్యాలు", en: "My skills" }} guide="మీకు వచ్చిన పనులు ఎంచుకోండి. సరిపోయే ఉద్యోగాలు చూపిస్తాం.">
      <div className="flex flex-wrap gap-2">
        {[...new Set([...COMMON, ...skills])].map((s) => (
          <button key={s} type="button" aria-pressed={skills.includes(s)} onClick={() => toggle(s)} className="min-h-12 rounded-full border-2 px-4 text-lg font-semibold"
            style={{ borderColor: th.second, background: skills.includes(s) ? th.accent : "#fff" }}>{skills.includes(s) ? "✓ " : ""}{s}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={add} onChange={(e) => setAdd(e.target.value)} placeholder="ఇంకో నైపుణ్యం · Another skill" aria-label="Another skill" className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-black/10 bg-white px-4 text-lg" />
        <button type="button" onClick={() => { const v = add.trim().slice(0, 24); if (v && !skills.includes(v)) save([...skills, v].slice(0, 20)); setAdd(""); }} className="min-h-14 rounded-2xl px-5 font-bold" style={{ background: th.accent, color: th.accentText }}>చేర్చు</button>
      </div>
      <a href="/jobzone/jobs" className="flex min-h-14 items-center justify-center rounded-2xl text-lg font-bold text-white" style={{ background: th.band }}>సరిపోయే ఉద్యోగాలు · Matching jobs</a>
      <p className="text-sm opacity-70">ఈ ఫోన్‌లో మాత్రమే · Kept only on this phone</p>
    </RoleShell>
  );
}
