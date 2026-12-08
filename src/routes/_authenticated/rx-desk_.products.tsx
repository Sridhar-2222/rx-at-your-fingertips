// Product library + in-house composition finder (Rx Desk AI, 5 Dec 2026). Compositions are read from the pack by a person
// (typed or spoken), never guessed from the brand; they count only after the owner or a qualified pharmacist ticks
// "checked against the pack" (rxd_verify_product). The finder lists only verified products of THIS shop with stock, MRP
// and rack, plus the professional/regulatory note. The shared library offers suggestions from verified packs (no shop data).
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { aiUi, errText, FeatureGate, Pill, rupees, SayBox } from "@/components/rx-desk/ai-parts";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import {
  bestNamed, compositionKey, compositionMatches, FORM_TEXT, FORMS, ingredientsProblem, parseComposition, RELEASE_TEXT, RELEASES, ROUTE_TEXT, ROUTES,
  SUBSTITUTION_NOTE, type Ingredient, type LibraryProduct, type Match, type StockEntry,
} from "@/lib/rxd-ai";
import { aiError, libraryLookup, loadLibrary, loadStock, saveProduct, verifyProduct, type ProductInput } from "@/lib/rxd-ai-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/products")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined; filter?: "unverified" | undefined } => ({
    id: typeof s["id"] === "string" && /^[0-9a-f-]{36}$/.test(s["id"]) ? s["id"] : undefined,
    filter: s["filter"] === "unverified" ? "unverified" : undefined,
  }),
  head: () => ({ meta: [{ title: "Products & same composition — Rx Desk" }] }),
  component: ProductsPage,
});

function ProductsPage() {
  const { t } = useLang();
  const search = Route.useSearch();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop } = useDeskShop(picked);
  const biz = shop?.business_id;
  return (
    <DeskShell title={`🧪 ${t({ en: "Products & same composition", te: "ఉత్పత్తులు, అదే కూర్పు" })}`}>
      {shops.isLoading ? <Loading /> : !biz ? <Notice tone="warn" text={t({ en: "No chemist shop on this account.", te: "ఈ ఖాతాలో కెమిస్ట్ షాప్ లేదు." })} /> : (
        <>
          <DeskShopPicker list={list} value={biz} onChange={setPicked} />
          <FeatureGate business={biz} feature="composition_finder"><Library business={biz} initialId={search.id} onlyUnverified={search.filter === "unverified"} /></FeatureGate>
        </>
      )}
    </DeskShell>
  );
}

