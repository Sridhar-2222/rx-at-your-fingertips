import { createFileRoute } from "@tanstack/react-router";
// Personal Space (contract #507): optional creative tools, local photos and notes, interests; isolated on this phone, delete controls.
import { useEffect, useState } from "react";
import { TravelPersonal } from "@/components/driver/travel-personal";

export const Route = createFileRoute("/personal")({
  head: () => ({ meta: [{ title: "నా స్థలం" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: PersonalPage,
});
const KEY = "bharosa-personal-space";
const INTERESTS = ["సంగీతం", "నాట్యం", "చిత్రలేఖనం", "కథలు", "క్రికెట్", "వంట", "భక్తి", "ఫోటోలు"];
type S = { notes: string; interests: string[] };
function PersonalPage() {
  const [s, setS] = useState<S>({ notes: "", interests: [] }); const [note, setNote] = useState("");
  useEffect(() => { document.documentElement.lang = "te"; try { setS({ notes: "", interests: [], ...JSON.parse(localStorage.getItem(KEY) || "{}") }); } catch { /* none */ } }, []);
  const save = (n: S) => { setS(n); try { localStorage.setItem(KEY, JSON.stringify(n)); setNote("ఈ ఫోన్లో దాచాము"); } catch { setNote("దాచలేకపోయాము"); } };
  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">నా స్థలం</h1>
      <TravelPersonal role="personal" />
      <section className="space-y-2 rounded-2xl border p-3">
        <p className="font-semibold">నా ఆసక్తులు</p>
        <div className="flex flex-wrap gap-2">{INTERESTS.map((i) => { const on = s.interests.includes(i); return (
          <button key={i} type="button" aria-pressed={on} className={`rounded-full border px-3 py-1 ${on ? "bg-stone-800 text-white" : ""}`}
            onClick={() => save({ ...s, interests: on ? s.interests.filter((x) => x !== i) : [...s.interests, i] })}>{i}</button>); })}</div>
        <textarea className="min-h-32 w-full rounded border p-2" placeholder="నా నోట్స్" maxLength={2000} value={s.notes} onChange={(e) => save({ ...s, notes: e.target.value })} />
      </section>
      <p className="text-xs">ఇవన్నీ ఈ ఫోన్‌లోనే ఉంటాయి. ఎవరికీ పంపబడవు.</p>
      <button type="button" className="text-sm underline" onClick={() => { save({ notes: "", interests: [] }); try { localStorage.removeItem("bharosa-travel-personal-personal"); } catch { /* none */ } setNote("అన్నీ తొలగించాము"); }}>అన్నీ తొలగించు</button>
      {note && <p role="status">{note}</p>}
    </main>
  );
}
