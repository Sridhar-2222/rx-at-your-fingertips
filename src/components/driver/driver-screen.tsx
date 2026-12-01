// Driver page: the whole screen is the driver's screen. One big thing at a time:
// offline → ONLINE · online → waiting (offers show up by themselves) · offer → ACCEPT / SKIP · ride → ARRIVED → PIN → DONE.
// Telugu only, clean letters, no emoji (owner, 1 Dec 2026). Light colours only. Rides only: no fares, nothing medicine-related.
// The page asks the database every 4 seconds while it is open and the screen is on; the chat keeps working in parallel.
import { useCallback, useEffect, useRef, useState } from "react";
import { TravelPersonal } from "./travel-personal";
import { WHATSAPP_BOT_NUMBER } from "@/lib/launch-flags";
import {
  acceptRide, arrived, claim, cleanPin, dt, errorText, finishRide, keepKey, loadMe, mapUrl, readKey, reasonText, secondsLeft,
  sayQuick, sendLocation, signOut, skipRide, startRide, telUrl, validPin, viewOf, goOffline, type Me,
} from "@/lib/driver-page";

const POLL_MS = 4000;
const LOC_EVERY_MS = 10 * 60 * 1000; // keep the online window fresh while the page is open

const big = "min-h-16 w-full rounded-2xl px-5 text-2xl font-bold shadow-sm active:scale-[0.99] disabled:opacity-50";
const green = `${big} bg-emerald-600 text-white`;
const quiet = `${big} border-2 border-emerald-700 bg-white text-emerald-800`;
const red = `${big} border-2 border-rose-300 bg-rose-50 text-rose-800`;

function place(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("noloc"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(new Error(e.code === 1 ? "denied" : "noloc")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  });
}

