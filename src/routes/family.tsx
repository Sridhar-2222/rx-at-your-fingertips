import { createFileRoute } from "@tanstack/react-router";
import { RoleNav } from "@/components/role/role-shell";
// Family Safety (contract #507): everything on this phone; location shared only on a tap; no background tracking.
import { useEffect, useRef, useState } from "react";
import { FIND_LINKS, SOS_NUMBERS, cleanPhone, familyMessage, mapsLink, waLink, type Kind, type Trusted } from "@/lib/family-safety";

export const Route = createFileRoute("/family")({
  head: () => ({ meta: [{ title: "కుటుంబ భద్రత" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: FamilyPage,
});
const KEY = "bharosa-family-safety";
type Saved = { me: string; contacts: Trusted[]; place: string; consent: boolean; journey: number | null };
const empty: Saved = { me: "", contacts: [], place: "", consent: false, journey: null };

function FamilyPage() {
  const [d, setD] = useState<Saved>(empty);
  const consentNow = useRef(false); consentNow.current = d.consent;
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [note, setNote] = useState(""); const [pin, setPin] = useState<{ at: number; map: string } | null>(null);
  useEffect(() => { document.documentElement.lang = "te"; try { setD({ ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") }); } catch { /* none */ } }, []);
  const save = (n: Saved) => { setD(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { setNote("దాచలేకపోయాము"); } };
  const add = () => {
    if (!d.consent) { setNote("ముందు అనుమతి టిక్ చేయండి"); return; }
    const p = cleanPhone(phone); if (!name.trim() || !p) { setNote("పేరు, 10 అంకెల నంబర్ ఇవ్వండి"); return; }
    if (d.contacts.length >= 5) { setNote("గరిష్టం 5 మంది"); return; }
    save({ ...d, contacts: [...d.contacts, { name: name.trim().slice(0, 30), phone: p }] }); setName(""); setPhone(""); setNote("");
  };
  const locate = () => new Promise<{ at: number; map: string } | null>((res) => {
    if (!navigator.geolocation) { setNote("ఈ ఫోన్‌లో లొకేషన్ లేదు"); res(null); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { const map = mapsLink(p.coords.latitude, p.coords.longitude); if (!map) { res(null); return; } const v = { at: Date.now(), map }; setPin(v); res(v); },
      () => { setNote("లొకేషన్ అనుమతి ఇవ్వలేదు"); res(null); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
  const send = async (kind: Kind, c: Trusted, withLoc: boolean) => {
    if (!d.consent) { setNote("ముందు అనుమతి ఇవ్వండి"); return; }
    const loc = withLoc ? (pin && Date.now() - pin.at < 120000 ? pin : await locate()) : null;
    if (!consentNow.current) { setPin(null); setNote("అనుమతి ఉపసంహరించారు, పంపలేదు"); return; } // withdrawn while the location was being read
    if (kind === "start") save({ ...d, journey: Date.now() });
    if (kind === "arrived") save({ ...d, journey: null });
    const url = waLink(c.phone, familyMessage(kind, { name: d.me, place: d.place, map: loc?.map ?? null, at: loc?.at ?? Date.now(), now: Date.now() }));
    if (url) window.open(url, "_blank", "noopener");
  };
  const btn = "rounded-xl border p-3 text-base font-semibold";
  return (
    <>
    <RoleNav role="parents" />
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">కుటుంబ భద్రత <span className="text-base font-semibold opacity-70">Family safety</span></h1>
      <a className="block rounded-xl bg-red-600 p-4 text-center text-xl font-bold text-white" href={`tel:${SOS_NUMBERS[0]}`}>అత్యవసరం: 112 కి కాల్</a>
      <a className="block rounded-xl border border-red-300 p-3 text-center font-semibold text-red-700" href={`tel:${SOS_NUMBERS[1]}`}>అంబులెన్స్: 108</a>
      <section className="space-y-2 rounded-2xl border p-3">
        <label className="flex gap-2"><input type="checkbox" checked={d.consent} onChange={(e) => { if (!e.target.checked) setPin(null); save({ ...d, consent: e.target.checked, journey: e.target.checked ? d.journey : null }); }} />
          <span>నా కుటుంబ సభ్యులకు నా సందేశాలు, నేను నొక్కినప్పుడే స్థానం పంపడానికి నా అనుమతి.</span></label>
        <input className="w-full rounded border p-2" placeholder="నా పేరు" value={d.me} onChange={(e) => save({ ...d, me: e.target.value.slice(0, 30) })} />
        {d.contacts.map((c, i) => (
          <div key={c.phone} className="space-y-2 rounded-xl bg-stone-50 p-2">
            <div className="flex justify-between"><b>{c.name}</b><button type="button" className="underline" onClick={() => save({ ...d, contacts: d.contacts.filter((_, j) => j !== i) })}>తొలగించు</button></div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={!d.consent} className={btn} onClick={() => void send("start", c, true)}>ప్రయాణం మొదలు</button>
              <button type="button" className={btn} onClick={() => void send("arrived", c, false)}>చేరుకున్నాను</button>
              <button type="button" className={btn} onClick={() => void send("checkin", c, true)}>క్షేమంగా ఉన్నాను</button>
              <button type="button" disabled={!d.consent} className={`${btn} border-red-400 text-red-700`} onClick={() => void send("sos", c, true)}>సహాయం కావాలి</button>
            </div>
          </div>))}
        <div className="flex gap-2"><input className="min-w-0 flex-1 rounded border p-2" placeholder="కుటుంబ సభ్యుని పేరు" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="min-w-0 flex-1 rounded border p-2" inputMode="tel" placeholder="ఫోన్ నంబర్" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <button type="button" className={btn + " w-full"} onClick={add}>కుటుంబ సభ్యుని చేర్చు</button>
        <input className="w-full rounded border p-2" placeholder="ఎక్కడికి వెళ్తున్నారు (ఐచ్ఛికం)" value={d.place} onChange={(e) => save({ ...d, place: e.target.value.slice(0, 60) })} />
        {d.journey && <p role="status">ప్రయాణం కొనసాగుతోంది. చేరగానే "చేరుకున్నాను" నొక్కండి.</p>}
      </section>
      <section className="space-y-2 rounded-2xl border p-3">
        <p className="font-semibold">ఫోన్ కనిపించకపోతే (అధికారిక పేజీలు)</p>
        <a className="block underline" href={FIND_LINKS.android} target="_blank" rel="noopener noreferrer">Android: Find My Device</a>
        <a className="block underline" href={FIND_LINKS.apple} target="_blank" rel="noopener noreferrer">Apple: Find My</a>
      </section>
      <p className="text-xs">ఈ పేజీ నేపథ్యంలో ట్రాక్ చేయదు. సందేశం మీ WhatsApp నుంచే వెళ్తుంది, మీరు పంపు నొక్కాలి. అత్యవసర స్పందన హామీ కాదు, వెంటనే 112 కి కాల్ చేయండి.</p>
      <button type="button" className="text-sm underline" onClick={() => { save(empty); setPin(null); setNote("అన్నీ తొలగించాము"); }}>నా సమాచారం అంతా తొలగించు</button>
      {note && <p role="status">{note}</p>}
      <a className="flex min-h-14 items-center justify-center rounded-2xl bg-[#c8b8ff] text-lg font-bold text-[#1b2a4a]" href="/family/play">కలిసి ఆడదాం · Play together &amp; family quiz</a>
      <a className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-[#c8b8ff] text-lg font-bold" href="/personal">కుటుంబ ఆల్బమ్ (ఈ ఫోన్‌లో) · Family album</a>
    </main>
    </>
  );
}
