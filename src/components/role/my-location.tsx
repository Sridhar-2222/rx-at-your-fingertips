// My location for driver and passenger: read on the phone only when tapped, opened in Maps or shared; never saved.
import { useState } from "react";
import { THEMES } from "@/lib/role-shell";
import { mapUrl } from "@/lib/driver-page";

export function MyLocation({ role }: { role: "driver" | "passenger" }) {
  const th = THEMES[role];
  const [pos, setPos] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const find = () => {
    if (!navigator.geolocation) { setNote("ఈ ఫోన్‌లో లొకేషన్ లేదు · No location on this phone"); return; }
    setNote("చూస్తున్నాం… · Finding…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }); setNote(null); },
      (e) => setNote(e.code === 1 ? "లొకేషన్ అనుమతి ఇవ్వండి · Allow location" : "లొకేషన్ దొరకలేదు · Location not found"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 20000 },
    );
  };
  const map = pos ? mapUrl(pos.lat, pos.lng) : null;
  const share = async () => {
    if (!map) return;
    const text = `నేను ఇక్కడ ఉన్నాను · I am here: ${map}`;
    try { if (navigator.share) await navigator.share({ text }); else window.location.href = `https://wa.me/?text=${encodeURIComponent(text)}`; } catch { /* cancelled */ }
  };
  return (
    <div className="space-y-3">
      <button type="button" onClick={find} className="min-h-16 w-full rounded-2xl text-xl font-bold" style={{ background: th.accent, color: th.accentText }}>నా లొకేషన్ చూడు · Find my location</button>
      {note && <p role="status" className="rounded-2xl bg-white p-3 text-lg">{note}</p>}
      {pos && map && (
        <section className="space-y-3 rounded-3xl bg-white p-4">
          <p className="text-lg">±{pos.acc} మీ. ఖచ్చితత్వం · accuracy {pos.acc} m</p>
          <a href={map} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-center rounded-2xl text-lg font-bold" style={{ background: th.second, color: "#fff" }}>మ్యాప్‌లో చూడు · Open map</a>
          <button type="button" onClick={() => void share()} className="min-h-14 w-full rounded-2xl border-2 text-lg font-bold">కుటుంబానికి పంపు · Share with family</button>
        </section>
      )}
      <p className="text-sm opacity-70">మీరు నొక్కినప్పుడే చూస్తాం, ఎక్కడా దాచం · Read only when you tap; never saved.</p>
    </div>
  );
}