export function DriverScreen() {
  const [key, setKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const lastOffer = useRef<string | null>(null);

  // ---- sign in: a one-time code in the link, or the key already on this phone ----
  useEffect(() => {
    let live = true;
    (async () => {
      const code = new URLSearchParams(window.location.search).get("c");
      if (code) {
        try {
          const r = await claim(code);
          keepKey(r.token);
          if (live) setKey(r.token);
        } catch (e) {
          if (live) setNote(errorText(e instanceof Error ? e.message : ""));
        }
        window.history.replaceState(null, "", window.location.pathname); // the code is single use; never keep it in the address
      } else if (live) {
        setKey(readKey());
      }
      if (live) setReady(true);
    })();
    return () => { live = false; };
  }, []);

  const lost = useCallback((e: unknown) => {
    const m = e instanceof Error ? e.message : "";
    if (/not_signed_in/.test(m)) { keepKey(null); setKey(null); setMe(null); }
    setNote(errorText(m));
  }, []);

  const refresh = useCallback(async () => {
    if (!key) return;
    try {
      const r = await loadMe(key);
      if (r && r.ok === false) { setNote(dt.badLink); return; }
      setMe(r);
      setNote((n) => (n === dt.offline2 ? null : n));
    } catch (e) { lost(e); }
  }, [key, lost]);

  // ---- poll while the screen is on ----
  useEffect(() => {
    if (!key) return;
    void refresh();
    const tick = () => { if (document.visibilityState === "visible") { setNow(Date.now()); void refresh(); } };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [key, refresh]);

  // a one-second clock only while an offer is on screen (the countdown)
  const view = viewOf(me, now);
  useEffect(() => {
    if (view !== "offer") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [view]);

  // a new offer buzzes the phone once
  useEffect(() => {
    const id = me?.offer?.ride_id ?? null;
    if (id && id !== lastOffer.current) { try { navigator.vibrate?.([300, 150, 300]); } catch { /* not supported */ } }
    lastOffer.current = id;
  }, [me?.offer?.ride_id]);

  // keep the online window fresh while the page stays open
  useEffect(() => {
    if (!key || !me?.online || me.ride) return;
    const id = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try { const p = await place(); await sendLocation(key, p.lat, p.lng); } catch { /* stays as it is */ }
    }, LOC_EVERY_MS);
    return () => window.clearInterval(id);
  }, [key, me?.online, me?.ride]);

  const run = async (job: () => Promise<{ ok: boolean; reason?: string; left?: number } | void>, after?: string) => {
    if (!key || busy) return;
    setBusy(true); setNote(null);
    try {
      const r = await job();
      if (r && r.ok === false) setNote(reasonText(r.reason, r.left));
      else if (after) setNote(after);
      await refresh();
    } catch (e) { lost(e); } finally { setBusy(false); }
  };

  const online = () => run(async () => {
    let p: { lat: number; lng: number };
    try { p = await place(); } catch (e) { setNote(e instanceof Error && e.message === "denied" ? dt.locDenied : dt.noLoc); return; }
    return await sendLocation(key!, p.lat, p.lng);
  });

  // ---------- screens ----------
  if (!ready) return <Frame><p className="mt-24 text-center text-2xl text-emerald-900">{dt.loading}</p></Frame>;

  if (!key) {
    return (
      <Frame>
        <div className="mt-16 space-y-6 text-center">
          <h1 className="text-3xl font-bold text-emerald-900">{dt.title}</h1>
          <p className="text-xl leading-relaxed text-emerald-950">{note ?? dt.needLink}</p>
          <a className={`${green} flex items-center justify-center`} href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent("డ్రైవర్")}`}>{dt.openChat}</a>
        </div>
      </Frame>
    );
  }

  const name = me?.name ?? "";
  return (
    <Frame>
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-sm text-emerald-800">{dt.title}</p>
          <h1 className="text-3xl font-bold text-emerald-950">{name}</h1>
        </div>
        <span className={`rounded-full px-4 py-2 text-lg font-bold ${me?.online || me?.ride ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"}`}>
          {me?.ride ? dt.yourRide : me?.online ? dt.goOnline : dt.goOffline}
        </span>
      </header>

      {note && <p role="status" className="mt-4 rounded-2xl bg-amber-50 p-4 text-xl text-stone-800">{note}</p>}

      <main className="mt-6 flex-1 space-y-4">
        {!me && <p className="mt-16 text-center text-2xl text-emerald-900">{dt.loading}</p>}

        {me && view === "offline" && (
          <>
            <p className="text-2xl text-stone-700">{dt.offline}</p>
            <button type="button" className={green} disabled={busy} onClick={online}>{dt.goOnline}</button>
          </>
        )}

        {me && view === "online" && (
          <>
            <p className="text-2xl text-emerald-900">{dt.online}</p>
            <p className="text-xl text-stone-600">{dt.onlineHint}</p>
            <button type="button" className={red} disabled={busy} onClick={() => run(() => goOffline(key))}>{dt.goOffline}</button>
          </>
        )}

        {me && view === "offer" && me.offer && (
          <section className="space-y-4 rounded-3xl border-2 border-emerald-600 bg-white p-5">
            <p className="text-xl font-bold text-emerald-800">{dt.newRide}</p>
            <p className="text-3xl font-bold leading-snug text-stone-900">{me.offer.destination_name ?? ""}</p>
            {me.offer.distance_km !== null && <p className="text-2xl text-stone-700">{me.offer.distance_km} {dt.away}</p>}
            <p className="text-xl text-stone-600">{secondsLeft(me.offer.expires_at, now)} {dt.seconds}</p>
            <button type="button" className={green} disabled={busy} onClick={() => run(() => acceptRide(key, me.offer!.ride_id))}>{dt.accept}</button>
            <button type="button" className={red} disabled={busy} onClick={() => run(() => skipRide(key, me.offer!.ride_id))}>{dt.skip}</button>
          </section>
        )}

        {me?.ride && (
          <>
            <section className="space-y-2 rounded-3xl border-2 border-emerald-600 bg-white p-5">
              <p className="text-xl font-bold text-emerald-800">{dt.yourRide}</p>
              <p className="text-3xl font-bold leading-snug text-stone-900">{me.ride.destination_name ?? ""}</p>
              {me.ride.pickup_place && <p className="text-xl text-stone-700">{dt.pickup}: {me.ride.pickup_place}</p>}
              <div className="grid grid-cols-2 gap-3 pt-2">
                {mapUrl(me.ride.pickup_lat, me.ride.pickup_lng) && (
                  <a className={`${quiet} flex items-center justify-center`} href={mapUrl(me.ride.pickup_lat, me.ride.pickup_lng)!} target="_blank" rel="noreferrer">{dt.map}</a>
                )}
                {telUrl(me.ride.passenger_phone) && (
                  <a className={`${quiet} flex items-center justify-center`} href={telUrl(me.ride.passenger_phone)!}>{dt.call}</a>
                )}
              </div>
            </section>

            {view === "going" && (
              <>
                <button type="button" className={green} disabled={busy} onClick={() => run(() => arrived(key))}>{dt.arrived}</button>
                <div className="space-y-2">
                  <p className="text-lg text-stone-600">{dt.tellPassenger}</p>
                  {dt.quick.map((q, i) => (
                    <button key={q} type="button" className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-lg text-stone-800" disabled={busy}
                      onClick={() => run(() => sayQuick(key, (i + 1) as 1 | 2 | 3), `${dt.sent}: ${q}`)}>{q}</button>
                  ))}
                </div>
              </>
            )}

            {view === "arrived" && (
              <section className="space-y-3">
                <label htmlFor="pin" className="block text-2xl font-bold text-stone-900">{dt.pinAsk}</label>
                <input id="pin" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={pin}
                  onChange={(e) => setPin(cleanPin(e.target.value))}
                  className="h-20 w-full rounded-2xl border-2 border-emerald-700 bg-white text-center text-5xl tracking-[0.5em]" />
                <button type="button" className={green} disabled={busy || !validPin(pin)}
                  onClick={() => run(async () => { const r = await startRide(key, pin); if (r.ok) setPin(""); return r; })}>{dt.pinGo}</button>
              </section>
            )}

            {view === "started" && (
              <>
                <p className="text-2xl text-emerald-900">{dt.rideOn}</p>
                <button type="button" className={green} disabled={busy} onClick={() => run(async () => { const r = await finishRide(key); if (r.ok) setNote(dt.thanks); return r; })}>{dt.done}</button>
              </>
            )}
          </>
        )}
      </main>

      {me && view === "offline" && <div className="space-y-3">
        <a href="/circle" className={`${quiet} flex items-center justify-center`}>డ్రైవర్ మిత్రులు</a>
        <TravelPersonal role="driver" />
      </div>}
      <footer className="pb-4 pt-8 text-center">
        <button type="button" className="min-h-12 px-4 text-lg text-stone-500 underline"
          onClick={() => { void signOut(key).catch(() => undefined); keepKey(null); setKey(null); setMe(null); setNote(null); }}>{dt.signOut}</button>
      </footer>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-[#f4fbf9] px-4 text-stone-900">{children}</div>;
}
