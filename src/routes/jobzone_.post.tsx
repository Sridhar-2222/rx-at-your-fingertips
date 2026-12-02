import { createFileRoute } from "@tanstack/react-router";
// Voice job posting (lib/job-post.ts): say or type the four answers the chat's POST JOB asks, checked by the chat's
// rules; then POST JOB opens in WhatsApp and each answer is one tap from copying, in the chat's order.
import { useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { Icon, RoleShell } from "@/components/role/role-shell";
import { THEMES, chatLink } from "@/lib/role-shell";
import { STEPS, draftProblem, tidy, type Draft } from "@/lib/job-post";

export const Route = createFileRoute("/jobzone_/post")({
  head: () => ({ meta: [{ title: "ఉద్యోగం పెట్టు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.employer;
  const [d, setD] = useState<Draft>({ role: "", place: "", pay: "", details: "" });
  const [field, setField] = useState<keyof Draft>("role");
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const v = useListen("te", (s) => { const st = STEPS.find((x) => x.k === field)!; setD((o) => ({ ...o, [field]: tidy(s, st.max) })); });
  const go = () => {
    const p = draftProblem(d); if (p) { setNote(p); return; }
    setNote(null); setReady(true); window.open(chatLink("POST JOB"), "_blank", "noopener");
  };
  const copy = async (k: keyof Draft) => { try { await navigator.clipboard.writeText(d[k]); setNote("కాపీ అయింది · Copied — paste it in WhatsApp"); } catch { setNote("కాపీ కాలేదు, చేతితో రాయండి · Could not copy"); } };
  return (
    <RoleShell role="employer" title={{ te: "మాటతో ఉద్యోగం పెట్టు", en: "Voice job posting" }} guide="ప్రతి పెట్టె పక్కన మైక్ నొక్కి చెప్పండి. తర్వాత WhatsApp లో పోస్ట్ చేయండి.">
      {STEPS.map((s) => (
        <div key={s.k} className="space-y-1">
          <label htmlFor={`f-${s.k}`} className="block text-lg font-bold">{s.te} · {s.en}</label>
          <div className="flex gap-2">
            {s.k === "details"
              ? <textarea id={`f-${s.k}`} value={d[s.k]} maxLength={s.max} onChange={(e) => setD({ ...d, [s.k]: e.target.value })} className="min-h-24 min-w-0 flex-1 rounded-2xl border-2 border-black/10 bg-white p-3 text-lg" />
              : <input id={`f-${s.k}`} value={d[s.k]} maxLength={s.max} onChange={(e) => setD({ ...d, [s.k]: e.target.value })} className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-black/10 bg-white px-4 text-lg" />}
            <button type="button" aria-label={`${s.te} మాటతో · Say ${s.en}`} onClick={() => { setField(s.k); if (v.listening) v.stop(); v.listen(); }}
              className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl" style={{ background: v.listening && field === s.k ? "#e2554b" : th.accent, color: th.accentText }}><Icon name="mic" /></button>
          </div>
        </div>
      ))}
      <OnlineAsk v={v} />
      {note && <p role="status" className="rounded-2xl bg-white p-3 text-lg font-semibold">{note}</p>}
      <button type="button" onClick={go} className="min-h-16 w-full rounded-2xl text-xl font-bold text-white" style={{ background: th.band }}>WhatsApp లో పోస్ట్ · Post in WhatsApp</button>
      {ready && (
        <section className="space-y-2 rounded-3xl bg-white p-4">
          <p className="font-bold">WhatsApp అడిగినప్పుడు ఇవి పంపండి · Send these when the chat asks:</p>
          {STEPS.filter((s) => d[s.k].trim()).map((s, i) => (
            <button key={s.k} type="button" onClick={() => void copy(s.k)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 text-left">
              <b className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-white" style={{ background: th.second }}>{i + 1}</b>
              <span className="min-w-0 flex-1 truncate text-lg">{d[s.k]}</span><span className="text-sm font-bold">కాపీ</span>
            </button>
          ))}
        </section>
      )}
      <p className="text-sm opacity-70">ఫోన్ నంబర్, లింకులు, పనివారి నుంచి డబ్బు వద్దు · No phone numbers, links, or fees from workers.</p>
    </RoleShell>
  );
}
