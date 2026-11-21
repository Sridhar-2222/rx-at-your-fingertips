import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Mic, Phone, Volume2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import {
  cleanPhone,
  cleanPlace,
  distanceKm,
  distanceText,
  inIndia,
  mapUrl,
  minutesAgo,
  roundCoord,
  waiting,
  type Trip,
} from "@/lib/transport-trips";

// Table added by migration 20261121060000 (not in generated types yet).
type Q = { data: unknown; error: { message: string } | null };
const db = () =>
  supabase.from("transport_trip_requests" as never) as unknown as {
    select: (c: string) => {
      order: (c: string, o: { ascending: boolean }) => { limit: (n: number) => Promise<Q> };
    };
    insert: (r: Record<string, unknown>) => Promise<Q>;
    update: (r: Record<string, unknown>) => { eq: (c: string, v: string) => Promise<Q> };
  };
const p = (en: string, te: string) => ({ en, te });
type Rec = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
function Recognizer(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
function say(text: string, te: boolean) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = te ? "te-IN" : "en-IN";
    u.rate = 0.85;
    speechSynthesis.speak(u);
  } catch {
    /* no voice */
  }
}
function here(): Promise<{ lat: number; lng: number }> {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) {
      no(new Error("no_gps"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (g) => ok({ lat: g.coords.latitude, lng: g.coords.longitude }),
      () => no(new Error("denied")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}
const big =
  "flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl px-4 text-xl font-bold";

/** Passenger: say the village → it shows big and can be played to the driver → share location → posted. */
export function TripVoice({ userId }: { userId: string }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const qc = useQueryClient();
  const [place, setPlace] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "listening" | "posting" | "posted">("idle");
  const [err, setErr] = useState<{ en: string; te: string } | null>(null);
  const rec = useRef<Rec | null>(null);
  useEffect(
    () => () => {
      rec.current?.stop();
      try {
        speechSynthesis.cancel();
      } catch {
        /* none */
      }
    },
    [],
  );
  function listen() {
    const R = Recognizer();
    setErr(null);
    if (!R) {
      setErr(
        p(
          "Voice is not available on this phone. Type the village.",
          "ఈ ఫోన్‌లో వాయిస్ లేదు. ఊరి పేరు టైప్ చేయండి.",
        ),
      );
      return;
    }
    const r = new R();
    rec.current = r;
    r.lang = te ? "te-IN" : "en-IN";
    r.interimResults = false;
    r.onresult = (e) => {
      const said = cleanPlace(e.results[0]?.[0]?.transcript ?? "");
      if (said) {
        setPlace(said);
        say(said, te);
      }
    };
    r.onend = () => setState((s) => (s === "listening" ? "idle" : s));
    r.onerror = () => {
      setState("idle");
      setErr(
        p(
          "Didn't hear. Tap the mic and say it again.",
          "వినిపించలేదు. మైక్ నొక్కి మళ్లీ చెప్పండి.",
        ),
      );
    };
    setState("listening");
    r.start();
  }
  async function post() {
    const to = cleanPlace(place);
    if (!to) {
      setErr(p("Say or type the village.", "ఊరి పేరు చెప్పండి లేదా టైప్ చేయండి."));
      return;
    }
    const ph = phone.trim() ? cleanPhone(phone) : null;
    if (phone.trim() && !ph) {
      setErr(p("Check the phone number.", "ఫోన్ నంబర్ చూడండి."));
      return;
    }
    setState("posting");
    setErr(null);
    let pos: { lat: number; lng: number };
    try {
      pos = await here();
    } catch {
      setState("idle");
      setErr(
        p(
          "Allow location to show autos where you are.",
          "మీరు ఎక్కడ ఉన్నారో ఆటోలకు చూపించడానికి లొకేషన్ అనుమతించండి.",
        ),
      );
      return;
    }
    if (!inIndia(pos.lat, pos.lng)) {
      setState("idle");
      setErr(
        p("Location not found. Try again outside.", "లొకేషన్ దొరకలేదు. బయట మళ్లీ ప్రయత్నించండి."),
      );
      return;
    }
    const { error } = await db().insert({
      user_id: userId,
      to_place: to,
      lat: roundCoord(pos.lat),
      lng: roundCoord(pos.lng),
      phone: ph,
    });
    if (error) {
      setState("idle");
      setErr(
        error.message.includes("too_many_open")
          ? p(
              "You already have 2 trips waiting. Cancel one first.",
              "మీకు ఇప్పటికే 2 ప్రయాణాలు ఉన్నాయి. ఒకటి రద్దు చేయండి.",
            )
          : p("Could not post. Check the internet.", "పోస్ట్ కాలేదు. ఇంటర్నెట్ చూడండి."),
      );
      return;
    }
    setState("posted");
    void qc.invalidateQueries({ queryKey: ["trips"] });
  }
  return (
    <div className="space-y-3 rounded-3xl bg-[#fff1df] p-4">
      <button
        type="button"
        onClick={listen}
        disabled={state === "listening"}
        className={`${big} bg-white text-[#9a5b12] shadow-sm`}
      >
        <Mic aria-hidden className="h-7 w-7" />
        {t(
          state === "listening"
            ? p("Listening…", "వింటున్నాను…")
            : p("Where to go? Say it", "ఎక్కడికి? చెప్పండి"),
        )}
      </button>
      <input
        value={place}
        onChange={(e) => setPlace(e.target.value)}
        aria-label={t(p("Village", "ఊరు"))}
        placeholder={t(p("Village", "ఊరు"))}
        className="min-h-16 w-full rounded-2xl border-2 border-[#f2d3a8] bg-white px-4 text-center text-3xl font-bold"
      />
      {cleanPlace(place) && (
        <button
          type="button"
          onClick={() => say(cleanPlace(place)!, te)}
          className={`${big} bg-white text-[#9a5b12]`}
        >
          <Volume2 aria-hidden className="h-6 w-6" />
          {t(p("Play for the driver", "డ్రైవర్‌కు వినిపించండి"))}
        </button>
      )}
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        inputMode="tel"
        aria-label={t(p("Phone (optional)", "ఫోన్ (ఐచ్ఛికం)"))}
        placeholder={t(p("Phone (optional)", "ఫోన్ (ఐచ్ఛికం)"))}
        className="min-h-12 w-full rounded-2xl border-2 border-[#f2d3a8] bg-white px-4 text-lg"
      />
      <button
        type="button"
        onClick={() => void post()}
        disabled={state === "posting"}
        className={`${big} bg-[#f08a24] text-white`}
      >
        <MapPin aria-hidden className="h-6 w-6" />
        {t(
          state === "posting"
            ? p("Finding you…", "మిమ్మల్ని వెతుకుతోంది…")
            : p("Show autos where I am", "నేను ఎక్కడ ఉన్నానో ఆటోలకు చూపించు"),
        )}
      </button>
      {state === "posted" && (
        <p role="status" className="text-center text-lg font-bold text-[#2f7a50]">
          {t(p("Done. Autos can see you for 2 hours.", "అయింది. 2 గంటలు ఆటోలు మిమ్మల్ని చూడగలవు."))}
        </p>
      )}
      {err && (
        <p role="alert" className="text-center font-semibold text-[#b4473b]">
          {t(err)}
        </p>
      )}
    </div>
  );
}

/** Driver (and passenger): who is waiting, nearest first. Own trips can be cancelled. */
export function TripsWaiting({ userId }: { userId: string }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const list = useQuery({
    queryKey: ["trips"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await db()
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as Trip[];
    },
  });
  useEffect(() => {
    here()
      .then(setMe)
      .catch(() => setMe(null));
  }, []);
  const rows = waiting(
    (list.data ?? []).map((r) => ({ ...r, lat: Number(r.lat), lng: Number(r.lng) })),
    me,
  );
  async function cancel(id: string) {
    await db().update({ status: "cancelled" }).eq("id", id);
    void list.refetch();
  }
  if (list.isPending) return <p className="py-2">…</p>;
  if (!rows.length)
    return (
      <p className="py-4 text-center text-lg text-muted-foreground">
        {t(p("Nobody waiting now", "ఇప్పుడు ఎవరూ వేచి లేరు"))}
      </p>
    );
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="rounded-2xl border bg-card p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="break-words text-2xl font-bold">→ {r.to_place}</p>
            <p className="shrink-0 text-right text-sm text-muted-foreground">
              {me ? distanceText(distanceKm(me, r), te) : ""}
              <br />
              {minutesAgo(r.created_at, Date.now(), te)}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => say(r.to_place, te)}
              aria-label={t(p("Hear", "వినండి"))}
              className="flex min-h-12 items-center justify-center rounded-xl bg-[#fff1df] text-[#9a5b12]"
            >
              <Volume2 aria-hidden className="h-6 w-6" />
            </button>
            <a
              href={mapUrl(r)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t(p("Map", "మ్యాప్"))}
              className="flex min-h-12 items-center justify-center rounded-xl bg-[#e6effb] text-[#36609e]"
            >
              <MapPin aria-hidden className="h-6 w-6" />
            </a>
            {r.user_id === userId ? (
              <button
                type="button"
                onClick={() => void cancel(r.id)}
                aria-label={t(p("Cancel", "రద్దు"))}
                className="flex min-h-12 items-center justify-center rounded-xl bg-[#fde8e6] text-[#b4473b]"
              >
                <X aria-hidden className="h-6 w-6" />
              </button>
            ) : r.phone ? (
              <a
                href={telHref(r.phone) ?? undefined}
                aria-label={t(p("Call", "కాల్"))}
                className="flex min-h-12 items-center justify-center rounded-xl bg-[#e7f4ec] text-[#2f7a50]"
              >
                <Phone aria-hidden className="h-6 w-6" />
              </a>
            ) : (
              <span />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
