import { createFileRoute } from "@tanstack/react-router";
// Driver games (owner job card: "Driver games must be restricted to safely parked use"). Locked unless the driver says
// the auto is parked, is not online or on a ride (read from the driver's own screen key), and the phone is not moving.
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/role/role-shell";
import { GamesHub } from "@/components/games/games";
import { THEMES } from "@/lib/role-shell";
import { parkedOk } from "@/lib/games";
import { loadMe, readKey } from "@/lib/driver-page";

export const Route = createFileRoute("/driver_/games")({
  head: () => ({ meta: [{ title: "ఆటలు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});

function Page() {
  const th = THEMES.driver;
  const [said, setSaid] = useState(false);
  const [status, setStatus] = useState<{ online: boolean; onRide: boolean }>({ online: false, onRide: false });
  const [speed, setSpeed] = useState<number | null>(null);
  useEffect(() => {
    const key = readKey();
    if (key) void loadMe(key).then((m) => { if (m?.ok !== false) setStatus({ online: !!m?.online, onRide: !!m?.ride }); }).catch(() => undefined);
    if (!navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition((p) => setSpeed(p.coords.speed ?? null), () => undefined, { enableHighAccuracy: false, maximumAge: 10000 });
    return () => navigator.geolocation.clearWatch(id);
  }, []);
  const ok = parkedOk({ saidParked: said, online: status.online, onRide: status.onRide, speedMs: speed });
  return (
    <RoleShell role="driver" title={{ te: "స్నేహితులతో ఆటలు", en: "Games with friends" }} guide="ఆటో ఆపి, ఆఫ్‌లైన్‌లో ఉన్నప్పుడే ఆటలు తెరుచుకుంటాయి.">
      {!ok && (
        <section className="space-y-3 rounded-3xl bg-white p-5">
          <p className="text-2xl font-bold">ఆటో ఆపినప్పుడే ఆటలు</p>
          <p className="text-lg">Games open only when your auto is parked</p>
          {(status.online || status.onRide) && <p role="status" className="rounded-2xl bg-amber-50 p-3 text-lg">మీరు ఆన్‌లైన్‌లో / రైడ్‌లో ఉన్నారు. ముందు ఆఫ్‌లైన్ అవ్వండి · You are online or on a ride. Go offline first.</p>}
          {speed !== null && speed >= 2 && <p role="status" className="rounded-2xl bg-amber-50 p-3 text-lg">ఫోన్ కదులుతోంది · The phone is moving</p>}
          {!said && <button type="button" onClick={() => setSaid(true)} className="min-h-16 w-full rounded-2xl text-xl font-bold" style={{ background: th.accent, color: th.accentText }}>ఆటో ఆపాను · I have parked</button>}
        </section>
      )}
      {ok && <GamesHub accent={th.accent} accentText={th.accentText} />}
    </RoleShell>
  );
}
