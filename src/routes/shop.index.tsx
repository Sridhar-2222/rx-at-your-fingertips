// BharoSearch Shop home (owner, 25 Nov 2026): every open shop as a big tile; the admin (platform owner) also gets
// "New shop", owner-by-email, shop word and on/off. Data rules in supabase/AGENTS.md (bs_*).
import { AddToHome, useAppManifest } from "@/components/app-install";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cleanWord, errorText, names, template, TEMPLATES, validWord, type Kind } from "@/lib/bs-shop";

export const Route = createFileRoute("/shop/")({
  head: () => ({ meta: [{ title: "BharoSearch Shop" }, { name: "description", content: "Shops near you: catalogue, prices and one-tap requests." }] }),
  component: ShopHome,
});

const db = () => supabase as unknown as SupabaseClient;
export const SHOP_BRAND = { name: { en: "BharoSearch Shop", te: "భరోసెర్చ్ షాప్" }, to: "/shop" as const };
type Shop = { id: string; word: string; name: string; name_te: string | null; kind: string; area: string | null; active: boolean; owner_id: string | null };
const input = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg";
const bigBtn = "min-h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50";

function ShopHome() {
  useAppManifest("/apps/shop.webmanifest");
  const { t, lang } = useLang();
  const te = lang === "te";
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [uid, setUid] = useState<string | null>(null);

  async function load() {
    const { data } = await db().from("bs_shops").select("id,word,name,name_te,kind,area,active,owner_id").order("name");
    setShops((data as Shop[] | null) ?? []);
  }
  useEffect(() => {
    void load();
    void supabase.auth.getUser().then(async ({ data }) => {
      setUid(data.user?.id ?? null);
      if (data.user) { const r = await db().rpc("is_platform_owner"); setAdmin(r.data === true); }
    });
  }, []);

  const mine = shops?.filter((s) => uid && s.owner_id === uid) ?? [];
  return (
    <SiteShell brand={SHOP_BRAND}>
      <AddToHome />
      <main className="mx-auto max-w-xl space-y-5 p-4">
        <h1 className="text-2xl font-bold text-primary">{t({ en: "Shops", te: "షాపులు" })}</h1>
        {mine.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">{t({ en: "My shop", te: "నా షాప్" })}</h2>
            {mine.map((s) => (
              <Link key={s.id} to="/shop/$word" params={{ word: s.word }} search={{ tab: "edit" }} className="block rounded-2xl border-2 border-primary bg-card p-4 text-lg font-bold">
                ✏️ {names(s, te).main}
              </Link>
            ))}
          </section>
        )}
        {shops === null ? <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></p>
          : shops.filter((s) => s.active).length === 0 ? <p className="text-muted-foreground">{t({ en: "No shops yet.", te: "ఇంకా షాపులు లేవు." })}</p>
          : (
            <div className="grid grid-cols-2 gap-3">
              {shops.filter((s) => s.active).map((s) => {
                const tp = template(s.kind);
                return (
                  <Link key={s.id} to="/shop/$word" params={{ word: s.word }} className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-3xl border-2 border-primary/20 bg-card p-3 text-center shadow-sm active:scale-[0.98]">
                    <span className="text-3xl" aria-hidden>{tp.icon}</span>
                    <span className="text-base font-bold">{names(s, te).main}</span>
                    {names(s, te).other && <span className="text-xs font-semibold text-muted-foreground">{names(s, te).other}</span>}
                    <span className="text-xs text-muted-foreground">{te ? tp.name.te : tp.name.en}{s.area ? ` · ${s.area}` : ""}</span>
                  </Link>
                );
              })}
            </div>
          )}
        {admin && shops && <AdminPanel shops={shops} onChange={load} />}
        {!uid && <Link to="/auth" search={{ next: "/shop" }} className="block text-center text-primary underline">{t({ en: "Shop owner? Sign in", te: "షాప్ యజమానా? లాగిన్ అవ్వండి" })}</Link>}
      </main>
    </SiteShell>
  );
}