function Library({ business, initialId, onlyUnverified }: { business: string; initialId?: string | undefined; onlyUnverified: boolean }) {
  const { lang, t } = useLang();
  const lib = useQuery({ queryKey: ["rxd-library", business], queryFn: () => loadLibrary(business) });
  const stock = useQuery({ queryKey: ["rxd-stock", business], queryFn: () => loadStock(business), staleTime: 60_000 });
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(initialId ?? null);
  const [newFrom, setNewFrom] = useState<StockEntry | null>(null);
  const linked = useMemo(() => new Set((lib.data ?? []).map((p) => p.stock_entry_id).filter(Boolean)), [lib.data]);
  if (lib.isLoading || stock.isLoading) return <Loading />;
  if (lib.error) return <Notice tone="warn" text={errText(aiError(lib.error), t)} />;
  if (stock.error) return <LoadFailed onRetry={() => stock.refetch()} />;
  const all = lib.data ?? [];
  const shown = (q.trim() ? bestNamed(q, all, 0.3) : all).filter((p) => !onlyUnverified || (p.ingredients.length && !p.composition_verified)).slice(0, 60);
  const unlinked = (stock.data ?? []).filter((s) => !linked.has(s.id) && (!q.trim() || bestNamed(q, [s], 0.3).length)).slice(0, 20);
  const current = all.find((p) => p.id === sel) ?? null;
  return (
    <>
      <SayBox title={{ en: "Find a product", te: "ఉత్పత్తి వెతకండి" }} hint={{ en: "Say or type the name you have or the one the customer asked for.", te: "మీ దగ్గర ఉన్న లేదా కస్టమర్ అడిగిన పేరు చెప్పండి." }} onSubmit={(s) => { setQ(s); setSel(null); setNewFrom(null); }} />
      {current ? <ProductCard key={current.id} business={business} product={current} library={all} stock={stock.data ?? []} onClose={() => setSel(null)} /> : null}
      {newFrom ? <ProductCard key={`new-${newFrom.id}`} business={business} product={null} fromStock={newFrom} library={all} stock={stock.data ?? []} onClose={() => setNewFrom(null)} onCreated={(id) => { setNewFrom(null); setSel(id); }} /> : null}
      {!current && !newFrom ? (
        <section className="space-y-2">
          <p className={`text-sm font-bold ${desk.soft}`}>{t({ en: "In your library", te: "మీ జాబితాలో" })} ({all.length})</p>
          {shown.map((p) => (
            <button key={p.id} type="button" onClick={() => setSel(p.id)} className={`${desk.card} block w-full text-left hover:border-[#2fbf71]`}>
              <span className="flex flex-wrap items-center gap-2">
                <b>{p.product_name}</b>
                {p.composition_verified ? <Pill tone="good">✓ {t({ en: "verified", te: "ధృవీకరించారు" })}</Pill> : p.ingredients.length ? <Pill tone="warn">{t({ en: "to verify", te: "ధృవీకరించాలి" })}</Pill> : <Pill>{t({ en: "no composition", te: "కూర్పు లేదు" })}</Pill>}
                {p.rack ? <Pill>{p.rack}</Pill> : null}
              </span>
              {p.composition_key ? <span className={`block text-sm ${desk.soft}`}>{p.composition_key}{p.form ? ` · ${FORM_TEXT[p.form][lang]}` : ""}</span> : null}
            </button>
          ))}
          {!shown.length ? <p className={`text-sm ${desk.soft}`}>{t({ en: "Nothing here yet.", te: "ఇంకా ఏమీ లేదు." })}</p> : null}
          {unlinked.length && !onlyUnverified ? (
            <>
              <p className={`pt-2 text-sm font-bold ${desk.soft}`}>{t({ en: "In stock, no composition yet — tap to add", te: "స్టాక్‌లో ఉంది, కూర్పు లేదు — నొక్కి చేర్చండి" })}</p>
              {unlinked.map((s) => (
                <button key={s.id} type="button" onClick={() => setNewFrom(s)} className={`${desk.card} block w-full text-left text-sm hover:border-[#2fbf71]`}>
                  <b>{s.product_name}</b> · {s.quantity} {s.bin ? `· ${s.bin}` : ""}
                </button>
              ))}
            </>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

function ProductCard({ business, product, fromStock, library, stock, onClose, onCreated }: {
  business: string; product: LibraryProduct | null; fromStock?: StockEntry; library: LibraryProduct[]; stock: StockEntry[]; onClose: () => void; onCreated?: (id: string) => void;
}) {
  const { lang, t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(product?.product_name ?? fromStock?.product_name ?? "");
  const [comp, setComp] = useState(product?.ingredients.length ? compositionKey(product.ingredients) : "");
  const [form, setForm] = useState<string>(product?.form ?? "");
  const [route, setRoute] = useState<string>(product?.route ?? "");
  const [release, setRelease] = useState<string>(product?.release ?? "ir");
  const [mfr, setMfr] = useState(product?.manufacturer ?? "");
  const [rack, setRack] = useState(product?.rack ?? fromStock?.bin ?? "");
  const [mrp, setMrp] = useState(product?.mrp_paise != null ? String(product.mrp_paise / 100) : fromStock?.mrp != null ? String(fromStock.mrp) : "");
  const [rate, setRate] = useState(product?.purchase_price_paise != null ? String(product.purchase_price_paise / 100) : "");
  const [dist, setDist] = useState(product?.distributor ?? "");
  const [checked, setChecked] = useState(false);
  const parsed = useMemo(() => parseComposition(comp), [comp]);
  const compProblem = comp.trim() ? (parsed.unclear.length ? "unclear" : ingredientsProblem(parsed.list)) : null;
  const suggest = useQuery({ queryKey: ["rxd-lib-lookup", name], queryFn: () => libraryLookup(name), enabled: !product?.composition_verified && name.trim().length >= 3, staleTime: 5 * 60_000 });
  const money = (s: string) => (s.trim() ? Math.round(Number(s) * 100) : null);
  const save = useMutation({
    mutationFn: async () => {
      const p: ProductInput = {
        product_name: name.trim(), manufacturer: mfr.trim() || null, form: form || null, route: route || null, release: release || null,
        ingredients: comp.trim() ? (parsed.list as Ingredient[]) : [], rack: rack.trim() || null, mrp_paise: money(mrp), purchase_price_paise: money(rate), distributor: dist.trim() || null,
        ...(product ? {} : { source: "manual", stock_entry_id: fromStock?.id ?? null }),
      };
      return saveProduct(business, product?.id ?? null, p);
    },
    onSuccess: (id) => { void qc.invalidateQueries({ queryKey: ["rxd-library", business] }); if (!product) onCreated?.(id); },
  });
  const verify = useMutation({ mutationFn: () => verifyProduct(product!.id), onSuccess: () => qc.invalidateQueries({ queryKey: ["rxd-library", business] }) });
  const matches = product ? compositionMatches(product, library, stock) : { same: [], strength: [] };
  const linkedStock = product?.stock_entry_id ? stock.find((s) => s.id === product.stock_entry_id) : fromStock;
  const dirty = !product || name !== product.product_name || comp !== (product.ingredients.length ? compositionKey(product.ingredients) : "") || form !== (product.form ?? "") || route !== (product.route ?? "") || release !== (product.release ?? "ir")
    || mfr !== (product.manufacturer ?? "") || rack !== (product.rack ?? "") || money(mrp) !== (product.mrp_paise ?? null) || money(rate) !== (product.purchase_price_paise ?? null) || dist !== (product.distributor ?? "");
  const sel = (v: string, set: (s: string) => void, opts: readonly string[], text: Record<string, { en: string; te: string }>, label: { en: string; te: string }) => (
    <label className="space-y-1 text-sm"><span className={desk.soft}>{t(label)}</span>
      <select value={v} onChange={(e) => set(e.target.value)} className={desk.input}><option value="">—</option>{opts.map((o) => <option key={o} value={o}>{text[o]![lang]}</option>)}</select></label>
  );
  const field = (v: string, set: (s: string) => void, label: { en: string; te: string }, mode: "text" | "decimal" = "text") => (
    <label className="space-y-1 text-sm"><span className={desk.soft}>{t(label)}</span><input value={v} inputMode={mode} onChange={(e) => set(e.target.value)} className={desk.input} /></label>
  );
  return (
    <section className={`${desk.card} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">{product ? product.product_name : t({ en: "Add composition", te: "కూర్పు చేర్చండి" })}</h2>
        <button type="button" onClick={onClose} className={`${desk.btn} ${desk.ghost} min-h-10 px-3`}>✕</button>
      </div>
      {linkedStock ? <p className={`text-sm ${desk.soft}`}>{t({ en: "Stock", te: "స్టాక్" })}: {linkedStock.quantity}{linkedStock.verified_at ? "" : ` (${t({ en: "not yet counted", te: "ఇంకా లెక్కించలేదు" })})`}{linkedStock.expiry_date ? ` · ${t({ en: "exp", te: "గడువు" })} ${linkedStock.expiry_date.slice(0, 7)}` : ""}</p>
        : product ? <p className={`text-sm ${desk.soft}`}>{t({ en: "Not linked to a stock row — quantity unknown.", te: "స్టాక్ వరుసతో కలపలేదు — పరిమాణం తెలియదు." })}</p> : null}
      {field(name, setName, { en: "Brand / product name", te: "బ్రాండ్ / ఉత్పత్తి పేరు" })}
      <label className="block space-y-1 text-sm">
        <span className={desk.soft}>{t({ en: "Composition — read from the pack", te: "కూర్పు — ప్యాక్ మీద చదవండి" })}</span>
        <input value={comp} onChange={(e) => setComp(e.target.value)} placeholder="Paracetamol 650 mg + Caffeine 50 mg" className={desk.input} />
        {comp.trim() ? <span className={`block text-xs ${compProblem ? "text-[#f08a75]" : desk.soft}`}>{compProblem ? t({ en: "Not clear: write each ingredient with its strength, e.g. “Amoxycillin 500 mg + Clavulanic acid 125 mg”.", te: "స్పష్టంగా లేదు: ప్రతి పదార్థం దాని బలంతో రాయండి, ఉదా. “Amoxycillin 500 mg + Clavulanic acid 125 mg”." }) : `→ ${compositionKey(parsed.list)}`}</span> : null}
      </label>
      {suggest.data?.length && !comp.trim() ? (
        <div className="space-y-1 rounded-xl border border-[#2c3d37] p-2">
          <p className={`text-xs ${desk.soft}`}>{t({ en: "Seen on verified packs elsewhere — check YOUR pack before using:", te: "ఇతర చోట్ల ధృవీకరించిన ప్యాక్‌లపై — మీ ప్యాక్ చూసిన తర్వాతే వాడండి:" })}</p>
          {suggest.data.map((s) => (
            <button key={s.composition_key + s.form} type="button" onClick={() => { setComp(s.composition_key); if (s.form) setForm(s.form); if (s.route) setRoute(s.route); if (s.release) setRelease(s.release); if (s.manufacturer && !mfr) setMfr(s.manufacturer); }}
              className={`${desk.btn} ${desk.ghost} min-h-10 w-full justify-start text-left text-sm`}>{s.brand}: {s.composition_key}{s.form ? ` · ${s.form}` : ""} ({s.confirmations}×)</button>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        {sel(form, setForm, FORMS, FORM_TEXT, { en: "Form", te: "రూపం" })}
        {sel(route, setRoute, ROUTES, ROUTE_TEXT, { en: "Route", te: "మార్గం" })}
        {sel(release, setRelease, RELEASES, RELEASE_TEXT, { en: "Release", te: "విడుదల" })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {field(mfr, setMfr, { en: "Manufacturer", te: "తయారీదారు" })}
        {field(rack, setRack, { en: "Rack", te: "ర్యాక్" })}
        {field(mrp, setMrp, { en: "MRP ₹", te: "ఎమ్మార్పీ ₹" }, "decimal")}
        {field(rate, setRate, { en: "Purchase price ₹", te: "కొనుగోలు ధర ₹" }, "decimal")}
      </div>
      {field(dist, setDist, { en: "Distributor", te: "డిస్ట్రిబ్యూటర్" })}
      {dirty ? (
        <button type="button" disabled={save.isPending || name.trim().length < 2 || !!compProblem} onClick={() => save.mutate()} className={`${desk.btn} ${desk.green} w-full`}>{save.isPending ? "…" : t(aiUi.save)}</button>
      ) : null}
      {save.isSuccess && !dirty ? <Notice text={t(aiUi.saved)} /> : null}
      {save.error ? <Notice tone="bad" text={errText(aiError(save.error), t)} /> : null}
      {product && !dirty && product.ingredients.length && !product.composition_verified ? (
        <div className="space-y-2 rounded-xl border border-[#d9773a] p-3">
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 h-5 w-5" />
            {t({ en: "I checked this composition, form, route and release against the pack.", te: "ఈ కూర్పు, రూపం, మార్గం, విడుదలను ప్యాక్‌తో సరిచూశాను." })}</label>
          <button type="button" disabled={!checked || verify.isPending} onClick={() => verify.mutate()} className={`${desk.btn} ${desk.green} w-full`}>✓ {t({ en: "Verify (owner / pharmacist)", te: "ధృవీకరించండి (యజమాని / ఫార్మసిస్ట్)" })}</button>
          {verify.error ? <Notice tone="bad" text={errText(aiError(verify.error), t)} /> : null}
        </div>
      ) : null}
      {product ? (
        <div className="space-y-2">
          <h3 className="font-extrabold">🔁 {t({ en: "Same composition in your shop", te: "మీ షాప్‌లో అదే కూర్పు" })}</h3>
          {!product.composition_verified ? <p className={`text-sm ${desk.soft}`}>{t({ en: "Verify this product's composition first — matches use verified compositions only.", te: "ముందు ఈ ఉత్పత్తి కూర్పు ధృవీకరించండి — ధృవీకరించిన కూర్పులతోనే సరిపోలుస్తాం." })}</p> : (
            <>
              <MatchList title={{ en: "Same ingredients, strength, form, route and release", te: "అవే పదార్థాలు, బలం, రూపం, మార్గం, విడుదల" }} items={matches.same} />
              {matches.strength.length ? <MatchList title={{ en: "Same ingredients but different strength, form or release — NOT the same", te: "అవే పదార్థాలు కానీ వేరే బలం/రూపం/విడుదల — ఒకటి కాదు" }} items={matches.strength} /> : null}
              <p className="rounded-xl border border-[#e5674f] bg-[#2a1512] p-3 text-xs">⚠️ {SUBSTITUTION_NOTE[lang]}</p>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}

function MatchList({ title, items }: { title: { en: string; te: string }; items: Match[] }) {
  const { lang, t } = useLang();
  return (
    <div className="space-y-1">
      <p className={`text-sm ${desk.soft}`}>{title[lang]}</p>
      {items.length ? items.map((m) => (
        <div key={m.product.id} className="rounded-lg bg-[#0b110f] px-3 py-2 text-sm">
          <b>{m.product.product_name}</b> {m.product.manufacturer ? <span className={desk.soft}>· {m.product.manufacturer}</span> : null}
          <span className="block">{m.product.composition_key} · {t({ en: "stock", te: "స్టాక్" })} {m.qty ?? "?"}{m.qty != null && !m.counted ? "*" : ""} · {m.mrp != null ? `MRP ₹${m.mrp}` : rupees(null)} · {t({ en: "rack", te: "ర్యాక్" })} {m.rack ?? "—"}</span>
        </div>
      )) : <p className={`text-sm ${desk.soft}`}>{t({ en: "None verified in your shop.", te: "మీ షాప్‌లో ధృవీకరించినవి లేవు." })}</p>}
    </div>
  );
}
