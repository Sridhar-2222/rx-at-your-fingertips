import { useState } from "react";
import { CATEGORIES, searchReadings, type Category, type Reading } from "@/lib/temple-parayana";
export function ParayanaPreview() {
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<Category|"all">("all");
  const [deity,setDeity]=useState("");
  const [selected,setSelected]=useState<Reading|null>(null);
  const [large,setLarge]=useState(false);
  const all=searchReadings("","all","",true);
  const results=searchReadings(query,category,deity,true);
  return <section className="space-y-3 rounded-2xl bg-slate-900 p-4 text-slate-100" aria-label="పారాయణ సాహిత్యం పరీక్ష">
    <h2 className="text-lg font-bold">మా గుడి – మా దైవం – మా అనుభవాలు</h2>
    <p className="text-sm text-slate-300">పరీక్షా విభాగం · పాఠశుద్ధి పెండింగ్ · ప్రచురణకు కాదు</p>
    {!open ? <button type="button" className="min-h-12 w-full rounded-xl bg-slate-700 px-3 font-semibold" onClick={()=>setOpen(true)}>పారాయణ సాహిత్యం తెరవండి</button> : <>
      <button type="button" className="min-h-11 rounded-lg border border-slate-500 px-3" onClick={()=>{if(selected)setSelected(null);else setOpen(false);}}>← వెనుకకు</button>
      {selected ? <article className="space-y-3">
        <h3 className="text-xl font-bold">{selected.title}</h3>
        <p>{selected.deity} · {CATEGORIES[selected.category]}</p>
        <button type="button" className="min-h-11 rounded-lg border border-slate-500 px-3" aria-pressed={large} onClick={()=>setLarge(!large)}>అక్షరాల పరిమాణం {large?"తగ్గించండి":"పెంచండి"}</button>
        <p lang="te" className={`whitespace-pre-wrap break-words leading-loose ${large?"text-2xl":"text-lg"}`}>{selected.text}</p>
        <p><strong>భావం: </strong>{selected.meaning}</p>
        <p><strong>సందర్భం: </strong>{selected.occasion}</p>
        <p className="text-sm text-slate-300">మూలం: {selected.source}</p>
      </article> : <>
        <label className="block">శోధన<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="దేవత, శ్లోకం / English" className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3 text-white" /></label>
        <label className="block">సాహిత్య రకం<select value={category} onChange={e=>setCategory(e.target.value as Category|"all")} className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3"><option value="all">అన్నీ</option>{Object.entries(CATEGORIES).map(([id,label])=><option key={id} value={id}>{label} ({all.filter(r=>r.category===id).length})</option>)}</select></label>
        <label className="block">దేవత<select value={deity} onChange={e=>setDeity(e.target.value)} className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3"><option value="">అందరూ</option>{Array.from(new Set(all.map(r=>r.deity))).map(d=><option key={d}>{d}</option>)}</select></label>
        <p aria-live="polite" className="text-sm">{results.length} రచనలు</p>
        {results.length===0&&<p>ఈ ఎంపికకు పరీక్షా పాఠాలు ఇంకా లేవు.</p>}
        {results.map(r=><button key={r.id} type="button" className="min-h-12 w-full rounded-xl bg-slate-700 px-3 py-3 text-left" onClick={()=>setSelected(r)}><strong>{r.title}</strong><span className="block text-sm text-slate-200">{r.deity} · {CATEGORIES[r.category]}</span></button>)}
      </>}
    </>}
  </section>;
}
