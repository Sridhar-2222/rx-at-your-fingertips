// One BharoSearch shop (owner, 25 Nov 2026). Tabs: Catalogue (everyone) · My requests (signed-in customer) ·
// Edit and Requests (shop owner or admin). Products: photo (bs-photos/<shop id>/...), name, price, section from the
// shop's template, colour/fabric/note. Medicines are refused per product (here and in the database).
import { useAppManifest } from "@/components/app-install";
import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Loader2, Phone } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { CREDIT, detailLines, errorText, FIELD_LABEL, forward, looksLikeMedicine, names, parseCustomerSpeech, parseProductSpeech, priceText, productUrl, rupees, rupeesToPaise, shareText, shopUrl, template, waShop, type Field } from "@/lib/bs-shop";
import { OnlineAsk, useListen } from "@/components/speech-input";

type Tab = "catalogue" | "mine" | "edit" | "requests" | "customers";
export const Route = createFileRoute("/shop/$word")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; p?: string } => {
    const t = s["tab"];
    const p = typeof s["p"] === "string" && /^[0-9a-f-]{36}$/i.test(s["p"]) ? s["p"] : undefined;
    return { ...(t === "mine" || t === "edit" || t === "requests" || t === "catalogue" || t === "customers" ? { tab: t } : {}), ...(p ? { p } : {}) };
  },
  head: () => ({ meta: [{ title: "BharoSearch Shop" }] }),
  component: ShopPage,
});

const db = () => supabase as unknown as SupabaseClient;
const BRAND = { name: { en: "BharoSearch Shop", te: "భరోసెర్చ్ షాప్" }, to: "/shop" as const };
type Shop = { id: string; word: string; name: string; name_te: string | null; about: string | null; kind: string; area: string | null; owner_id: string | null; owner_phone: string | null; active: boolean };
type Product = { id: string; section: string; name: string; name_te: string | null; price_paise: number | null; colour: string | null; fabric: string | null; size: string | null; brand: string | null; unit: string | null; note: string | null; photo_path: string | null; active: boolean };
const P_COLS = "id,section,name,name_te,price_paise,colour,fabric,size,brand,unit,note,photo_path,active";
type Req = { id: string; product_id: string | null; customer_name: string | null; phone: string | null; note: string | null; status: string; created_at: string };
const input = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg";
const bigBtn = "min-h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50";
const photoUrl = (path: string | null) => path ? supabase.storage.from("bs-photos").getPublicUrl(path).data.publicUrl : null;

function ShopPage() {
  useAppManifest("/apps/shop.webmanifest");
  const { word } = Route.useParams();
  const search = Route.useSearch();
  const { t, lang } = useLang();
  const te = lang === "te";
  const [shop, setShop] = useState<Shop | null | undefined>(undefined);
  const [products, setProducts] = useState<Product[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState<Tab>(search.tab ?? "catalogue");

  async function load() {
    const s = await db().from("bs_shops").select("id,word,name,name_te,about,kind,area,owner_id,owner_phone,active").eq("word", word.toUpperCase()).maybeSingle();
    setShop((s.data as Shop | null) ?? null);
    if (s.data) {
      const p = await db().from("bs_products").select(P_COLS).eq("shop_id", (s.data as Shop).id).order("created_at", { ascending: false });
      setProducts((p.data as Product[] | null) ?? []);
    }
  }
  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      setUid(data.user?.id ?? null);
      if (data.user) { const r = await db().rpc("is_platform_owner"); setAdmin(r.data === true); }
      await load();
    });
  }, [word]); // eslint-disable-line react-hooks/exhaustive-deps

  if (shop === undefined) return <SiteShell brand={BRAND}><p className="flex justify-center p-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></p></SiteShell>;
  if (shop === null) return (
    <SiteShell brand={BRAND}><main className="mx-auto max-w-xl p-6 text-center">
      <p className="text-lg">{t({ en: "Shop not found.", te: "షాప్ కనబడలేదు." })}</p>
      <Link to="/shop" className="mt-4 inline-block text-primary underline">{t({ en: "All shops", te: "అన్ని షాపులు" })}</Link>
    </main></SiteShell>
  );

  const tp = template(shop.kind);
  const canEdit = admin || (!!uid && shop.owner_id === uid);
  const tabs: [Tab, { en: string; te: string }][] = [
    ["catalogue", { en: "🛍️ Catalogue", te: "🛍️ కేటలాగ్" }],
    ...(uid ? [["mine", { en: "📝 My requests", te: "📝 నా అభ్యర్థనలు" }] as [Tab, { en: string; te: string }]] : []),
    ...(canEdit ? [["edit", { en: "✏️ Edit", te: "✏️ మార్చండి" }], ["requests", { en: "📞 Requests", te: "📞 అభ్యర్థనలు" }], ["customers", { en: "👥 Customers", te: "👥 కస్టమర్లు" }]] as [Tab, { en: string; te: string }][] : []),
  ];
  return (
    <SiteShell brand={BRAND}>
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <ShopHeader shop={shop} />
        {tabs.length > 1 && (
          <div className="grid grid-cols-2 gap-2">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`min-h-12 rounded-xl border-2 text-base ${tab === id ? "border-primary bg-primary/10 font-bold" : ""}`}>{t(label)}</button>
            ))}
          </div>
        )}
        {tab === "catalogue" && <Catalogue shop={shop} products={products.filter((p) => p.active)} uid={uid} openId={search.p} />}
        {tab === "mine" && uid && <MyRequests shop={shop} products={products} />}
        {tab === "edit" && canEdit && <Edit shop={shop} products={products} onChange={load} />}
        {tab === "requests" && canEdit && <ShopRequests shop={shop} products={products} />}
        {tab === "customers" && canEdit && <Customers shop={shop} />}
        <a href={waShop(shop.word)} className="block text-center text-sm text-primary underline">{t({ en: "Open on WhatsApp", te: "వాట్సాప్‌లో తెరవండి" })}</a>
        <Link to="/shop" className="block pb-2 text-center text-xs text-muted-foreground">— {t(CREDIT)}</Link>
      </main>
    </SiteShell>
  );
}

