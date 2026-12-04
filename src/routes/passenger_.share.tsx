import { createFileRoute } from "@tanstack/react-router";
// Passenger: share my journey with family from my own phone (destination + current location on tap). Nothing saved,
// no background tracking.
import { useState } from "react";
import { RoleShell } from "@/components/role/role-shell";
import { Person } from "@/components/role/art";
import { THEMES } from "@/lib/role-shell";
import { cleanPlace, journeyText } from "@/lib/passenger-screen";
import { mapUrl } from "@/lib/driver-page";

export const Route = createFileRoute("/passenger_/share")({
  head: () => ({ meta: [{ title: "ప్రయాణం షేర్" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const th = THEMES.passenger;
  const [place, setPlace] = useState("");
  const [withLoc, setWithLoc] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const send = async () => {
    let map: string | null = null;
    if (withLoc && navigator.geolocation) {
      setNote("లొకేషన్ చూస్తున్నాం… · Finding location…");
      map = await new Promise<string | null>((res) => navigator.geolocation.getCurrentPosition((p) => res(mapUrl(p.coords.latitude, p.coords.longitude)), () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }));
      setNote(map ? null : "లొకేషన్ లేకుండా పంపుతున్నాం · Sending without location");
    }
    const text = journeyText(cleanPlace(place), map);
    try { if (navigator.share) await navigator.share({ text }); else window.location.href = `https://wa.me/?text=${encodeURIComponent(text)}`; } catch { /* cancelled */ }
  };
  return (
    <RoleShell role="passenger" title={{ te: "ప్రయాణం షేర్", en: "Share journey" }} guide="ఎక్కడికి వెళ్తున్నారో రాసి, పంపు నొక్కండి. మీ WhatsApp నుంచే కుటుంబానికి వెళ్తుంది.">
      <div className="flex justify-center"><Person gesture="hug" className="h-28 w-28" shirt={th.accent} /></div>
      <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="ఎక్కడికి · Going to" aria-label="Going to" className="min-h-14 w-full rounded-2xl border-2 border-black/10 bg-white px-4 text-lg" />
      <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 text-lg font-semibold"><input type="checkbox" checked={withLoc} onChange={(e) => setWithLoc(e.target.checked)} className="h-6 w-6" />నా లొకేషన్ కూడా · Add my location</label>
      <button type="button" onClick={() => void send()} className="min-h-16 w-full rounded-2xl text-xl font-bold" style={{ background: th.accent, color: th.accentText }}>కుటుంబానికి పంపు · Send to family</button>
      {note && <p role="status" className="font-semibold">{note}</p>}
      <p className="text-sm opacity-70">మీరు నొక్కినప్పుడే లొకేషన్ · Location only when you tap; nothing is saved.</p>
    </RoleShell>
  );
}
