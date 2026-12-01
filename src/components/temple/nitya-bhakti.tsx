import { useEffect, useState } from "react";
import { Card, field, soft, primary } from "./temple-ui";

type Pref = { deity: string; time: string; youtube: string; notes: string };
const defaults: Pref = { deity: "శ్రీ వేంకటేశ్వర స్వామి", time: "05:00", youtube: "", notes: "" };
const storageKey = "rxf-nitya-bhakti";
function mediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("rxf-nitya-media", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function media(kind: string, file?: Blob | null): Promise<Blob | undefined> {
  const db = await mediaDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("files", file === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("files");
      const req = file === undefined ? store.get(kind) : file === null ? store.delete(kind) : store.put(file, kind);
      tx.oncomplete = () => resolve(file === undefined ? req.result as Blob | undefined : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
function youtubeLink(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    const id = u.hostname === "youtu.be" ? u.pathname.slice(1) :
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(u.hostname) ?
        (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:live|shorts)\/([\w-]+)$/)?.[1]) : null;
    return id && /^[\w-]{11}$/.test(id) ? "https://www.youtube.com/watch?v=" + id : null;
  } catch { return null; }
}
export function NityaBhakti() {
  const [p, setP] = useState(defaults);
  const [photo, setPhoto] = useState<Blob>();
  const [audio, setAudio] = useState<Blob>();
  const [photoUrl, setPhotoUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const saved = localStorage.getItem(storageKey); if (saved) setP({ ...defaults, ...JSON.parse(saved) }); }
    catch { setMessage("Saved settings unavailable / సెట్టింగులు అందుబాటులో లేవు"); }
    void Promise.all([media("photo"), media("audio")]).then(([a,b]) => { setPhoto(a); setAudio(b); }).catch(() => setMessage("Local media unavailable / ఫైళ్లు అందుబాటులో లేవు"));
    setReady(true);
  }, []);
  useEffect(() => { if (!photo) { setPhotoUrl(""); return; } const u = URL.createObjectURL(photo); setPhotoUrl(u); return () => URL.revokeObjectURL(u); }, [photo]);
  useEffect(() => { if (!audio) { setAudioUrl(""); return; } const u = URL.createObjectURL(audio); setAudioUrl(u); return () => URL.revokeObjectURL(u); }, [audio]);
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(p)); setMessage("Saved on this phone / ఈ ఫోన్లో దాచాము"); } catch { setMessage("Could not save / దాచలేకపోయాము"); } };
  const pick = async (kind: "photo" | "audio", file: File | null) => {
    if (file && (!file.type.startsWith(kind === "photo" ? "image/" : "audio/") || file.size > 30 * 1024 * 1024)) { setMessage("Choose a supported file under 30 MB"); return; }
    try { await media(kind, file); (kind === "photo" ? setPhoto : setAudio)(file ?? undefined); setMessage("Saved on this phone / ఈ ఫోన్లో దాచాము"); }
    catch { setMessage("Could not save file / ఫైల్ దాచలేకపోయాము"); }
  };
  const link = youtubeLink(p.youtube);
  return <Card className="space-y-4">
    <h2 className="text-xl font-semibold">🪔 నిత్య భక్తి · Nitya Bhakti</h2>
    {photoUrl ? <img src={photoUrl} alt={p.deity} className="mx-auto max-h-64 rounded-xl object-contain" /> : <p className="text-center text-6xl">🪔</p>}
    <label className="block">నా ఇష్టదైవం · My deity<input className={field} maxLength={80} value={p.deity} onChange={e => setP({...p, deity:e.target.value})}/></label>
    <label className="block">దేవుని ఫోటో · Deity photo<input type="file" accept="image/*" disabled={!ready} onChange={e => { const f=e.target.files?.[0]; if(f) void pick("photo",f); }}/></label>
    {photo && <button className={soft} onClick={() => void pick("photo",null)}>Remove photo / ఫోటో తొలగించు</button>}
    <label className="block">నా మంత్రం · My audio<input type="file" accept="audio/*" disabled={!ready} onChange={e => { const f=e.target.files?.[0]; if(f) void pick("audio",f); }}/></label>
    {audioUrl && <audio key={audioUrl} controls loop src={audioUrl} className="w-full" />}
    {audio && <button className={soft} onClick={() => void pick("audio",null)}>Remove audio / ఆడియో తొలగించు</button>}
    <label className="block">YouTube mantra<input className={field} type="url" value={p.youtube} onChange={e => setP({...p,youtube:e.target.value})}/></label>
    {link && <a className={soft} href={link} target="_blank" rel="noopener noreferrer">▶ YouTube</a>}
    {p.youtube && !link && <p role="status">Enter a valid YouTube video link.</p>}
    <label className="block">⏰ ఉదయం · Morning time<input className={field} type="time" value={p.time} onChange={e => setP({...p,time:e.target.value})}/></label>
    <p className="text-sm">Set a repeating alarm in your phone Clock for this time. This web page saves your preference but cannot ring when closed.</p>
    <label className="block">రోజువారీ నోట్స్ · Daily notes<textarea className={field} rows={4} maxLength={5000} value={p.notes} onChange={e => setP({...p,notes:e.target.value})}/></label>
    <button className={primary} disabled={!ready} onClick={save}>💾 దాచు · Save</button>
    {message && <p role="status">{message}</p>}
    <p className="text-xs">Files and settings stay in this browser on this phone. Clearing browser data removes them. YouTube opens separately.</p>
  </Card>;
}