function Catalogue({ shop, products, uid, openId }: { shop: Shop; products: Product[]; uid: string | null; openId?: string | undefined }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const tp = template(shop.kind);
  const sections = useMemo(() => {
    const fromTemplate = tp.sections.map((s) => s.en);
    const extra = products.map((p) => p.section).filter((s) => !fromTemplate.includes(s));
    return [...fromTemplate, ...new Set(extra)].filter((s) => products.some((p) => p.section === s));
  }, [products, tp]);
  const [section, setSection] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Product | null>(null);
  // A forwarded product link (?p=<id>) opens that product once the catalogue has loaded.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (opened || !openId) return;
    const hit = products.find((p) => p.id === openId);
    if (hit) { setOpen(hit); setOpened(true); }
  }, [products, openId, opened]);
  const label = (s: string) => { const m = tp.sections.find((x) => x.en === s); return m ? (te ? m.te : m.en) : s; };
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1).map((w) => (w.length > 4 ? w.replace(/(es|s)$/, "") : w));
  const shown = products.filter((p) => (!section || p.section === section)
    && words.every((w) => [p.name, p.name_te, p.section, p.colour, p.fabric, p.size, p.brand, p.unit, p.note].join(" ").toLowerCase().includes(w)));

  if (open) return <ProductView shop={shop} product={open} uid={uid} onBack={() => setOpen(null)} />;
  if (products.length === 0) return <p className="text-center text-muted-foreground">{t({ en: "No products yet.", te: "ఇంకా వస్తువులు లేవు." })}</p>;
  return (
    <section className="space-y-3">
      <SpeakButton label={t({ en: "🎤 Say what you want, e.g. silk saree Venkatagiri", te: "🎤 కావలసింది చెప్పండి, ఉదా: వెంకటగిరి పట్టు చీర" })} onHeard={(h) => setQ(h)} />
      <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "🔎 Search name, colour, size, brand", te: "🔎 పేరు, రంగు, సైజు, బ్రాండ్ వెతకండి" })} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setSection(null)} className={`min-h-11 rounded-full border-2 px-4 ${section === null ? "border-primary bg-primary/10 font-bold" : ""}`}>{t({ en: "All", te: "అన్నీ" })}</button>
        {sections.map((s) => (
          <button key={s} type="button" onClick={() => setSection(s)} className={`min-h-11 rounded-full border-2 px-4 ${section === s ? "border-primary bg-primary/10 font-bold" : ""}`}>{label(s)}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {shown.map((p) => (
          <button key={p.id} type="button" onClick={() => setOpen(p)} className="overflow-hidden rounded-2xl border bg-card text-left shadow-sm active:scale-[0.98]">
            {photoUrl(p.photo_path) ? <img src={photoUrl(p.photo_path)!} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              : <div className="grid aspect-square w-full place-items-center bg-secondary text-4xl" aria-hidden>{tp.icon}</div>}
            <div className="p-2">
              <p className="font-semibold leading-tight">{names(p, te).main}</p>
              {names(p, te).other && <div className="text-xs leading-tight text-muted-foreground">{names(p, te).other}</div>}
              <p className="text-primary">{priceText(p.price_paise, p.unit)}</p>
              {detailLines(p, tp.fields.filter((f) => f !== "unit" && f !== "note"), te)[0] && <div className="text-xs text-muted-foreground">{detailLines(p, tp.fields.filter((f) => f !== "unit" && f !== "note"), te)[0]}</div>}
              <div className="mt-1 truncate text-[11px] text-muted-foreground">🏪 {names(shop, te).main}</div>
            </div>
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="text-center text-muted-foreground">{t({ en: "Nothing matches.", te: "ఏదీ సరిపోలలేదు." })}</p>}
    </section>
  );
}

function ProductView({ shop, product: p, uid, onBack }: { shop: Shop; product: Product; uid: string | null; onBack: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  async function send() {
    if (!/^[0-9+ -]{6,20}$/.test(phone.trim())) { setMsg(t({ en: "Enter your phone number so the shop can call you.", te: "షాప్ కాల్ చేయడానికి మీ ఫోన్ నంబర్ రాయండి." })); return; }
    const r = await db().from("bs_requests").insert({ shop_id: shop.id, product_id: p.id, customer_name: name.trim() || null, phone: phone.trim(), note: note.trim() || null });
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setSent(true);
  }
  return (
    <section className="space-y-3">
      <button type="button" onClick={onBack} className="min-h-11 font-semibold text-primary">← {t({ en: "Back", te: "వెనక్కి" })}</button>
      <div className="text-sm font-semibold text-muted-foreground">🏪 {names(shop, te).main}{shop.area ? ` · ${shop.area}` : ""}</div>
      {photoUrl(p.photo_path) && <img src={photoUrl(p.photo_path)!} alt="" className="w-full rounded-2xl" />}
      <h2 className="text-xl font-bold">{names(p, te).main}</h2>
      {names(p, te).other && <div className="-mt-2 text-base text-muted-foreground">{names(p, te).other}</div>}
      <p className="text-2xl text-primary">{priceText(p.price_paise, p.unit)}</p>
      {detailLines(p, template(shop.kind).fields, te).length > 0 && (
        <ul className="space-y-1 rounded-2xl bg-secondary/60 p-3 text-base">
          {detailLines(p, template(shop.kind).fields, te).map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
      <ShareButton text={() => shareText(shop, productUrl(window.location.origin, shop.word, p.id), te, p)} title={p.name}
        label={t({ en: "📤 Forward this product", te: "📤 ఈ వస్తువు పంపండి" })} />
      {sent ? <p className="rounded-2xl bg-secondary p-4 text-lg">✅ {t({ en: "Request sent. The shop will call you.", te: "అభ్యర్థన పంపాము. షాప్ మీకు కాల్ చేస్తుంది." })}</p>
        : !uid ? <Link to="/auth" search={{ next: `/shop/${shop.word}` }} className={`${bigBtn} grid place-items-center`}>{t({ en: "Sign in to say “I want this”", te: "“నాకు ఇది కావాలి” చెప్పడానికి లాగిన్ అవ్వండి" })}</Link>
        : (
          <div className="space-y-2">
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={t({ en: "Your name", te: "మీ పేరు" })} />
            <input className={input} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t({ en: "Your phone", te: "మీ ఫోన్" })} />
            <input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t({ en: "Note (size, colour…)", te: "గమనిక (సైజు, రంగు…)" })} />
            <button type="button" onClick={send} className={bigBtn}>🙋 {t({ en: "I want this", te: "నాకు ఇది కావాలి" })}</button>
            {msg && <p role="alert">{msg}</p>}
          </div>
        )}
    </section>
  );
}

function MyRequests({ shop, products }: { shop: Shop; products: Product[] }) {
  const { t } = useLang();
  const [rows, setRows] = useState<Req[] | null>(null);
  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      const r = await db().from("bs_requests").select("id,product_id,customer_name,phone,note,status,created_at").eq("shop_id", shop.id).eq("customer_id", data.user?.id ?? "").order("created_at", { ascending: false });
      setRows((r.data as Req[] | null) ?? []);
    });
  }, [shop.id]);
  return <RequestList rows={rows} products={products} empty={t({ en: "You have not asked for anything yet.", te: "మీరు ఇంకా ఏదీ అడగలేదు." })} />;
}

function ShopRequests({ shop, products }: { shop: Shop; products: Product[] }) {
  const { t } = useLang();
  const [rows, setRows] = useState<Req[] | null>(null);
  async function load() {
    const r = await db().from("bs_requests").select("id,product_id,customer_name,phone,note,status,created_at").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(200);
    setRows((r.data as Req[] | null) ?? []);
  }
  useEffect(() => { void load(); }, [shop.id]); // eslint-disable-line react-hooks/exhaustive-deps
  async function mark(id: string, status: string) { await db().from("bs_requests").update({ status }).eq("id", id); await load(); }
  return <RequestList rows={rows} products={products} owner onMark={mark} empty={t({ en: "No requests yet.", te: "ఇంకా అభ్యర్థనలు లేవు." })} />;
}

function RequestList({ rows, products, owner, onMark, empty }: { rows: Req[] | null; products: Product[]; owner?: boolean; onMark?: (id: string, s: string) => void; empty: string }) {
  const { t } = useLang();
  const status: Record<string, { en: string; te: string }> = {
    new: { en: "New", te: "కొత్తది" }, called: { en: "Called", te: "కాల్ చేశారు" }, done: { en: "Done", te: "పూర్తి" }, cancelled: { en: "Cancelled", te: "రద్దు" },
  };
  if (rows === null) return <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></p>;
  if (rows.length === 0) return <p className="text-center text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const p = products.find((x) => x.id === r.product_id);
        return (
          <li key={r.id} className="space-y-1 rounded-2xl border bg-card p-3">
            <p className="font-bold">{p?.name ?? t({ en: "Product removed", te: "వస్తువు తీసేశారు" })} {p ? rupees(p.price_paise) : ""}</p>
            <p className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · {t(status[r.status] ?? status["new"]!)}</p>
            {owner && <p className="text-base">{r.customer_name ?? ""} {r.note ? `· ${r.note}` : ""}</p>}
            {owner && r.phone && (
              <div className="flex gap-2 pt-1">
                <a href={`tel:${r.phone}`} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground"><Phone className="h-4 w-4" /> {r.phone}</a>
                <button type="button" onClick={() => onMark?.(r.id, "called")} className="min-h-11 flex-1 rounded-xl border-2 font-semibold">{t(status["called"]!)}</button>
                <button type="button" onClick={() => onMark?.(r.id, "done")} className="min-h-11 flex-1 rounded-xl border-2 font-semibold">{t(status["done"]!)}</button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Edit({ shop, products, onChange }: { shop: Shop; products: Product[]; onChange: () => Promise<void> }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const tp = template(shop.kind);
  const blank = { id: "", section: tp.sections[0]!.en, name: "", name_te: "", price: "", colour: "", fabric: "", size: "", brand: "", unit: "", note: "", photo_path: null as string | null };
  const [f, setF] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [newSection, setNewSection] = useState("");
  const ownSections = [...new Set([...products.map((p) => p.section), f.section])].filter((x) => !tp.sections.some((s) => s.en === x));
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  function pick(e: React.ChangeEvent<HTMLInputElement>) { const x = e.target.files?.[0]; if (x) setFile(x); e.target.value = ""; }
  function editOf(p: Product) {
    setF({ id: p.id, section: p.section, name: p.name, name_te: p.name_te ?? "", price: p.price_paise == null ? "" : String(p.price_paise / 100), colour: p.colour ?? "", fabric: p.fabric ?? "", size: p.size ?? "", brand: p.brand ?? "", unit: p.unit ?? "", note: p.note ?? "", photo_path: p.photo_path });
    setFile(null); setMsg(""); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function save() {
    const price = rupeesToPaise(f.price);
    if (f.name.trim().length < 2) { setMsg(t({ en: "Enter the product name.", te: "వస్తువు పేరు రాయండి." })); return; }
    if (Number.isNaN(price)) { setMsg(t({ en: "Price should be a number, like 4800.", te: "ధర సంఖ్యగా ఉండాలి, ఉదా: 4800." })); return; }
    if (f.name_te.trim() && f.name_te.trim().length < 2) { setMsg(t({ en: "Telugu name is too short.", te: "తెలుగు పేరు చాలా చిన్నది." })); return; }
    if (looksLikeMedicine(f.name, f.name_te, f.section, f.note, f.fabric, f.colour, f.size, f.brand, f.unit)) { setMsg(errorText("medicine_not_allowed", te)); return; }
    setBusy(true);
    let photo_path = f.photo_path;
    if (file) {
      const small = await compressImage(file, { ...PHOTO, maxSide: 1000 });
      const path = `${shop.id}/${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from("bs-photos").upload(path, small, { contentType: small.type || "image/jpeg" });
      if (up.error) { setBusy(false); setMsg(errorText(up.error.message, te)); return; }
      photo_path = path;
    }
    const opt = (v: string) => v.trim() || null;
    const row = { shop_id: shop.id, section: f.section, name: f.name.trim(), name_te: opt(f.name_te), price_paise: price, colour: opt(f.colour), fabric: opt(f.fabric), size: opt(f.size), brand: opt(f.brand), unit: opt(f.unit), note: opt(f.note), photo_path };
    const r = f.id ? await db().from("bs_products").update(row).eq("id", f.id) : await db().from("bs_products").insert(row);
    setBusy(false);
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setF({ ...blank, section: f.section }); setFile(null);
    setMsg(t({ en: "Saved ✅", te: "సేవ్ అయింది ✅" }));
    await onChange();
  }
  async function toggle(p: Product) { await db().from("bs_products").update({ active: !p.active }).eq("id", p.id); await onChange(); }
  async function remove(p: Product) {
    if (!window.confirm(t({ en: `Remove “${p.name}”?`, te: `“${p.name}” తీసేయాలా?` }))) return;
    await db().from("bs_products").delete().eq("id", p.id);
    if (p.photo_path) await supabase.storage.from("bs-photos").remove([p.photo_path]);
    await onChange();
  }
  const preview = file ? URL.createObjectURL(file) : photoUrl(f.photo_path);

  return (
    <section className="space-y-4">
      <ShopDetails shop={shop} onChange={onChange} />
      <div className="space-y-3 rounded-3xl border-2 border-primary/30 bg-card p-4">
        <h2 className="text-lg font-bold">{f.id ? t({ en: "✏️ Change product", te: "✏️ వస్తువు మార్చండి" }) : t({ en: "➕ Add product", te: "➕ వస్తువు చేర్చండి" })}</h2>
        {preview && <img src={preview} alt="" className="max-h-64 w-full rounded-2xl object-cover" />}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => camRef.current?.click()} className="min-h-14 rounded-2xl border-2 border-primary text-lg font-bold">📷 {t({ en: "Camera", te: "కెమెరా" })}</button>
          <button type="button" onClick={() => galRef.current?.click()} className="min-h-14 rounded-2xl border-2 border-primary text-lg font-bold">🖼️ {t({ en: "Gallery", te: "గ్యాలరీ" })}</button>
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
        <input ref={galRef} type="file" accept="image/*" hidden onChange={pick} />
        <div className="flex flex-wrap gap-2">
          {tp.sections.map((s) => (
            <button key={s.en} type="button" onClick={() => setF({ ...f, section: s.en })} className={`min-h-11 rounded-full border-2 px-4 ${f.section === s.en ? "border-primary bg-primary/10 font-bold" : ""}`}>{te ? s.te : s.en}</button>
          ))}
          {ownSections.map((s) => (
            <button key={s} type="button" onClick={() => setF({ ...f, section: s })} className={`min-h-11 rounded-full border-2 px-4 ${f.section === s ? "border-primary bg-primary/10 font-bold" : ""}`}>{s}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className={input} value={newSection} onChange={(e) => setNewSection(e.target.value.slice(0, 40))} placeholder={t({ en: "＋ New section (own name)", te: "＋ కొత్త విభాగం (మీ పేరు)" })} />
          <button type="button" onClick={() => { const n = newSection.trim(); if (n) { setF({ ...f, section: n }); setNewSection(""); } }} className="min-h-12 rounded-xl border-2 border-primary px-3 font-semibold">{t({ en: "Use", te: "వాడండి" })}</button>
        </div>
        <SpeakButton label={t({ en: "🎤 Say name and price", te: "🎤 పేరు, ధర చెప్పండి" })} onHeard={(h) => { const r = parseProductSpeech(h); setF((x) => ({ ...x, name: r.name || x.name, price: r.price || x.price })); }} />
        <input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.slice(0, 80) })} placeholder={t({ en: "Name in English, e.g. Red silk blouse piece", te: "ఇంగ్లీష్ పేరు, ఉదా: Red silk blouse piece" })} />
        <input className={input} value={f.name_te} onChange={(e) => setF({ ...f, name_te: e.target.value.slice(0, 80) })} placeholder={t({ en: "Name in Telugu (optional), e.g. ఎరుపు పట్టు బ్లౌజ్ పీస్", te: "తెలుగు పేరు (ఐచ్ఛికం), ఉదా: ఎరుపు పట్టు బ్లౌజ్ పీస్" })} />
        <input className={input} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder={t({ en: "Price ₹", te: "ధర ₹" })} />
        {tp.fields.map((k: Field) => (
          <input key={k} className={input} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.slice(0, FIELD_LABEL[k].max) })} placeholder={t(FIELD_LABEL[k].hint)} />
        ))}
        <button type="button" disabled={busy} onClick={save} className={bigBtn}>{busy ? "…" : t({ en: "Save", te: "సేవ్" })}</button>
        {f.id && <button type="button" onClick={() => { setF(blank); setFile(null); }} className="min-h-11 w-full font-semibold text-primary">{t({ en: "Cancel change", te: "మార్పు రద్దు" })}</button>}
        {msg && <p className="text-base" role="status">{msg}</p>}
      </div>
      <h2 className="text-lg font-bold">{t({ en: `My products (${products.length})`, te: `నా వస్తువులు (${products.length})` })}</h2>
      <ul className="space-y-2">
        {products.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border bg-card p-2">
            {photoUrl(p.photo_path) ? <img src={photoUrl(p.photo_path)!} alt="" className="h-16 w-16 rounded-xl object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-xl bg-secondary text-2xl" aria-hidden>{tp.icon}</span>}
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{names(p, te).main}</p>
              {names(p, te).other && <div className="text-xs text-muted-foreground">{names(p, te).other}</div>}
              <p className="text-sm text-muted-foreground">{priceText(p.price_paise, p.unit)} {p.active ? "" : t({ en: "· hidden", te: "· దాచారు" })}</p>
            </div>
            <div className="flex flex-col gap-1">
              <button type="button" onClick={() => editOf(p)} className="min-h-9 rounded-lg border px-2 text-sm">✏️</button>
              <button type="button" onClick={() => toggle(p)} className="min-h-9 rounded-lg border px-2 text-sm">{p.active ? "🙈" : "👁️"}</button>
              <button type="button" onClick={() => remove(p)} className="min-h-9 rounded-lg border px-2 text-sm">🗑️</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SpeakButton({ label, onHeard }: { label: string; onHeard: (s: string) => void }) {
  const { lang, t } = useLang();
  const v = useListen(lang === "te" ? "te" : "en", onHeard);
  return (
    <div className="space-y-1">
      <button type="button" onClick={() => (v.listening ? v.stop() : v.listen())} className={`min-h-14 w-full rounded-2xl border-2 border-primary text-lg font-bold ${v.listening ? "animate-pulse bg-primary/15" : ""}`}>
        {v.listening ? t({ en: "Listening… tap to stop", te: "వింటున్నాను… ఆపడానికి నొక్కండి" }) : label}
      </button>
      <OnlineAsk v={v} />
    </div>
  );
}

type Cust = { id: string; name: string; age: number | null; place: string | null; phone: string | null; note: string | null };
function Customers({ shop }: { shop: Shop }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const blank = { id: "", name: "", age: "", place: "", phone: "", note: "" };
  const [f, setF] = useState(blank);
  const [rows, setRows] = useState<Cust[] | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  async function load() {
    const r = await db().from("bs_customers").select("id,name,age,place,phone,note").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(1000);
    setRows((r.data as Cust[] | null) ?? []);
  }
  useEffect(() => { void load(); }, [shop.id]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    const age = f.age.trim() ? Number(f.age) : null;
    if (!f.name.trim()) { setMsg(t({ en: "Say or type the name.", te: "పేరు చెప్పండి లేదా రాయండి." })); return; }
    if (age != null && !(age >= 1 && age <= 120)) { setMsg(t({ en: "Age should be 1 to 120.", te: "వయసు 1–120 మధ్య ఉండాలి." })); return; }
    if (f.phone.trim() && !/^[0-9+ -]{6,20}$/.test(f.phone.trim())) { setMsg(t({ en: "Check the phone number.", te: "ఫోన్ నంబర్ చూడండి." })); return; }
    const row = { shop_id: shop.id, name: f.name.trim(), age, place: f.place.trim() || null, phone: f.phone.trim() || null, note: f.note.trim() || null };
    const r = f.id ? await db().from("bs_customers").update(row).eq("id", f.id) : await db().from("bs_customers").insert(row);
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setF(blank); setMsg(t({ en: "Saved ✅", te: "సేవ్ అయింది ✅" })); await load();
  }
  async function remove(c: Cust) {
    if (!window.confirm(t({ en: `Remove ${c.name}?`, te: `${c.name} తీసేయాలా?` }))) return;
    await db().from("bs_customers").delete().eq("id", c.id); await load();
  }
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = (rows ?? []).filter((c) => words.every((w) => [c.name, c.place, c.phone, c.note, c.age].join(" ").toLowerCase().includes(w)));
  return (
    <section className="space-y-4">
      <div className="space-y-3 rounded-3xl border-2 border-primary/30 bg-card p-4">
        <h2 className="text-lg font-bold">{f.id ? t({ en: "✏️ Change customer", te: "✏️ కస్టమర్ మార్చండి" }) : t({ en: "➕ Add customer", te: "➕ కస్టమర్ చేర్చండి" })}</h2>
        <SpeakButton label={t({ en: "🎤 Say: name, age, place, phone", te: "🎤 చెప్పండి: పేరు, వయసు, ఊరు, ఫోన్" })} onHeard={(h) => { const r = parseCustomerSpeech(h); setF((x) => ({ ...x, name: r.name || x.name, age: r.age || x.age, place: r.place || x.place, phone: r.phone || x.phone })); }} />
        <input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t({ en: "Name", te: "పేరు" })} />
        <div className="grid grid-cols-2 gap-2">
          <input className={input} inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value.replace(/\D/g, "").slice(0, 3) })} placeholder={t({ en: "Age", te: "వయసు" })} />
          <input className={input} value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder={t({ en: "Place", te: "ఊరు" })} />
        </div>
        <input className={input} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder={t({ en: "Phone", te: "ఫోన్" })} />
        <input className={input} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={t({ en: "Note (likes, size…)", te: "గమనిక (ఇష్టాలు, సైజు…)" })} />
        <button type="button" onClick={save} className={bigBtn}>{t({ en: "Save", te: "సేవ్" })}</button>
        {msg && <p role="status">{msg}</p>}
      </div>
      <SpeakButton label={t({ en: "🎤 Search by voice", te: "🎤 మాటతో వెతకండి" })} onHeard={(h) => setQ(h)} />
      <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ en: "🔎 Search name, place, phone", te: "🔎 పేరు, ఊరు, ఫోన్ వెతకండి" })} />
      {rows === null ? <p className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></p> : (
        <ul className="space-y-2">
          <li className="text-sm text-muted-foreground">{t({ en: `${shown.length} of ${rows.length}`, te: `${rows.length} లో ${shown.length}` })}</li>
          {shown.map((c) => (
            <li key={c.id} className="space-y-1 rounded-2xl border bg-card p-3">
              <p className="font-bold">{c.name}{c.age ? `, ${c.age}` : ""}{c.place ? ` · ${c.place}` : ""}</p>
              {c.note && <p className="text-sm text-muted-foreground">{c.note}</p>}
              <div className="flex gap-2">
                {c.phone && <a href={`tel:${c.phone}`} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-primary font-bold text-primary-foreground"><Phone className="h-4 w-4" /> {c.phone}</a>}
                <button type="button" onClick={() => { setF({ id: c.id, name: c.name, age: c.age ? String(c.age) : "", place: c.place ?? "", phone: c.phone ?? "", note: c.note ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="min-h-11 rounded-xl border-2 px-3">✏️</button>
                <button type="button" onClick={() => remove(c)} className="min-h-11 rounded-xl border-2 px-3">🗑️</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Shop name in both languages, area, about line, Call and Forward — on every tab, so customers always know whose catalogue it is. */
function ShopHeader({ shop }: { shop: Shop }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const tp = template(shop.kind);
  const n = names(shop, te);
  return (
    <header className="space-y-2 text-center">
      <p className="text-4xl" aria-hidden>{tp.icon}</p>
      <h1 className="text-2xl font-bold text-primary">{n.main}</h1>
      {n.other && <div className="-mt-1 text-base font-semibold text-muted-foreground">{n.other}</div>}
      <div className="text-sm text-muted-foreground">{shop.about?.trim() || (te ? tp.welcome.te : tp.welcome.en)}{shop.area ? ` · ${shop.area}` : ""}</div>
      <div className="grid grid-cols-2 gap-2">
        {shop.owner_phone
          ? <a href={`tel:${shop.owner_phone}`} className="flex min-h-12 items-center justify-center gap-1 rounded-xl border-2 border-primary font-bold"><Phone className="h-4 w-4" /> {t({ en: "Call shop", te: "షాప్‌కు కాల్" })}</a>
          : <a href={waShop(shop.word)} className="flex min-h-12 items-center justify-center rounded-xl border-2 border-primary font-bold">💬 WhatsApp</a>}
        <ShareButton text={() => shareText(shop, shopUrl(window.location.origin, shop.word), te)} title={shop.name}
          label={t({ en: "📤 Forward shop", te: "📤 షాప్ పంపండి" })} compact />
      </div>
    </header>
  );
}

function ShareButton({ text, title, label, compact }: { text: () => string; title: string; label: string; compact?: boolean }) {
  const { t } = useLang();
  const [done, setDone] = useState("");
  async function go() {
    const how = await forward(text(), title);
    setDone(how === "cancelled" ? "" : t({ en: "Ready to send ✅", te: "పంపడానికి సిద్ధం ✅" }));
    setTimeout(() => setDone(""), 3000);
  }
  return (
    <button type="button" onClick={go} className={compact ? "min-h-12 rounded-xl bg-primary font-bold text-primary-foreground" : bigBtn}>
      {done || label}
    </button>
  );
}

/** The owner edits the shop's own details (name in both languages, area, phone, about). Word, owner and on/off stay admin-only. */
function ShopDetails({ shop, onChange }: { shop: Shop; onChange: () => Promise<void> }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: shop.name, name_te: shop.name_te ?? "", area: shop.area ?? "", owner_phone: shop.owner_phone ?? "", about: shop.about ?? "" });
  const [msg, setMsg] = useState("");
  async function save() {
    if (f.name.trim().length < 2) { setMsg(t({ en: "Enter the shop name.", te: "షాప్ పేరు రాయండి." })); return; }
    if (f.name_te.trim() && f.name_te.trim().length < 2) { setMsg(t({ en: "Telugu name is too short.", te: "తెలుగు పేరు చాలా చిన్నది." })); return; }
    if (f.owner_phone.trim() && !/^[0-9+ -]{6,20}$/.test(f.owner_phone.trim())) { setMsg(t({ en: "Check the phone number.", te: "ఫోన్ నంబర్ చూడండి." })); return; }
    const opt = (v: string) => v.trim() || null;
    const r = await db().from("bs_shops").update({ name: f.name.trim(), name_te: opt(f.name_te), area: opt(f.area), owner_phone: opt(f.owner_phone), about: opt(f.about) }).eq("id", shop.id);
    if (r.error) { setMsg(errorText(r.error.message, te)); return; }
    setMsg(t({ en: "Saved ✅", te: "సేవ్ అయింది ✅" })); setOpen(false); await onChange();
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="min-h-12 w-full rounded-2xl border-2 border-primary font-bold">🏪 {t({ en: "Edit shop details", te: "షాప్ వివరాలు మార్చండి" })}{msg ? ` · ${msg}` : ""}</button>;
  return (
    <div className="space-y-2 rounded-3xl border-2 border-primary/30 bg-card p-4">
      <h2 className="text-lg font-bold">🏪 {t({ en: "Shop details", te: "షాప్ వివరాలు" })}</h2>
      <input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.slice(0, 60) })} placeholder={t({ en: "Shop name in English", te: "ఇంగ్లీష్‌లో షాప్ పేరు" })} />
      <input className={input} value={f.name_te} onChange={(e) => setF({ ...f, name_te: e.target.value.slice(0, 60) })} placeholder={t({ en: "Shop name in Telugu", te: "తెలుగులో షాప్ పేరు" })} />
      <input className={input} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value.slice(0, 60) })} placeholder={t({ en: "Area / town", te: "ఏరియా / ఊరు" })} />
      <input className={input} inputMode="tel" value={f.owner_phone} onChange={(e) => setF({ ...f, owner_phone: e.target.value.slice(0, 20) })} placeholder={t({ en: "Shop phone (customers can call)", te: "షాప్ ఫోన్ (కస్టమర్లు కాల్ చేయడానికి)" })} />
      <input className={input} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value.slice(0, 200) })} placeholder={t({ en: "One line about the shop", te: "షాప్ గురించి ఒక వాక్యం" })} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={save} className={bigBtn}>{t({ en: "Save", te: "సేవ్" })}</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-14 rounded-2xl border-2 font-bold">{t({ en: "Close", te: "మూసివేయి" })}</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
