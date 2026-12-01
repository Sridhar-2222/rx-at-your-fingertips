import { useEffect, useState } from "react";

type Personal = { portrait?: string; family?: string; emoji?: string; notes?: string; interests?: string[] };
export function TravelPersonal({ role }: { role: "driver" | "passenger" }) {
  const key = "bharosa-travel-personal-" + role;
  const [data, setData] = useState<Personal>({});
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => { try { setData(JSON.parse(localStorage.getItem(key) || "{}")); } catch { setNote("ఫోటోలు అందుబాటులో లేవు"); } }, [key]);
  const save = (next: Personal) => {
    try { localStorage.setItem(key, JSON.stringify(next)); setData(next); setNote("ఈ ఫోన్లో దాచాము"); }
    catch { setNote("దాచలేకపోయాము"); }
  };
  const pick = async (slot: "portrait" | "family", file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 15 * 1024 * 1024) { setNote("15 MB లోపు ఫోటో ఎంచుకోండి"); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1, 640 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("canvas");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      save({ ...data, [slot]: canvas.toDataURL("image/jpeg", 0.8) });
    } catch { setNote("ఫోటో తెరవలేకపోయాము"); } finally { URL.revokeObjectURL(url); }
  };
  return <section className="rounded-2xl border border-stone-200 bg-white p-3">
    <button type="button" className="flex w-full items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
      {data.portrait && <img src={data.portrait} alt="నా ఫోటో" className="h-14 w-14 rounded-full object-cover" />}
      <span className="flex-1 font-semibold">నా ప్రపంచం {data.emoji || ""}</span><span>{open ? "−" : "+"}</span>
    </button>
    {open && <div className="mt-4 space-y-3">
      {(["portrait", "family"] as const).map(slot => <div key={slot} className="space-y-2">
        <label className="block font-medium">{slot === "portrait" ? "నా ఫోటో" : "నా కుటుంబం"}<input type="file" accept="image/*" className="block w-full text-sm" onChange={e => void pick(slot, e.target.files?.[0])}/></label>
        {data[slot] && <><img src={data[slot]} alt={slot === "portrait" ? "నా ఫోటో" : "నా కుటుంబం"} className="max-h-48 rounded-xl object-contain"/><button type="button" className="underline" onClick={() => save({...data,[slot]:undefined})}>తొలగించు</button></>}
      </div>)}
      <div className="flex flex-wrap gap-2">{["😊","❤️","🙏","🛺","🌸","🎵","😂","👍","⭐","🏠",""].map(e => <button key={e} type="button" aria-label={e || "Remove emoji"} aria-pressed={data.emoji === e} className="rounded-lg border p-2 text-xl" onClick={() => save({...data,emoji:e})}>{e || "×"}</button>)}</div>
      <div className="flex flex-wrap gap-2">{["సంగీతం","జోకులు","కుటుంబం","కళ","భక్తి","కథలు","ఆటలు","స్నేహితులు"].map(item => <button key={item} type="button" aria-pressed={data.interests?.includes(item) ?? false} className={`rounded-lg border p-2 ${data.interests?.includes(item) ? "bg-emerald-100" : ""}`} onClick={() => save({...data, interests: data.interests?.includes(item) ? data.interests.filter(x => x !== item) : [...(data.interests ?? []), item]})}>{item}</button>)}</div>
      <label className="block">నా నోట్స్<textarea className="block w-full rounded-lg border p-2" maxLength={2000} value={data.notes ?? ""} onChange={e => save({...data,notes:e.target.value})}/></label>
      <p className="text-xs">ఫోటోలు ఈ ఫోన్లో మాత్రమే ఉంటాయి. ఇతరులకు పంపబడవు.</p>
      <button type="button" className="text-sm underline" onClick={() => save({})}>అన్నీ తొలగించు</button>
      {note && <p role="status">{note}</p>}
    </div>}
  </section>;
}
