import { useState } from "react";
import { CATEGORIES, READINGS, MAX_COLLECTION_BYTES, parseCollection, mergeGita, searchReadings, type Category, type Reading } from "@/lib/temple-parayana";
export function ParayanaPreview() {
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<Category|"all">("all");
  const [deity,setDeity]=useState("");
  const [selected,setSelected]=useState<Reading|null>(null);
  const [large,setLarge]=useState(false);
  const [collection,setCollection]=useState<Reading[]>(()=>mergeGita(READINGS));
  const [fileName,setFileName]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [limit,setLimit]=useState(50);
  const all=searchReadings("","all","",true,collection);
  const results=searchReadings(query,category,deity,true,collection);
  return <section className="space-y-3 rounded-2xl bg-slate-900 p-4 text-slate-100" aria-label="పారాయణ సాహిత్యం పరీక్ష">
    <h2 className="text-lg font-bold">మా గుడి – మా దైవం – మా అనుభవాలు</h2>
    <p className="text-sm text-slate-300">పరీక్షా విభాగం · పాఠశుద్ధి పెండింగ్ · ప్రచురణకు కాదు</p>
    {!open ? <button type="button" className="min-h-12 w-full rounded-xl bg-slate-700 px-3 font-semibold" onClick={()=>setOpen(true)}>పారాయణ సాహిత్యం తెరవండి</button> : <>
      <button type="button" className="min-h-11 rounded-lg border border-slate-500 px-3" onClick={()=>{if(selected)setSelected(null);else setOpen(false);}}>← వెనుకకు</button>
      <label className="block text-sm">పూర్తి పారాయణ JSON ఫైల్ తెరవండి (ఈ పరికరంలో మాత్రమే)
        <input type="file" accept=".json,application/json" disabled={busy} className="mt-2 block max-w-full text-sm" onChange={async e=>{
          const input=e.currentTarget, file=input.files?.[0];
          if(!file)return;
          setBusy(true);setMessage("");
          try{
            if(file.size>MAX_COLLECTION_BYTES)throw new Error("too_large");
            const loaded=parseCollection(await file.text());
            setCollection(mergeGita(loaded));setFileName(file.name);setSelected(null);setQuery("");setCategory("all");setDeity("");setLimit(50);
            setMessage(loaded.length+" ఫైల్ రచనలు; గీతతో కలిపి "+mergeGita(loaded).length+" ప్రత్యేక రికార్డులు. ప్రచురించలేదు.");
          }catch{setMessage("ఫైల్ చదవలేకపోయాం. సరైన JSON ఫైల్ (20 MB లోపు) ఎంచుకోండి. పాత సేకరణ మార్చలేదు.");}
          finally{input.value="";setBusy(false);}
        }}/>
      </label>
      <p className="text-xs text-slate-300">{fileName||"భగవద్గీత + ప్రారంభ పారాయణ పాఠాలు"} · {all.length} రచనలు</p>
      {message&&<p role="status">{message}</p>}
      {selected ? <article className="space-y-3">
        <h3 className="text-xl font-bold">{selected.title}</h3>
        <p>{selected.deity} · {CATEGORIES[selected.category]}</p>
        <button type="button" className="min-h-11 rounded-lg border border-slate-500 px-3" aria-pressed={large} onClick={()=>setLarge(!large)}>అక్షరాల పరిమాణం {large?"తగ్గించండి":"పెంచండి"}</button>
        <p lang="te" className={`whitespace-pre-wrap break-words leading-loose ${large?"text-2xl":"text-lg"}`}>{selected.text}</p>
        {selected.original&&<details><summary>సంస్కృత మూలం</summary><p className="whitespace-pre-wrap" lang="sa">{selected.original}</p></details>}
        <p><strong>భావం: </strong>{selected.meaning}</p>
        <p><strong>సందర్భం: </strong>{selected.occasion}</p>
        <p className="text-sm text-slate-300">మూలం: {selected.source}</p>
        {selected.scope&&<p className="text-sm">పాఠ పరిధి: {selected.scope}</p>}
        {selected.reference&&<a className="underline" href={selected.reference} target="_blank" rel="noopener noreferrer">మూల సూచన తెరవండి</a>}
      </article> : <>
        <label className="block">శోధన<input value={query} onChange={e=>{setQuery(e.target.value);setLimit(50);}} placeholder="దేవత, శ్లోకం / English" className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3 text-white" /></label>
        <label className="block">సాహిత్య రకం<select value={category} onChange={e=>{setCategory(e.target.value as Category|"all");setLimit(50);}} className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3"><option value="all">అన్నీ</option>{Object.entries(CATEGORIES).map(([id,label])=><option key={id} value={id}>{label} ({all.filter(r=>r.category===id).length})</option>)}</select></label>
        <label className="block">దేవత<select value={deity} onChange={e=>{setDeity(e.target.value);setLimit(50);}} className="mt-1 min-h-12 w-full rounded-lg bg-slate-800 px-3"><option value="">అందరూ</option>{Array.from(new Set(all.map(r=>r.deity))).map(d=><option key={d}>{d}</option>)}</select></label>
        <p aria-live="polite" className="text-sm">{results.length} రచనలు</p>
        {results.length===0&&<p>ఈ ఎంపికకు పరీక్షా పాఠాలు ఇంకా లేవు.</p>}
        {results.slice(0,limit).map(r=><button key={r.id} type="button" className="min-h-12 w-full rounded-xl bg-slate-700 px-3 py-3 text-left" onClick={()=>setSelected(r)}><strong>{r.title}</strong><span className="block text-sm text-slate-200">{r.deity} · {CATEGORIES[r.category]}</span></button>)}
        {results.length>limit&&<button type="button" className="min-h-12 w-full rounded-xl border border-slate-500" onClick={()=>setLimit(n=>n+50)}>మరిన్ని రచనలు</button>}
      </>}
    </>}
  </section>;
}
