// Fingertip Seva, generic (owner, 23 Nov 2026). One person, one code (KNR-1234), any role. Kinds (Services, Jobs,
// Rent, Transport… from seva_catalog) → "I am" side A or B → item → people on the other side (📞 Call) + ➕ list me.
// 👤 Me: phone + area (needed to be listed) and my listings. 🔎 Code: look someone up. No sign-in (phone key).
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
  cleanPhone, deviceKey, listingLabel, normalizeCode, other, parseCatalog, sevaError, sevaUi as u,
  type Side, type SevaItem, type SevaKind,
} from "@/lib/seva";

export const Route = createFileRoute("/seva")({
  head: () => ({ meta: [{ title: "Fingertip Seva" }, { name: "description", content: "Find work, workers, services, rent and transport with a simple code." }] }),
  component: SevaPage,
});

const db = () => supabase as unknown as SupabaseClient;
const BRAND = { name: { en: "Fingertip Seva", te: "ఫింగర్‌టిప్ సేవ" }, to: "/seva" as const };
type Me = { code: string; name: string; phone: string | null; area: string | null };
type Person = { code: string; name: string; area: string | null; phone: string | null; km?: number | null };
type Listing = { kind: string; item: string; side: Side };
type View =
  | { v: "menu" } | { v: "me" } | { v: "code" }
  | { v: "kind"; kind: string } | { v: "items"; kind: string; side: Side } | { v: "item"; kind: string; side: Side; item: string };

const tile = "flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl border-2 border-primary/20 bg-card p-2 text-center text-base font-bold shadow-sm active:scale-[0.98]";
const bigBtn = "min-h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50";
const input = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg";
const spin = <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden /></p>;

function SevaPage() {
  const { t } = useLang();
  const [key] = useState(() => (typeof window === "undefined" ? "" : deviceKey()));
  const [me, setMe] = useState<Me | null>(null);
  const [kinds, setKinds] = useState<SevaKind[]>([]);
  const [mine, setMine] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>({ v: "menu" });

  async function load() {
    if (!key) return;
    const [m, c, l] = await Promise.all([
      db().rpc("seva_me", { p_key: key }), db().rpc("seva_catalog"), db().rpc("seva_my_listings", { p_key: key }),
    ]);
    setMe(((m.data as Me[] | null) ?? [])[0] ?? null);
    setKinds(parseCatalog(c.data));
    setMine((l.data as Listing[] | null) ?? []);
    setLoading(false);
  }
  useEffect(() => { void load(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const back = (): View => view.v === "item" ? { v: "items", kind: view.kind, side: view.side } : view.v === "items" ? { v: "kind", kind: view.kind } : { v: "menu" };
  const kind = "kind" in view ? kinds.find((k) => k.id === view.kind) : undefined;

  return (
    <SiteShell brand={BRAND}>
      <main className="mx-auto max-w-md space-y-4 px-4 py-5">
        {view.v !== "menu" && me && <button type="button" onClick={() => setView(back())} className="min-h-11 font-semibold text-primary">{t(u.back)}</button>}
        {loading ? spin
          : !me ? <Start keyHex={key} onDone={load} />
          : view.v === "menu" ? <Menu me={me} kinds={kinds} go={setView} />
          : view.v === "me" ? <MePage keyHex={key} me={me} kinds={kinds} mine={mine} onSaved={load} />
          : view.v === "code" ? <CodeLookup kinds={kinds} />
          : !kind ? null
          : view.v === "kind" ? <ChooseSide kind={kind} go={(side) => setView({ v: "items", kind: kind.id, side })} />
          : view.v === "items" ? <ChooseItem kind={kind} side={view.side} mine={mine} keyHex={key} me={me} onChanged={load}
              goMe={() => setView({ v: "me" })} go={(item) => setView({ v: "item", kind: kind.id, side: view.side, item })} />
          : <ItemPage keyHex={key} me={me} kind={kind} side={view.side} itemId={view.item} mine={mine} onChanged={load} goMe={() => setView({ v: "me" })} />}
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
      <p className="text-6xl" aria-hidden>🤝</p>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t(u.yourName)} aria-label={t(u.yourName)} className={input + " text-center"} />
      <button type="button" disabled={busy || name.trim().length < 2} onClick={() => void go()} className={bigBtn + " min-h-20 text-2xl"}>{t(u.start)}</button>
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
    </section>
  );
}

function Menu({ me, kinds, go }: { me: Me; kinds: SevaKind[]; go: (v: View) => void }) {
  const { t, lang } = useLang();
  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-primary/10 p-4 text-center">
        <p className="text-sm font-semibold">{t(u.yourCode)}</p>
        <p className="text-4xl font-black tracking-wider text-primary">{me.code}</p>
        <p className="font-semibold">{me.name}</p>
        <button type="button" onClick={() => void shareText(`${me.name} — Fingertip Seva ${me.code}\nhttps://rx-fingertip.lovable.app/seva`)} className="mt-2 min-h-11 font-semibold text-primary">{t(u.share)}</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {kinds.map((k) => (
          <button key={k.id} type="button" onClick={() => go({ v: "kind", kind: k.id })} className={tile + " min-h-28 text-xl"}>
            <span className="text-4xl" aria-hidden>{k.icon}</span>{lang === "te" ? k.te : k.en}
          </button>
        ))}
        <button type="button" onClick={() => go({ v: "me" })} className={tile}>{t(u.me)}</button>
        <button type="button" onClick={() => go({ v: "code" })} className={tile}>{t(u.findCode)}</button>
      </div>
    </section>
  );
}

function sideText(k: SevaKind, s: Side, te: boolean) { return s === "a" ? (te ? k.a_te : k.a_en) : (te ? k.b_te : k.b_en); }

function ChooseSide({ kind, go }: { kind: SevaKind; go: (s: Side) => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  return (
    <section className="space-y-3">
      <h1 className="text-center text-2xl font-bold">{kind.icon} {te ? kind.te : kind.en}</h1>
      <p className="text-center font-semibold">{t(u.iAm)}</p>
      {(["a", "b"] as Side[]).map((s) => (
        <button key={s} type="button" onClick={() => go(s)} className={bigBtn + " min-h-20 text-xl"}>{sideText(kind, s, te)}</button>
      ))}
    </section>
  );
}

function ChooseItem({ kind, side, mine, go, keyHex, me, onChanged, goMe }: {
  kind: SevaKind; side: Side; mine: Listing[]; go: (item: string) => void; keyHex: string; me: Me; onChanged: () => Promise<void>; goMe: () => void;
}) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function addOwn() {
    if (!me.phone) { goMe(); return; }
    setBusy(true); setErr(null);
    const { data, error } = await db().rpc("seva_add_item", { p_key: keyHex, p_kind: kind.id, p_label: label.trim(), p_side: side });
    setBusy(false);
    if (error || typeof data !== "string") { setErr(t(sevaError(error?.message))); return; }
    await onChanged();
    go(data);
  }
  return (
    <section className="space-y-3">
      <h1 className="text-center text-xl font-bold">{kind.icon} {sideText(kind, side, te)}</h1>
      <div className="grid grid-cols-3 gap-3">
        {kind.items.map((i) => {
          const on = mine.some((m) => m.kind === kind.id && m.item === i.id && m.side === side);
          return (
            <button key={i.id} type="button" onClick={() => go(i.id)} className={tile + (on ? " border-primary bg-primary/15" : "")}>
              <span className="text-4xl" aria-hidden>{i.icon}</span>{te ? i.te : i.en}{on ? " ✅" : ""}
            </button>
          );
        })}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={tile + " border-dashed"}>{t(u.addOwn)}</button>
      </div>
      {open && (
        <div className="space-y-2">
          <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder={t(u.ownPlaceholder)} aria-label={t(u.addOwn)} className={input} />
          <button type="button" disabled={busy || label.trim().length < 2} onClick={() => void addOwn()} className={bigBtn}>{busy ? "…" : `${t(u.add)} · ${sideText(kind, side, te)}`}</button>
          {!me.phone && <p role="status" className="text-sm">{t(u.phoneShown)}</p>}
          {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
        </div>
      )}
    </section>
  );
}

function here(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { timeout: 8000 });
  });
}

