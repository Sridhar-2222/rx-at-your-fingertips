// Fingertip Seva (owner, 23 Nov 2026): one person, one code, both roles. ▶ Start with just a name (no email or
// password; the phone keeps a key) → big code → 🙋 I need (service icon → available people → 📞 Call),
// 🛠 I offer (service icons, phone, area, 🟢 available), 🔎 Code (look someone up). Page-flip: menu, one job per page.
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import { shareText } from "@/lib/share-text";
import {
  cleanPhone, deviceKey, normalizeCode, readyToOffer, sevaError, sevaUi as u, serviceById, SERVICES, toggleOffer,
} from "@/lib/seva";

export const Route = createFileRoute("/seva")({
  head: () => ({ meta: [{ title: "Fingertip Seva" }, { name: "description", content: "Find and offer local services with a simple code." }] }),
  component: SevaPage,
});

const db = () => supabase as unknown as SupabaseClient;
const BRAND = { name: { en: "Fingertip Seva", te: "ఫింగర్‌టిప్ సేవ" }, to: "/seva" as const };
type Me = { code: string; name: string; phone: string | null; area: string | null; offers: string[]; available: boolean };
type Person = { code: string; name: string; area: string | null; phone: string | null; km?: number | null };
type Job = "menu" | "need" | "offer" | "code";
const tile = "flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl bg-card text-xl font-bold shadow-sm border-2 border-primary/20 active:scale-[0.98]";
const bigBtn = "min-h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50";
const input = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg";

function SevaPage() {
  const { t } = useLang();
  const [key] = useState(() => (typeof window === "undefined" ? "" : deviceKey()));
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState<Job>("menu");

  async function load() {
    if (!key) return;
    const { data } = await db().rpc("seva_me", { p_key: key });
    setMe(((data as Me[] | null) ?? [])[0] ?? null);
    setLoading(false);
  }
  useEffect(() => { void load(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SiteShell brand={BRAND}>
      <main className="mx-auto max-w-md space-y-4 px-4 py-5">
        {job !== "menu" && <button type="button" onClick={() => setJob("menu")} className="min-h-11 font-semibold text-primary">{t(u.back)}</button>}
        {loading ? <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden /></p>
          : !me ? <Start keyHex={key} onDone={load} />
          : job === "menu" ? <Menu me={me} go={setJob} />
          : job === "need" ? <Need />
          : job === "offer" ? <Offer keyHex={key} me={me} onSaved={load} />
          : <CodeLookup />}
      </main>
    </SiteShell>
  );
}

function Start({ keyHex, onDone }: { keyHex: string; onDone: () => Promise<void> }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    setBusy(true); setErr(null);
    const { error } = await db().rpc("seva_join", { p_key: keyHex, p_name: name.trim() });
    setBusy(false);
    if (error) { setErr(t(sevaError(error.message))); return; }
    await onDone();
  }
  return (
    <section className="space-y-4 pt-6 text-center">
      <h1 className="text-3xl font-bold text-primary">{t(u.title)}</h1>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t(u.yourName)} aria-label={t(u.yourName)} className={input + " text-center"} />
      <button type="button" disabled={busy || name.trim().length < 2} onClick={() => void go()} className={bigBtn + " min-h-20 text-2xl"}>{t(u.start)}</button>
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
    </section>
  );
}

function Menu({ me, go }: { me: Me; go: (j: Job) => void }) {
  const { t } = useLang();
  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-primary/10 p-4 text-center">
        <p className="text-sm font-semibold">{t(u.yourCode)}</p>
        <p className="text-4xl font-black tracking-wider text-primary">{me.code}</p>
        <p className="font-semibold">{me.name}{me.available ? " · 🟢" : ""}</p>
        <button type="button" onClick={() => void shareText(`${me.name} — Fingertip Seva ${me.code}\nhttps://rx-fingertip.lovable.app/seva`)} className="mt-2 min-h-11 font-semibold text-primary">{t(u.share)}</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => go("need")} className={tile}>{t(u.need)}</button>
        <button type="button" onClick={() => go("offer")} className={tile}>{t(u.offer)}</button>
      </div>
      <button type="button" onClick={() => go("code")} className={tile + " min-h-16 w-full"}>{t(u.findCode)}</button>
    </section>
  );
}

function here(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { timeout: 8000 });
  });
}

