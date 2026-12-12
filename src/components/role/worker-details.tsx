// నాకు పని కావాలి, details page (owner, 12 Dec 2026): after the work type in WhatsApp, the bot's one-time link opens this
// page signed in. Phone number (from WhatsApp, can change), name, area, live location (one tap), when — then Save.
// Only the signed-in person's own WhatsApp row is read or written (pn_mine / pn_save_mine). Nothing is shown to others.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { chatLink } from "@/lib/role-shell";
import { AVAIL, WORK_TE, formProblem, payload, phoneFrom, type Form } from "@/lib/pani-page";
import { WORKER_CHAT_WORD } from "@/components/role/worker-chat";

type Mine = { linked: boolean; wa?: string; name?: string; work?: string; contact?: string; village?: string; has_loc?: boolean; avail?: string };
const rpc = supabase.rpc as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
const field = "min-h-14 w-full rounded-2xl border border-black/15 bg-white px-4 text-lg";

export function WorkerDetails() {
  const [mine, setMine] = useState<Mine | null>(null);
  const [f, setF] = useState<Form>({ contact: "", name: "", village: "", lat: null, lng: null, avail: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [locState, setLocState] = useState<"" | "asking" | "ok" | "no">("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    document.documentElement.lang = "te";
    rpc("pn_mine").then(({ data, error }) => {
      if (error) { setErr(true); return; }
      const m = (data ?? { linked: false }) as Mine;
      setMine(m);
      setF((x) => ({ ...x, contact: phoneFrom(m.contact ?? m.wa ?? ""), name: m.name ?? "", village: m.village ?? "",
        avail: (["today", "tomorrow", "daily"].includes(m.avail ?? "") ? m.avail : "") as Form["avail"] }));
      if (m.has_loc) setLocState("ok");
    });
  }, []);

  const shareLoc = () => {
    if (!navigator.geolocation) { setLocState("no"); return; }
    setLocState("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => { setF((x) => ({ ...x, lat: p.coords.latitude, lng: p.coords.longitude })); setLocState("ok"); },
      () => setLocState("no"), { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  };
  const save = async () => {
    const problem = formProblem(f);
    if (problem) { setMsg(problem); return; }
    setBusy(true); setMsg(null);
    const { data, error } = await rpc("pn_save_mine", { p: payload(f) });
    setBusy(false);
    const r = (data ?? {}) as { ok?: boolean };
    if (error || !r.ok) { setMsg("సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."); return; }
    setDone(true);
  };

  const shell = (children: React.ReactNode) => (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col gap-4 bg-[#f6f6f2] p-5">{children}</main>
  );
  const back = <a href={chatLink(WORKER_CHAT_WORD)} className="flex min-h-14 items-center justify-center rounded-2xl text-lg font-bold text-white" style={{ background: "#25a35a" }}>WhatsApp కి తిరిగి వెళ్ళండి</a>;

  if (err) return shell(<><p className="text-lg">ఇప్పుడు తెరవలేకపోయాం.</p><button type="button" onClick={() => location.reload()} className={field}>మళ్ళీ ప్రయత్నించండి</button>{back}</>);
  if (!mine) return shell(<p className="text-lg">తెరుస్తున్నాం…</p>);
  if (!mine.linked) return shell(<><h1 className="text-2xl font-bold">👷 నాకు పని కావాలి</h1><p className="text-lg">WhatsApp లో "నాకు పని కావాలి" అని పంపండి. అక్కడి నుండి వచ్చిన లింక్‌తో ఈ పేజీ తెరవండి.</p>{back}</>);
  if (done) return shell(<><h1 className="text-2xl font-bold">✅ సేవ్ అయ్యింది</h1><p className="text-lg">పని వచ్చినప్పుడు WhatsApp లో చెబుతాం. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.</p>{back}</>);

  return shell(<>
    <h1 className="text-2xl font-bold">👷 మీ వివరాలు</h1>
    {mine.work ? <p className="rounded-2xl bg-white p-3 text-lg">పని: <b>{WORK_TE[mine.work] ?? mine.work}</b></p> : null}
    <label className="flex flex-col gap-1 text-lg font-semibold">📞 ఫోన్ నంబర్
      <input className={field} inputMode="tel" autoComplete="tel" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></label>
    <label className="flex flex-col gap-1 text-lg font-semibold">🙂 మీ పేరు
      <input className={field} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
    <label className="flex flex-col gap-1 text-lg font-semibold">🏠 మీ ఊరు / ఏరియా
      <input className={field} value={f.village} onChange={(e) => setF({ ...f, village: e.target.value })} /></label>
    <button type="button" onClick={shareLoc} className="min-h-14 rounded-2xl bg-white text-lg font-bold">
      {locState === "ok" ? "📍 లొకేషన్ వచ్చింది ✅" : locState === "asking" ? "📍 లొకేషన్ తీసుకుంటున్నాం…" : "📍 నా లొకేషన్ ఇవ్వండి"}</button>
    {locState === "no" ? <p className="text-base">లొకేషన్ రాలేదు. ఫర్వాలేదు, ఊరు పేరు చాలు.</p> : null}
    <div className="flex flex-col gap-1 text-lg font-semibold">📅 ఎప్పుడు పనికి వస్తారు?
      <div className="grid grid-cols-3 gap-2">{AVAIL.map((a) => (
        <button key={a.id} type="button" onClick={() => setF({ ...f, avail: a.id })} aria-pressed={f.avail === a.id}
          className={`min-h-14 rounded-2xl text-lg font-bold ${f.avail === a.id ? "bg-[#25a35a] text-white" : "bg-white"}`}>{a.te}</button>))}</div></div>
    {msg ? <p role="alert" className="rounded-2xl bg-red-50 p-3 text-lg font-semibold text-red-800">{msg}</p> : null}
    <button type="button" disabled={busy} onClick={() => void save()} className="min-h-16 rounded-2xl text-xl font-bold text-white" style={{ background: "#2f55c9" }}>
      {busy ? "సేవ్ చేస్తున్నాం…" : "✅ సేవ్ చేయండి"}</button>
    <p className="text-sm font-semibold">మీ నంబర్ ఎవరికీ బయటకు కనిపించదు. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి.</p>
  </>);
}
