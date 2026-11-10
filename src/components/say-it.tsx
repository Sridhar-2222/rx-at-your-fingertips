import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { CommandRunner, useTeamCommands } from "@/components/team-commands";
import { matchCommand, tcUi, type TeamCommand } from "@/lib/team-commands";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, FolderOpen, ImagePlus, MapPin, Mic, Phone, Search, Send, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { compressImage, DOCUMENT } from "@/lib/image-compress";
import { normalizeUpload, normalizeUploadsAsync } from "@/lib/document-upload";
import { savePrescriptionAndShare } from "@/lib/rx-share";
import { mUi, vaultFileOk } from "@/lib/modules";
import { daysLabel, SHARE_DAYS, type ShareDays } from "@/lib/vault-share";
import {
  addressSubject,
  geminiUrl,
  fill,
  googleUrl,
  justdialUrl,
  mapsUrl,
  saveTown,
  savedTown,
  PLACE_NAME,
  sayUi as u,
  understand,
  type SayShop,
  type Understood,
} from "@/lib/say-it";

type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
/** Reads a short line aloud in the app language (guidance). Silently skipped where the phone has no voice. */
function speak(text: string, lang: string) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const m = new SpeechSynthesisUtterance(text);
    m.lang = lang === "te" ? "te-IN" : "en-IN";
    s.speak(m);
  } catch {
    /* no voice on this phone */
  }
}

const btn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-bold disabled:opacity-50";
const chip = (on: boolean) =>
  `min-h-11 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary"}`;

