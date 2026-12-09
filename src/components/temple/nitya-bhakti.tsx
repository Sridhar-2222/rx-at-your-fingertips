// Nitya Bhakti: a private daily devotion corner. Photos and audio stay in this phone's browser (IndexedDB), settings and
// notes in localStorage. Nothing is uploaded; no account, server or paid service is used.
import { useEffect, useMemo, useState } from "react";
import { Card, field, soft, primary } from "./temple-ui";
import {
  DEFAULT_PREF, MAX_FILE_BYTES, MAX_PHOTOS, dailyAlarmIcs, photoIndexFor, readPref, weekdayDeity, youtubeLink, type Pref,
} from "@/lib/nitya-bhakti";

const storageKey = "rxf-nitya-bhakti";
const photoKey = (i: number) => `photo:${i}`;
function mediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("rxf-nitya-media", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
/** Read (file undefined), write (Blob) or delete (null) one stored file. */
async function media(kind: string, file?: Blob | null): Promise<Blob | undefined> {
  const db = await mediaDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("files", file === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("files");
      const req = file === undefined ? store.get(kind) : file === null ? store.delete(kind) : store.put(file, kind);
      tx.oncomplete = () => resolve(file === undefined ? (req.result as Blob | undefined) : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function NityaBhakti() {
  const [p, setP] = useState<Pref>(DEFAULT_PREF);
  const [photos, setPhotos] = useState<(Blob | undefined)[]>([]);
  const [audio, setAudio] = useState<Blob>();
  const [urls, setUrls] = useState<string[]>([]);
  const [audioUrl, setAudioUrl] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    try {
      setP(readPref(localStorage.getItem(storageKey)));
    } catch {
      setMessage("Saved settings unavailable / సెట్టింగులు అందుబాటులో లేవు");
    }
    const keys = Array.from({ length: MAX_PHOTOS }, (_, i) => photoKey(i));
    void Promise.all([...keys.map((k) => media(k)), media("audio")])
      .then((all) => {
        setPhotos(all.slice(0, MAX_PHOTOS));
        setAudio(all[MAX_PHOTOS]);
      })
      .catch(() => setMessage("Local media unavailable / ఫైళ్లు అందుబాటులో లేవు"))
      .finally(() => setReady(true));
  }, []);

  const saved = useMemo(() => photos.map((b, i) => ({ b, i })).filter((x): x is { b: Blob; i: number } => !!x.b), [photos]);
  useEffect(() => {
    const u = saved.map((x) => URL.createObjectURL(x.b));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [saved]);
  useEffect(() => {
    if (!audio) { setAudioUrl(""); return; }
    const u = URL.createObjectURL(audio);
    setAudioUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [audio]);

  const showIdx = photoIndexFor(today, saved.length);
  const [wdTe, wdEn] = weekdayDeity(today);

  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(p));
      setMessage("Saved on this phone / ఈ ఫోన్లో దాచాము");
    } catch {
      setMessage("Could not save / దాచలేకపోయాము");
    }
  };
  const okFile = (file: File, kind: "image" | "audio") =>
    file.type.startsWith(`${kind}/`) && file.size <= MAX_FILE_BYTES;
  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!okFile(file, "image")) { setMessage("Choose a photo under 30 MB / 30 MB లోపు ఫోటో ఎంచుకోండి"); return; }
    const slot = photos.findIndex((b) => !b);
    const at = slot === -1 ? (photos.length < MAX_PHOTOS ? photos.length : -1) : slot;
    if (at < 0) { setMessage(`Up to ${MAX_PHOTOS} photos / గరిష్టంగా ${MAX_PHOTOS} ఫోటోలు`); return; }
    try {
      await media(photoKey(at), file);
      setPhotos((old) => { const n = Array.from({ length: MAX_PHOTOS }, (_, i) => old[i]); n[at] = file; return n; });
      setMessage("Saved on this phone / ఈ ఫోన్లో దాచాము");
    } catch { setMessage("Could not save file / ఫైల్ దాచలేకపోయాము"); }
  };
  const removePhoto = async (i: number) => {
    try {
      await media(photoKey(i), null);
      setPhotos((old) => { const n = Array.from({ length: MAX_PHOTOS }, (_, k) => old[k]); n[i] = undefined; return n; });
    } catch { setMessage("Could not remove / తొలగించలేకపోయాము"); }
  };
  const setAudioFile = async (file: File | null) => {
    if (file && !okFile(file, "audio")) { setMessage("Choose an audio file under 30 MB / 30 MB లోపు ఆడియో ఎంచుకోండి"); return; }
    try { await media("audio", file); setAudio(file ?? undefined); setMessage("Saved on this phone / ఈ ఫోన్లో దాచాము"); }
    catch { setMessage("Could not save file / ఫైల్ దాచలేకపోయాము"); }
  };
  const downloadAlarm = () => {
    const ics = dailyAlarmIcs(p.time, p.deity);
    if (!ics) { setMessage("Choose a valid time / సరైన సమయం ఎంచుకోండి"); return; }
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url; a.download = "nitya-bhakti.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMessage("Open the file to add a daily alarm to your calendar / ఫైల్ తెరిచి క్యాలెండర్‌లో చేర్చండి");
  };
  const link = youtubeLink(p.youtube);

  return (
    <Card className="space-y-4">
      <h2 className="text-xl font-semibold">🪔 నిత్య భక్తి · నా ఇష్టదైవం</h2>
      <p className="text-center text-sm">ఈ రోజు · Today: {wdTe} · {wdEn}</p>
      {saved.length ? (
        <div>
          <img src={urls[showIdx]} alt={p.deity} className="mx-auto max-h-64 rounded-xl object-contain" />
          <p className="text-center text-xs">ఈ రోజు ఫోటో · Today's photo {showIdx + 1}/{saved.length} (రోజూ మారుతుంది · changes daily)</p>
        </div>
      ) : (
        <p className="text-center text-6xl">🪔</p>
      )}
      <label className="block">నా ఇష్టదైవం · My deity<input className={field} maxLength={80} value={p.deity} onChange={(e) => setP({ ...p, deity: e.target.value })} /></label>
      <label className="block">దేవుని ఫోటోలు (గరిష్టం {MAX_PHOTOS}) · Deity photos
        <input type="file" accept="image/*" disabled={!ready} onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {!!saved.length && (
        <div className="flex flex-wrap gap-2">
          {saved.map((x, k) => (
            <button key={x.i} type="button" className={soft} onClick={() => void removePhoto(x.i)}>🗑 {k + 1}</button>
          ))}
        </div>
      )}
      <label className="block">నా మంత్రం · My audio
        <input type="file" accept="audio/*" disabled={!ready} onChange={(e) => { const f = e.target.files?.[0]; if (f) void setAudioFile(f); e.target.value = ""; }} />
      </label>
      {audioUrl && <audio key={audioUrl} controls loop src={audioUrl} className="w-full" />}
      {audio && <button type="button" className={soft} onClick={() => void setAudioFile(null)}>ఆడియో తొలగించు · Remove audio</button>}
      <label className="block">యూట్యూబ్ మంత్రం · YouTube mantra<input className={field} type="url" value={p.youtube} onChange={(e) => setP({ ...p, youtube: e.target.value })} /></label>
      {link && <a className={soft} href={link} target="_blank" rel="noopener noreferrer">▶ YouTube</a>}
      {p.youtube && !link && <p role="status">సరైన YouTube వీడియో లింక్ ఇవ్వండి · Enter a valid YouTube video link.</p>}
      <label className="block">⏰ ఉదయం · Morning time<input className={field} type="time" value={p.time} onChange={(e) => setP({ ...p, time: e.target.value })} /></label>
      <button type="button" className={soft} onClick={downloadAlarm}>⏰ రోజూ అలారం · Daily alarm (calendar)</button>
      <p className="text-sm">వెబ్ పేజీ మూసి ఉన్నప్పుడు అలారం మోగించలేదు. ఈ బటన్ మీ ఫోన్ క్యాలెండర్‌లో రోజూ ఎంచుకున్న సమయానికి గుర్తు (ఉచితం) చేరుస్తుంది. <span className="opacity-80">A web page cannot ring an alarm when it is closed. This adds a daily event with an alert at your time to your phone's own calendar (free). You can also set a repeating alarm in the Clock app.</span></p>
      <label className="block">రోజువారీ నోట్స్ · Daily notes<textarea className={field} rows={4} maxLength={5000} value={p.notes} onChange={(e) => setP({ ...p, notes: e.target.value })} /></label>
      <button type="button" className={primary} disabled={!ready} onClick={save}>💾 దాచు · Save</button>
      {message && <p role="status">{message}</p>}
      <p className="text-xs">ఫోటోలు, ఆడియో, నోట్స్ ఈ ఫోన్ బ్రౌజర్‌లోనే ఉంటాయి, ఎక్కడికీ పంపబడవు. బ్రౌజర్ డేటా తొలగిస్తే అవి పోతాయి. YouTube వేరే చోట తెరుచుకుంటుంది. <span className="opacity-80">Photos, audio and notes stay in this browser on this phone and are never uploaded. Clearing browser data removes them. YouTube opens separately.</span></p>
    </Card>
  );
}