function PeopleList({ people, meCode }: { people: Person[]; meCode?: string }) {
  const { t } = useLang();
  const list = people.filter((p) => p.code !== meCode);
  if (!list.length) return <p className="text-center font-semibold">{t(u.none)}</p>;
  return (
    <ul className="space-y-2">
      {list.map((p) => {
        const tel = telHref(p.phone);
        return (
          <li key={p.code} className="flex items-center justify-between gap-2 rounded-2xl border-2 bg-card p-3">
            <span className="min-w-0">
              <b className="block text-lg">{p.name}</b>
              <span className="text-sm">{p.code}{p.area ? ` · ${p.area}` : ""}{p.km != null ? ` · ${p.km} ${t(u.km)}` : ""}</span>
            </span>
            {tel && <a href={tel} className="flex min-h-12 shrink-0 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(u.call)}</a>}
          </li>
        );
      })}
    </ul>
  );
}

function ItemPage({ keyHex, me, kind, side, itemId, mine, onChanged, goMe }: {
  keyHex: string; me: Me; kind: SevaKind; side: Side; itemId: string; mine: Listing[]; onChanged: () => Promise<void>; goMe: () => void;
}) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const item: SevaItem | undefined = kind.items.find((i) => i.id === itemId);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const listed = mine.some((m) => m.kind === kind.id && m.item === itemId && m.side === side);

  async function find(near = false) {
    setPeople(null);
    const pos = near ? await here() : null;
    const { data } = await db().rpc("seva_people", { p_kind: kind.id, p_item: itemId, p_side: other(side), p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
    setPeople((data as Person[] | null) ?? []);
  }
  useEffect(() => { void find(); }, [kind.id, itemId, side]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggle() {
    if (!listed && !me.phone) { goMe(); return; }
    setBusy(true); setErr(null);
    const { error } = await db().rpc("seva_listing_set", { p_key: keyHex, p_kind: kind.id, p_item: itemId, p_side: side, p_on: !listed });
    setBusy(false);
    if (error) { setErr(t(sevaError(error.message))); return; }
    await onChanged();
  }

  return (
    <section className="space-y-3">
      <h1 className="text-center text-2xl font-bold">{item?.icon} {item ? (te ? item.te : item.en) : itemId}</h1>
      <p className="text-center text-sm font-semibold">{sideText(kind, other(side), te)}</p>
      <button type="button" onClick={() => void find(true)} className="min-h-12 w-full rounded-xl border-2 border-primary font-bold text-primary">{t(u.useLocation)}</button>
      {people === null ? spin : <PeopleList people={people} meCode={me.code} />}
      <button type="button" disabled={busy} onClick={() => void toggle()}
        className={`min-h-14 w-full rounded-2xl border-2 border-primary text-lg font-bold text-primary ${listed ? "bg-primary/15" : "bg-card"}`}>
        {listed ? t(u.listed) : `${t(u.listMe)} · ${sideText(kind, side, te)}`}
      </button>
      {!me.phone && !listed && <p role="status" className="text-center text-sm">{t(u.phoneShown)}</p>}
      {err && <p role="alert" className="font-semibold text-destructive">{err}</p>}
    </section>
  );
}

function MePage({ keyHex, me, kinds, mine, onSaved }: { keyHex: string; me: Me; kinds: SevaKind[]; mine: Listing[]; onSaved: () => Promise<void> }) {
  const { t, lang } = useLang();
  const [phone, setPhone] = useState(me.phone ?? "");
  const [area, setArea] = useState(me.area ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  async function save() {
    const cleaned = phone.trim() ? cleanPhone(phone) : null;
    if (phone.trim() && !cleaned) { setMsg({ text: t(u.phone), bad: true }); return; }
    setBusy(true); setMsg(null);
    const pos = await here();
    const { error } = await db().rpc("seva_profile", { p_key: keyHex, p_phone: cleaned, p_area: area.trim(), p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
    setBusy(false);
    if (error) { setMsg({ text: t(sevaError(error.message)), bad: true }); return; }
    setMsg({ text: t(u.saved), bad: false });
    await onSaved();
  }
  async function remove(l: Listing) {
    await db().rpc("seva_listing_set", { p_key: keyHex, p_kind: l.kind, p_item: l.item, p_side: l.side, p_on: false });
    await onSaved();
  }
  return (
    <section className="space-y-3">
      <p className="text-center text-3xl font-black text-primary">{me.code}</p>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} placeholder={t(u.phone)} aria-label={t(u.phone)} className={input} />
      <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={60} placeholder={t(u.area)} aria-label={t(u.area)} className={input} />
      <p className="text-sm">{t(u.phoneShown)}</p>
      <button type="button" disabled={busy} onClick={() => void save()} className={bigBtn}>{busy ? "…" : t(u.save)}</button>
      {msg && <p role="status" className={`font-semibold ${msg.bad ? "text-destructive" : "text-primary"}`}>{msg.text}</p>}
      {mine.length > 0 && (
        <div className="space-y-2 pt-2">
          <h2 className="font-bold">{t(u.myListings)}</h2>
          {mine.map((l) => (
            <div key={`${l.kind}:${l.item}:${l.side}`} className="flex items-center justify-between gap-2 rounded-xl border-2 bg-card p-2">
              <span className="text-sm font-semibold">{listingLabel(`${l.kind}:${l.item}:${l.side}`, kinds, lang === "te")}</span>
              <button type="button" aria-label="Remove" onClick={() => void remove(l)} className="min-h-11 min-w-11 rounded-lg border-2 text-lg">✕</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function CodeLookup({ kinds }: { kinds: SevaKind[] }) {
  const { t, lang } = useLang();
  const [raw, setRaw] = useState("");
  const [res, setRes] = useState<(Person & { offers: string[] }) | null | undefined>(undefined);
  async function look() {
    const code = normalizeCode(raw);
    if (!code) { setRes(null); return; }
    const { data } = await db().rpc("seva_lookup", { p_code: code });
    setRes(((data as (Person & { offers: string[] })[] | null) ?? [])[0] ?? null);
  }
  return (
    <section className="space-y-3">
      <input value={raw} onChange={(e) => setRaw(e.target.value)} inputMode="numeric" placeholder="KNR-1234" aria-label={t(u.findCode)} className={input + " text-center text-2xl tracking-wider"} />
      <button type="button" disabled={!raw.trim()} onClick={() => void look()} className={bigBtn}>{t(u.findCode)}</button>
      {res === null && <p className="text-center font-semibold">{t(u.notFound)}</p>}
      {res && (
        <div className="space-y-2">
          <PeopleList people={[res]} />
          {res.offers.map((o) => <p key={o} className="text-center text-sm font-semibold">{listingLabel(o, kinds, lang === "te")}</p>)}
        </div>
      )}
    </section>
  );
}