/** One window for every role: speak, type or (patients) add a prescription photo; the app does the rest. */
export function SayIt({ kind, businessId }: { kind: string; businessId?: string }) {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const patient = kind === "patient";
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState<{ en: string; te: string } | null>(null);
  const [plan, setPlan] = useState<Understood | null>(null);
  const [shop, setShop] = useState<SayShop | null>(null);
  const [days, setDays] = useState<ShareDays>(3);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const teamCmds = useTeamCommands(businessId);
  const [cmdRun, setCmdRun] = useState<{ cmd: TeamCommand; details: string } | null>(null);
  const [town, setTown] = useState("");
  useEffect(() => {
    setTown(savedTown());
  }, []);
  const rec = useRef<Recognition | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const fromPhone = useRef<HTMLInputElement>(null);
  // Gallery = accept image/*: phones then open the photo gallery, where WhatsApp photos are (owner, 8 Nov 2026).
  const gallery = useRef<HTMLInputElement>(null);

  const shops = useQuery({
    queryKey: ["patient-shops"],
    enabled: patient,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_shops");
      if (error) throw error;
      return data ?? [];
    },
  });
  const active: SayShop[] = (shops.data ?? [])
    .filter((s) => s.status === "active")
    .map((s) => ({ business_id: s.business_id, shop_name: s.shop_name }));

  useEffect(
    () => () => {
      const r = rec.current;
      if (r) {
        r.onresult = null;
        r.onerror = null;
        r.onend = null;
        r.stop();
      }
    },
    [],
  );

  const askUrl = (to: "justdial" | "gemini" | "google", q: string) =>
    to === "justdial"
      ? justdialUrl(addressSubject(q), town)
      : to === "gemini"
        ? geminiUrl(q)
        : googleUrl(q);
  const siteName = (to: "justdial" | "gemini" | "google") =>
    t(to === "justdial" ? u.justdial : to === "gemini" ? u.gemini : u.google);

  /** fromTap: typed + Go (a tap) may open a new tab; after speaking phones block new tabs, so the same tab is used. */
  function run(said: string, fromTap = false) {
    const clean = said.trim();
    if (!clean) return;
    setHeard(clean);
    setDone(null);
    setMsg(null);
    // The team's own commands come first ("7-day diet plan for diabetes", "check all 10 products in Telugu").
    const custom = matchCommand(clean, teamCmds.data ?? []);
    if (custom) {
      setPlan(null);
      setCmdRun(custom);
      speak(custom.cmd.name, lang);
      return;
    }
    setCmdRun(null);
    const what = understand(clean, kind, active);
    setPlan(what);
    if (what.t === "send_rx" || what.t === "order") setShop(what.shop);
    if (what.t === "open") {
      speak(fill(t(u.opening), { page: t(what.title) }), lang);
      void navigate({ to: what.to as never, search: what.search as never });
    } else if (what.t === "diet") {
      void navigate({
        to: "/diet-plan" as never,
        search: { c: what.condition ?? undefined } as never,
      });
    } else if (what.t === "join") {
      void navigate({ to: "/join/$code" as never, params: { code: what.code } as never });
    } else if (what.t === "ask" && what.text) {
      // Master search: go straight to the right site (Justdial / Gemini / Google). Back returns to the app.
      speak(fill(t(u.sendingTo), { site: siteName(what.to) }), lang);
      const url = askUrl(what.to, what.text);
      if (fromTap) window.open(url, "_blank", "noopener,noreferrer");
      else window.setTimeout(() => window.location.assign(url), 900);
    } else if (what.t === "emergency") speak(t(u.emergency), lang);
    else if (what.t === "near") speak(fill(t(u.near), { place: t(PLACE_NAME[what.place]) }), lang);
    else if (what.t === "send_rx")
      speak(
        what.shop
          ? fill(t(u.sendRxQ), { shop: what.shop.shop_name, days: t(daysLabel[days]) })
          : t(u.pickShop),
        lang,
      );
    else if (what.t === "order")
      speak(what.shop ? fill(t(u.orderQ), { shop: what.shop.shop_name }) : t(u.pickShop), lang);
  }

  function listen() {
    const R = getRecognition();
    if (!R) {
      setMsg(u.noVoice);
      return;
    }
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new R();
    r.lang = lang === "te" ? "te-IN" : "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setText(said);
      run(said);
    };
    r.onerror = () => setMsg(u.voiceFailed);
    r.onend = () => setListening(false);
    rec.current = r;
    setMsg(null);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      setMsg(u.voiceFailed);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(text, true);
  }

  async function pickPhoto(f: File | undefined) {
    if (!f) return;
    // WhatsApp/Downloads files often have no type: read it from the file itself.
    const file = (await normalizeUploadsAsync([f]))[0] ?? normalizeUpload(f);
    if (!vaultFileOk(file)) {
      setMsg(u.badFile);
      return;
    }
    setPhoto(file);
    setDone(null);
    // A photo on its own means "send this prescription"; the shop is said or picked next.
    if (!plan || plan.t !== "send_rx") {
      setPlan({ t: "send_rx", shop: active.length === 1 ? active[0]! : null });
      setShop(active.length === 1 ? active[0]! : null);
    }
    speak(t(u.photoReady), lang);
  }

  async function sendRx() {
    if (!shop || !photo || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      await savePrescriptionAndShare(photo, shop.business_id, days, t(mUi.prescription));
      const ok = fill(t(u.rxSent), { shop: shop.shop_name });
      setDone(ok);
      speak(ok, lang);
      setPhoto(null);
      setPlan(null);
      void qc.invalidateQueries({ queryKey: ["my-record-shares"] });
    } catch {
      setMsg(u.failed);
    } finally {
      setBusy(false);
    }
  }

  async function sendOrder() {
    if (!shop || busy || plan?.t !== "order") return;
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await supabase.rpc("submit_preorder", {
        p_business: shop.business_id,
        p_request: crypto.randomUUID(),
        p_note: "",
        p_items: plan.items,
      });
      if (error) throw error;
      const ok = fill(t(u.orderSent), { shop: shop.shop_name });
      setDone(ok);
      speak(ok, lang);
      setPlan(null);
    } catch {
      setMsg(u.failed);
    } finally {
      setBusy(false);
    }
  }

  const shopPicker = (
    <div className="space-y-2">
      {active.length === 0 ? (
        <p>
          {t(u.noShops)}{" "}
          <a href="/my-shops" className="font-semibold text-primary underline">
            {t(u.myShops)}
          </a>
        </p>
      ) : (
        <>
          {!shop && <p className="font-semibold">{t(u.pickShop)}</p>}
          <div className="flex flex-wrap gap-2">
            {active.map((s) => (
              <button
                key={s.business_id}
                type="button"
                onClick={() => setShop(s)}
                className={chip(shop?.business_id === s.business_id)}
              >
                {s.shop_name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <section
      className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4"
      aria-label={t(u.title)}
    >
      <h2 className="text-xl font-bold text-primary">{t(u.title)}</h2>
      <p className="text-sm text-muted-foreground">
        {t(patient ? u.hintPatient : kind === "visitor" ? u.hintVisitor : u.hintBusiness)}
      </p>
      <div className={`grid gap-2 ${patient ? "grid-cols-3" : "grid-cols-1"}`}>
        <button
          type="button"
          onClick={listen}
          style={patient ? { gridColumn: "1 / -1" } : undefined}
          aria-pressed={listening}
          className={`${btn} min-h-16 text-lg ${listening ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
        >
          <Mic aria-hidden className="h-6 w-6" /> {t(listening ? u.listening : u.speak)}
        </button>
        {patient && (
          <>
            <button
              type="button"
              onClick={() => camera.current?.click()}
              className={`${btn} min-h-14 border-2 border-primary text-primary`}
            >
              <Camera aria-hidden className="h-6 w-6" /> {t(u.camera)}
            </button>
            <button
              type="button"
              onClick={() => gallery.current?.click()}
              className={`${btn} min-h-14 border-2 border-primary text-primary`}
            >
              <ImagePlus aria-hidden className="h-6 w-6" /> {t(u.gallery)}
            </button>
            <button
              type="button"
              onClick={() => fromPhone.current?.click()}
              className={`${btn} min-h-14 border-2 border-primary text-primary`}
            >
              <FolderOpen aria-hidden className="h-6 w-6" /> {t(u.fromPhone)}
            </button>
          </>
        )}
      </div>
      {patient && (
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label={t(u.photo)}
          onChange={(e) => {
            void pickPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      )}
      {patient && (
        <input
          ref={gallery}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={t(u.gallery)}
          onChange={(e) => {
            void pickPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      )}
      {patient && (
        <input
          ref={fromPhone}
          type="file"
          className="sr-only"
          aria-label={t(u.fromPhone)}
          onChange={(e) => {
            void pickPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      )}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(u.typeHere)}
          aria-label={t(u.typeHere)}
          maxLength={200}
          className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-3"
        />
        <button type="submit" className={`${btn} bg-accent text-accent-foreground`}>
          {t(u.go)}
        </button>
      </form>
      {(teamCmds.data?.length ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {teamCmds.data!.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setPlan(null);
                setCmdRun({ cmd: c, details: "" });
              }}
              className="min-h-11 rounded-full border-2 border-primary px-3 text-sm font-semibold text-primary"
            >
              {c.needs_photos ? "📷 " : "▶ "}
              {c.name}
            </button>
          ))}
        </div>
      )}
      {businessId && (
        <Link
          to="/commands"
          search={{ run: undefined }}
          className="inline-block text-sm font-semibold text-primary underline"
        >
          ⚙ {t(tcUi.title)}
        </Link>
      )}
      {cmdRun && (
        <CommandRunner
          key={cmdRun.cmd.id + cmdRun.details}
          cmd={cmdRun.cmd}
          initialDetails={cmdRun.details}
        />
      )}
      {heard && (
        <p className="text-sm">
          <span className="text-muted-foreground">{t(u.heard)}</span> “{heard}”
        </p>
      )}

      {plan && (
        <div className="space-y-3 rounded-xl border-2 border-accent bg-accent/10 p-3">
          {plan.t === "emergency" && (
            <>
              <p className="text-lg font-bold">{t(u.emergency)}</p>
              <a
                href="tel:108"
                className={`${btn} w-full bg-destructive text-destructive-foreground`}
              >
                <Phone aria-hidden className="h-5 w-5" /> {t(u.call108)}
              </a>
            </>
          )}
          {plan.t === "near" && (
            <>
              <p className="font-semibold">
                {fill(t(u.near), { place: t(PLACE_NAME[plan.place]) })}
              </p>
              <a
                href={mapsUrl(plan.place)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btn} w-full bg-primary text-primary-foreground`}
              >
                <MapPin aria-hidden className="h-5 w-5" /> {t(u.openMap)}
              </a>
              <a
                href={justdialUrl(PLACE_NAME[plan.place].en, town)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btn} w-full border-2 border-primary text-primary`}
              >
                {t(u.justdial)} · {town}
              </a>
            </>
          )}
          {plan.t === "open" && (
            <p className="font-semibold">{fill(t(u.opening), { page: t(plan.title) })}</p>
          )}
          {plan.t === "ask" && plan.text && (
            <>
              <p className="font-semibold">{fill(t(u.sendingTo), { site: siteName(plan.to) })}</p>
              <a
                href={askUrl(plan.to, plan.text)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btn} w-full bg-primary text-primary-foreground`}
              >
                <Search aria-hidden className="h-5 w-5" /> {siteName(plan.to)}
                {plan.to === "justdial" ? ` · ${town}` : ""}
              </a>
              <div className="grid grid-cols-2 gap-2">
                {(["justdial", "gemini", "google"] as const)
                  .filter((to) => to !== plan.to)
                  .map((to) => (
                    <a
                      key={to}
                      href={askUrl(to, plan.text)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${btn} border-2 border-primary text-sm text-primary`}
                    >
                      {siteName(to)}
                    </a>
                  ))}
              </div>
            </>
          )}
          {plan.t === "send_rx" && (
            <>
              {shopPicker}
              {shop && (
                <p className="font-semibold">
                  {fill(t(u.sendRxQ), { shop: shop.shop_name, days: t(daysLabel[days]) })}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {SHARE_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={chip(days === d)}
                  >
                    {t(daysLabel[d])}
                  </button>
                ))}
              </div>
              {photo ? (
                <p className="text-sm">📷 {photo.name || t(u.photo)}</p>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold">{t(u.needPhoto)}</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => camera.current?.click()}
                      className={`${btn} border-2 border-primary text-primary`}
                    >
                      <Camera aria-hidden className="h-5 w-5" /> {t(u.camera)}
                    </button>
                    <button
                      type="button"
                      onClick={() => gallery.current?.click()}
                      className={`${btn} border-2 border-primary text-primary`}
                    >
                      <ImagePlus aria-hidden className="h-5 w-5" /> {t(u.gallery)}
                    </button>
                    <button
                      type="button"
                      onClick={() => fromPhone.current?.click()}
                      className={`${btn} border-2 border-primary text-primary`}
                    >
                      <FolderOpen aria-hidden className="h-5 w-5" /> {t(u.fromPhone)}
                    </button>
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">{t(u.rxConsent)}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!shop || !photo || busy}
                  onClick={() => void sendRx()}
                  className={`${btn} bg-primary text-primary-foreground`}
                >
                  <Send aria-hidden className="h-5 w-5" /> {t(busy ? u.sending : u.send)}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPlan(null);
                    setPhoto(null);
                  }}
                  className={`${btn} border-2`}
                >
                  <X aria-hidden className="h-5 w-5" /> {t(u.cancel)}
                </button>
              </div>
            </>
          )}
          {plan.t === "order" && (
            <>
              <ul className="list-inside list-disc">
                {plan.items.map((i, k) => (
                  <li key={k}>
                    <b>{i.name}</b> × {i.qty}
                  </li>
                ))}
              </ul>
              {shopPicker}
              {shop && (
                <p className="font-semibold">{fill(t(u.orderQ), { shop: shop.shop_name })}</p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!shop || busy}
                  onClick={() => void sendOrder()}
                  className={`${btn} bg-primary text-primary-foreground`}
                >
                  <Send aria-hidden className="h-5 w-5" /> {t(busy ? u.sending : u.send)}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPlan(null)}
                  className={`${btn} border-2`}
                >
                  <X aria-hidden className="h-5 w-5" /> {t(u.cancel)}
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {plan && (plan.t === "near" || plan.t === "ask") && (
        <label className="block text-sm font-semibold">
          {t(u.town)}
          <input
            value={town}
            onChange={(e) => {
              setTown(e.target.value);
              saveTown(e.target.value);
            }}
            maxLength={40}
            className="mt-1 min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3"
          />
        </label>
      )}
      {done && (
        <p role="status" className="rounded-lg bg-secondary p-3 font-semibold">
          {done}
        </p>
      )}
      {msg && (
        <p role="alert" className="font-semibold text-destructive">
          {t(msg)}
        </p>
      )}
      <p className="text-xs text-muted-foreground">{t(u.privacy)}</p>
    </section>
  );
}