function AdminPanel({ shops, onChange }: { shops: Shop[]; onChange: () => Promise<void> }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [name, setName] = useState("");
  const [word, setWord] = useState("");
  const [kind, setKind] = useState<Kind>("matching");
  const [area, setArea] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [emails, setEmails] = useState<Record<string, string>>({});

  async function create() {
    const w = cleanWord(word || name);
    if (name.trim().length < 2) { setMsg(t({ en: "Enter the shop name.", te: "షాప్ పేరు రాయండి." })); return; }
    if (!validWord(w)) { setMsg(t({ en: "Shop word: 3 to 12 letters or numbers.", te: "షాప్ పదం: 3–12 అక్షరాలు." })); return; }
    setBusy(true);
    const r = await db().from("bs_shops").insert({ name: name.trim(), word: w, kind, area: area.trim() || null });
    setBusy(false);
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setName(""); setWord(""); setArea(""); setMsg(t({ en: `Created ✅ ${w}`, te: `తయారైంది ✅ ${w}` }));
    await onChange();
  }
  async function setOwner(s: Shop) {
    const e = (emails[s.id] ?? "").trim();
    if (!e.includes("@")) { setMsg(t({ en: "Enter the owner's sign-in email.", te: "యజమాని లాగిన్ ఈమెయిల్ రాయండి." })); return; }
    const r = await db().rpc("bs_set_owner", { p_shop: s.id, p_email: e });
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setMsg(r.data === "ok" ? t({ en: "Owner set ✅", te: "యజమాని సెట్ అయ్యారు ✅" }) : t({ en: "That email has not signed in to Rx Fingertip yet. Ask them to sign in once.", te: "ఈ ఈమెయిల్‌తో ఇంకా లాగిన్ కాలేదు. ఒకసారి లాగిన్ అవ్వమనండి." }));
    await onChange();
  }
  async function toggle(s: Shop) {
    const r = await db().from("bs_shops").update({ active: !s.active }).eq("id", s.id);
    if (r.error) setMsg(errorText(r.error.message, te)); else await onChange();
  }

  return (
    <section className="space-y-3 rounded-3xl border-2 border-primary/30 bg-secondary/40 p-4">
      <h2 className="text-lg font-bold">🛠️ {t({ en: "Admin", te: "అడ్మిన్" })}</h2>
      <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={t({ en: "Shop name", te: "షాప్ పేరు" })} />
      <input className={input} value={word} onChange={(e) => setWord(cleanWord(e.target.value))} placeholder={t({ en: "Shop word, e.g. LAKSHMI", te: "షాప్ పదం, ఉదా: LAKSHMI" })} />
      <input className={input} value={area} onChange={(e) => setArea(e.target.value)} placeholder={t({ en: "Area (optional)", te: "ఏరియా (ఐచ్ఛికం)" })} />
      <div className="grid grid-cols-2 gap-2">
        {TEMPLATES.map((tp) => (
          <button key={tp.kind} type="button" onClick={() => setKind(tp.kind)} className={`min-h-12 rounded-xl border-2 text-base ${kind === tp.kind ? "border-primary bg-primary/10 font-bold" : ""}`}>
            {tp.icon} {te ? tp.name.te : tp.name.en}
          </button>
        ))}
      </div>
      <button type="button" disabled={busy} onClick={create} className={bigBtn}>{t({ en: "➕ Create shop", te: "➕ షాప్ తయారు చేయండి" })}</button>
      {msg && <p className="text-base" role="status">{msg}</p>}
      <ul className="space-y-3">
        {shops.map((s) => (
          <li key={s.id} className="space-y-2 rounded-2xl border bg-card p-3">
            <p className="font-bold">{template(s.kind).icon} {s.name} · {s.word} {s.active ? "" : t({ en: "(off)", te: "(ఆఫ్)" })}</p>
            <p className="text-sm text-muted-foreground">{s.owner_id ? t({ en: "Owner set", te: "యజమాని ఉన్నారు" }) : t({ en: "No owner yet", te: "యజమాని లేరు" })}</p>
            <div className="flex gap-2">
              <input className={input} value={emails[s.id] ?? ""} onChange={(e) => setEmails({ ...emails, [s.id]: e.target.value })} placeholder={t({ en: "Owner's email", te: "యజమాని ఈమెయిల్" })} />
              <button type="button" onClick={() => setOwner(s)} className="min-h-12 rounded-xl border-2 border-primary px-3 font-semibold">{t({ en: "Set", te: "సెట్" })}</button>
            </div>
            <div className="flex gap-2">
              <Link to="/shop/$word" params={{ word: s.word }} search={{ tab: "edit" }} className="min-h-11 flex-1 rounded-xl border-2 px-3 py-2 text-center font-semibold">✏️ {t({ en: "Edit", te: "మార్చండి" })}</Link>
              <button type="button" onClick={() => toggle(s)} className="min-h-11 flex-1 rounded-xl border-2 font-semibold">{s.active ? t({ en: "Turn off", te: "ఆపండి" }) : t({ en: "Turn on", te: "ప్రారంభించండి" })}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
