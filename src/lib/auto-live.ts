// Admin live view of Fingertip Auto (owner, 26 Nov 2026: "check both activities live"). Data: auto_admin_live()
// (platform owner only; no pair codes, device keys or ride PINs). Pure helpers here; screen in routes/_authenticated/auto-live.tsx.
export type LiveDriver = { name: string; phone: string; auto_number: string; status: string; active: boolean; joined: boolean;
  last_ping_at: string | null; lat: number | null; lng: number | null };
export type LivePassenger = { name: string; phone: string; joined: boolean; active: boolean };
export type LiveRide = { id: string; created_at: string; status: string; source: string; passenger_phone: string; destination: string | null;
  cancel_reason: string | null; confirmed_at: string | null; started_at: string | null; closed_at: string | null;
  driver: string | null; auto_number: string | null; pinged: number; pickup_lat: number | null; pickup_lng: number | null };
export type Live = { at: string; radius_m: number; drivers: LiveDriver[]; passengers: LivePassenger[]; rides: LiveRide[] };

const p = (en: string, te: string) => ({ en, te });
export const liveUi = {
  title: p("Autos live", "ఆటోలు – లైవ్"),
  refresh: p("Updates every 5 seconds", "ప్రతి 5 సెకన్లకు తాజా"),
  drivers: p("Drivers", "డ్రైవర్లు"), passengers: p("App passengers", "యాప్ ప్రయాణికులు"), rides: p("Rides (last 24 hours)", "రైడ్‌లు (గత 24 గంటలు)"),
  radius: p("Search distance", "వెతికే దూరం"), none: p("None yet", "ఇంకా ఏమీ లేవు"),
  notJoined: p("Not joined", "ఇంకా చేరలేదు"), joined: p("Joined", "చేరారు"),
  gpsNever: p("location never sent", "లొకేషన్ ఎప్పుడూ రాలేదు"), gpsAgo: p("location", "లొకేషన్"),
  map: p("Map", "మ్యాప్"), notOwner: p("Only the Fingertip owner can see this page.", "ఈ పేజీ Fingertip యజమానికి మాత్రమే."),
};

/** "12 s ago" / "3 min ago" / "2 h ago". */
export function ago(iso: string | null, now: number): string {
  if (!iso) return "";
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return `${Math.round(s / 3600)} h ago`;
}
/** GPS counts as fresh for 3 minutes (dispatch_settings.gps_fresh_seconds = 180): only then can the driver be rung. */
export const gpsFresh = (iso: string | null, now: number) => !!iso && now - Date.parse(iso) < 180_000;

/** Ride state in plain words (Telugu / English) and a colour. */
export function rideState(r: Pick<LiveRide, "status" | "started_at" | "destination" | "cancel_reason">): { en: string; te: string; tone: "wait" | "go" | "done" | "bad" } {
  switch (r.status) {
    case "AWAITING_LOCATION": return r.destination
      ? { en: "Waiting for passenger's location", te: "ప్రయాణికుడి లొకేషన్ కోసం", tone: "wait" }
      : { en: "Waiting for passenger to pick a place", te: "చోటు ఎంచుకోవాలి", tone: "wait" };
    case "SEARCHING": return { en: "Ringing drivers", te: "డ్రైవర్లకు మోగుతోంది", tone: "wait" };
    case "CONFIRMED": return r.started_at
      ? { en: "Trip started", te: "ట్రిప్ ప్రారంభమైంది", tone: "go" }
      : { en: "Driver coming", te: "డ్రైవర్ వస్తున్నారు", tone: "go" };
    case "COMPLETED": return { en: "Trip done", te: "ట్రిప్ పూర్తి", tone: "done" };
    case "NO_AUTO": return { en: "No auto found", te: "ఆటో దొరకలేదు", tone: "bad" };
    case "CANCELLED": return { en: `Cancelled (${r.cancel_reason ?? "—"})`, te: `రద్దు (${r.cancel_reason ?? "—"})`, tone: "bad" };
    default: return { en: r.status, te: r.status, tone: "wait" };
  }
}
export const mapLink = (lat: number | null, lng: number | null) => lat == null || lng == null ? null : `https://www.google.com/maps?q=${lat},${lng}`;
export const phoneShow = (p: string) => (/^91\d{10}$/.test(p) ? `${p.slice(2, 7)} ${p.slice(7)}` : p);