function PeopleList({ people }: { people: Person[] }) {
  const { t } = useLang();
  if (!people.length) return <p className="text-center font-semibold">{t(u.none)}</p>;
  return (
    <ul className="space-y-2">
      {people.map((p) => (
        <li key={p.code} className="flex items-center justify-between gap-2 rounded-2xl border-2 bg-card p-3">
          <span className="min-w-0">
            <b className="block text-lg">{p.name}</b>
            <span className="text-sm">{p.code}{p.area ? ` · ${p.area}` : ""}{p.km != null ? ` · ${p.km} ${t(u.km)}` : ""}</span>
          </span>
          {p.phone && <a href={telHref(p.phone)} className="flex min-h-12 shrink-0 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(u.call)}</a>}
        </li>
      ))}
    </ul>
  );
}

function Need() {
  const { t, lang } = useLang();
  const [svc, setSvc] = useState<string | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [busy, setBusy] = useState(false);
  async function find(id: string, near = false) {
    setSvc(id); setBusy(true); setPeople(null);
    const pos = near ? await here() : null;
    const { data } = await db().rpc("seva_find", { p_service: id, p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
    setPeople((data as Person[] | null) ?? []);
    setBusy(false);
  }
  if (!svc) return (
    <div className="grid grid-cols-3 gap-3">
      {SERVICES.map((s) => (
        <button key={s.id} type="button" onClick={() => void find(s.id)} className={tile + " min-h-24 text-base"}>
          <span className="text-4xl" aria-hidden>{s.icon}</span>{lang === "te" ? s.te : s.en}
        </button>
      ))}
    </div>
  );
  const s = serviceById(svc);
  return (
    <section className="space-y-3">
      <h2 className="text-center text-2xl font-bold">{s?.icon} {s ? (lang === "te" ? s.te : s.en) : ""}</h2>
      <button type="button" onClick={() => void find(svc, true)} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{t(u.useLocation)}</button>
      {busy ? <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden /></p> : people && <PeopleList people={people} />}
    </section>
  );
}

function Offer({ keyHex, me, onSaved }: { keyHex: string; me: Me; onSaved: () => Promise<void> }) {
  const { t, lang } = useLang();
  const [offers, setOffers] = useState<string[]>(me.offers ?? []);
  const [phone, setPhone] = useState(me.phone ?? "");
  const [area, setArea] = useState(me.area ?? "");
  const [available, setAvailable] = useState(me.available);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const can = readyToOffer(offers, phone);
  async function save() {
    setBusy(true); setMsg(null);
    const pos = available ? await here() : null;
    const { error } = await db().rpc("seva_update", {
      p_key: keyHex, p_offers: offers, p_phone: cleanPhone(phone), p_area: area.trim(), p_available: available && can,
      p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null,
    });
    setBusy(false);
    if (error) { setMsg({ text: t(sevaError(error.message)), bad: true }); return; }
    setMsg({ text: t(u.saved), bad: false });
    await onSaved();
  }
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {SERVICES.map((s) => {
          const on = offers.includes(s.id);
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => setOffers(toggleOffer(offers, s.id))}
              className={`flex min-h-20 flex-col items-center justify-center rounded-2xl border-2 text-sm font-bold ${on ? "border-primary bg-primary/15" : "border-input bg-card"}`}>
              <span className="text-3xl" aria-hidden>{s.icon}</span>{lang === "te" ? s.te : s.en}
            </button>
          );
        })}
      </div>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} placeholder={t(u.phone)} aria-label={t(u.phone)} className={input} />
      <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={60} placeholder={t(u.area)} aria-label={t(u.area)} className={input} />
      <label className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border-2 bg-card px-4 text-lg font-bold">
        {t(u.available)}
        <input type="checkbox" checked={available} disabled={!can} onChange={(e) => setAvailable(e.target.checked)} className="h-7 w-7" />
      </label>
      {available && <p role="status" className="text-sm">{t(u.phoneShown)}</p>}
      <button type="button" disabled={busy} onClick={() => void save()} className={bigBtn}>{busy ? "…" : t(u.save)}</button>
      {msg && <p role="status" className={`font-semibold ${msg.bad ? "text-destructive" : "text-primary"}`}>{msg.text}</p>}
    </section>
  );
}

function CodeLookup() {
  const { t, lang } = useLang();
  const [raw, setRaw] = useState("");
  const [res, setRes] = useState<(Person & { offers: string[]; available: boolean }) | null | undefined>(undefined);
  async function look() {
    const code = normalizeCode(raw);
    if (!code) { setRes(null); return; }
    const { data } = await db().rpc("seva_lookup", { p_code: code });
    setRes(((data as (Person & { offers: string[]; available: boolean })[] | null) ?? [])[0] ?? null);
  }
  return (
    <section className="space-y-3">
      <input value={raw} onChange={(e) => setRaw(e.target.value)} inputMode="numeric" placeholder="KNR-1234" aria-label={t(u.findCode)} className={input + " text-center text-2xl tracking-wider"} />
      <button type="button" disabled={!raw.trim()} onClick={() => void look()} className={bigBtn}>{t(u.findCode)}</button>
      {res === null && <p className="text-center font-semibold">{t(u.notFound)}</p>}
      {res && (
        <div className="space-y-2">
          <PeopleList people={[res]} />
          <p className="text-center text-2xl" aria-label="services">{res.offers.map((o) => serviceById(o)?.icon).join(" ")} {res.available ? "🟢" : ""}</p>
          <p className="text-center text-sm">{res.offers.map((o) => { const s = serviceById(o); return s ? (lang === "te" ? s.te : s.en) : o; }).join(" · ")}</p>
        </div>
      )}
    </section>
  );
}
