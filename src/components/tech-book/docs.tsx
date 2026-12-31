// Tech Book: document intake and the review queue. Records stay on this phone; no reading, no upload.
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  DOC_STATUSES, DOC_TYPES, MAX_ROWS, STATUS_NAME, TYPE_NAME, UI, clean, fileKindOf, inPurchaseQueue, istDay, nextStatus,
  paiseFrom, qtyFrom, rupees, startStatus, statusCounts, validDay,
  type BatchLine, type DocAction, type DocStatus, type DocType, type TbDoc,
} from "@/lib/tech-book";
import { C, card, cardStyle, chip, chipStyle, field, fieldStyle, mainBtn, mainBtnStyle, makeThumb, soft, type Update } from "./store";

const MAX_FILE = 20 * 1024 * 1024;
const THUMBS_KEPT = 40;
const STATUS_TONE: Record<DocStatus, string> = { new: C.aqua, confirm: C.violet, accepted: C.acc, mismatch: C.coral, return: C.coral };

export function DemoMark() {
  const { t } = useLang();
  return <span className="rounded-full border px-2 py-0.5 text-xs font-bold" style={{ borderColor: C.violet, color: C.violet }}>{t(UI.demo)}</span>;
}

export function TypeChips({ value, onPick, withReview }: { value: DocType; onPick: (v: DocType) => void; withReview: boolean }) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t(UI.docType)}>
      {DOC_TYPES.filter((x) => withReview || x !== "review").map((x) => (
        <button key={x} type="button" aria-pressed={value === x} onClick={() => onPick(x)} className={chip} style={chipStyle(value === x)}>{t(TYPE_NAME[x])}</button>
      ))}
    </div>
  );
}

export function Intake({ update }: { update: Update }) {
  const { t } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [type, setType] = useState<DocType>("review");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<"saved" | "big" | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) { setUrl(null); return; }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const pick = (input: HTMLInputElement) => {
    const f = Array.from(input.files ?? [])[0] ?? null; // copy before clearing: the list is live
    input.value = "";
    if (!f) return;
    if (f.size > MAX_FILE) { setMsg("big"); return; }
    setMsg(null); setFile(f);
  };
  const save = async () => {
    if (!file || busy) return;
    setBusy(true);
    const kind = fileKindOf(file.type, file.name);
    const thumb = kind === "image" ? await makeThumb(file) : undefined;
    const now = new Date();
    const doc: TbDoc = {
      id: crypto.randomUUID(), type, status: startStatus(type), at: now.toISOString(), day: istDay(now),
      fileName: clean(file.name, 80), fileKind: kind, note: clean(note, 200), lines: [], ...(thumb ? { thumb } : {}),
    };
    const ok = update((b) => ({
      ...b,
      docs: [doc, ...b.docs].slice(0, MAX_ROWS).map((d, i) => { if (i < THUMBS_KEPT || !d.thumb) return d; const { thumb: _old, ...rest } = d; return rest; }),
    }));
    setBusy(false);
    if (ok) { setFile(null); setNote(""); setType("review"); setMsg("saved"); }
  };
  const pickBtn = "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border text-base font-bold";
  return (
    <section className="space-y-3">
      {!file && (
        <div className="grid grid-cols-3 gap-2">
          {([["camera", "📷", "image/*", true], ["photo", "🖼️", "image/*", false], ["file", "📄", "", false]] as const).map(([k, icon, accept, cam]) => (
            <label key={k} className={pickBtn} style={{ borderColor: C.acc, color: C.acc }}>
              <span aria-hidden>{icon}</span> {t(UI[k])}
              <input type="file" className="sr-only" aria-label={t(UI[k])} {...(accept ? { accept } : {})} {...(cam ? { capture: "environment" as const } : {})} onChange={(e) => pick(e.target)} />
            </label>
          ))}
        </div>
      )}
      {msg === "big" && <p role="alert" className="text-sm font-semibold" style={{ color: C.coral }}>{t(UI.tooBig)}</p>}
      {msg === "saved" && !file && <p role="status" className="text-sm font-semibold" style={{ color: C.acc }}>{t(UI.saved)}</p>}
      {file && (
        <div className={`${card} space-y-3`} style={cardStyle}>
          {url
            ? <img src={url} alt={file.name} className="max-h-72 w-full rounded-xl object-contain" style={{ background: "rgba(0,0,0,.25)" }} />
            : <div className="flex min-h-24 items-center justify-center rounded-xl text-sm" style={{ background: "rgba(0,0,0,.25)", color: soft }}>📄 {t(UI.noPreview)}</div>}
          <p className="truncate text-sm" style={{ color: soft }}>{file.name}</p>
          <TypeChips value={type} onPick={setType} withReview />
          <input className={field} style={fieldStyle} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t(UI.note)} aria-label={t(UI.note)} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={mainBtn} style={mainBtnStyle} disabled={busy} onClick={() => void save()}>{t(UI.save)}</button>
            <button type="button" className={`${mainBtn} border`} style={{ borderColor: "rgba(244,250,255,.3)", color: C.ink }} disabled={busy} onClick={() => setFile(null)}>{t(UI.change)}</button>
          </div>
        </div>
      )}
    </section>
  );
}

function BatchForm({ onAdd }: { onAdd: (l: BatchLine) => void }) {
  const { t } = useLang();
  const [v, setV] = useState({ item: "", batch: "", expiry: "", qty: "", rate: "" });
  const [bad, setBad] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const add = () => {
    const item = clean(v.item), qty = qtyFrom(v.qty), rate = v.rate.trim() ? paiseFrom(v.rate) : null;
    if (!item || qty === null || (v.rate.trim() && rate === null) || (v.expiry && !validDay(v.expiry))) { setBad(true); return; }
    onAdd({ id: crypto.randomUUID(), item, batch: clean(v.batch, 30), expiry: v.expiry, qty, ratePaise: rate });
    setV({ item: "", batch: "", expiry: "", qty: "", rate: "" }); setBad(false);
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <input className={`${field} col-span-2`} style={fieldStyle} value={v.item} onChange={set("item")} placeholder={t(UI.item)} aria-label={t(UI.item)} />
      <input className={field} style={fieldStyle} value={v.batch} onChange={set("batch")} placeholder={t(UI.batch)} aria-label={t(UI.batch)} />
      <input className={field} style={fieldStyle} type="date" value={v.expiry} onChange={set("expiry")} aria-label={t(UI.expiry)} />
      <input className={field} style={fieldStyle} inputMode="numeric" value={v.qty} onChange={set("qty")} placeholder={t(UI.qty)} aria-label={t(UI.qty)} />
      <input className={field} style={fieldStyle} inputMode="decimal" value={v.rate} onChange={set("rate")} placeholder={t(UI.rate)} aria-label={t(UI.rate)} />
      {bad && <p role="alert" className="col-span-2 text-sm font-semibold" style={{ color: C.coral }}>{t(UI.need)}</p>}
      <button type="button" className={`${chip} col-span-2`} style={chipStyle(true)} onClick={add}>{t(UI.addBatch)}</button>
    </div>
  );
}

export function DocCard({ doc, update }: { doc: TbDoc; update: Update }) {
  const { t } = useLang();
  const [hint, setHint] = useState(false);
  const patch = (fn: (d: TbDoc) => TbDoc) => update((b) => ({ ...b, docs: b.docs.map((d) => (d.id === doc.id ? fn(d) : d)) }));
  const act = (a: DocAction) => {
    const s = nextStatus(doc, a);
    if (s === null) { setHint(true); return; }
    setHint(false); patch((d) => ({ ...d, status: s }));
  };
  const tone = STATUS_TONE[doc.status];
  const acts: [DocAction, typeof UI.confirm][] = [["confirm", UI.confirm], ["reject", UI.reject], ["later", UI.later]];
  if (doc.type === "purchase") acts.push(["return", UI.returnDraft]);
  const current: Record<DocAction, DocStatus> = { confirm: "accepted", reject: "mismatch", later: "confirm", return: "return" };
  return (
    <article className={`${card} space-y-2`} style={cardStyle} data-testid="tb-doc">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        {doc.thumb
          ? <img src={doc.thumb} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
          : <div aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg text-2xl" style={{ background: "rgba(0,0,0,.25)" }}>{doc.fileKind === "pdf" ? "📄" : "🧾"}</div>}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">{t(TYPE_NAME[doc.type])}</span>
            {doc.demo && <DemoMark />}
          </div>
          <span className="inline-block rounded-full border px-2 py-0.5 text-xs font-bold" style={{ borderColor: tone, color: tone }}>{t(STATUS_NAME[doc.status])}</span>
          <p className="truncate text-xs" style={{ color: soft }}>{doc.day} · {doc.fileName}</p>
          {doc.note && <p className="text-sm break-words">{doc.note}</p>}
        </div>
      </div>
      {doc.type === "review" && <TypeChips value={doc.type} withReview={false} onPick={(x) => { setHint(false); patch((d) => ({ ...d, type: x })); }} />}
      {hint && <p role="alert" className="text-sm font-semibold" style={{ color: C.coral }}>{t(UI.pickType)}</p>}
      <div className="grid grid-cols-2 gap-2">
        {acts.map(([a, name]) => (
          <button key={a} type="button" aria-pressed={doc.status === current[a]} className={chip} style={chipStyle(doc.status === current[a], STATUS_TONE[current[a]])} onClick={() => act(a)}>{t(name)}</button>
        ))}
      </div>
      {doc.type === "purchase" && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold" style={{ color: C.aqua }}>{t(UI.batches)} ({doc.lines.length})</summary>
          <div className="space-y-2 pt-1">
            {doc.lines.map((l) => (
              <div key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border px-3 py-2 text-sm" style={{ borderColor: "rgba(244,250,255,.15)" }}>
                <div className="min-w-0">
                  <p className="font-semibold break-words">{l.item}</p>
                  <p style={{ color: soft }}>{[l.batch && `${t(UI.batch)} ${l.batch}`, l.expiry && `${t(UI.expiry)} ${l.expiry}`, `${t(UI.qty)} ${l.qty}`, l.ratePaise !== null && rupees(l.ratePaise)].filter(Boolean).join(" · ")}</p>
                </div>
                {!doc.demo && <button type="button" className="min-h-11 px-2 text-sm font-semibold" style={{ color: C.coral }} onClick={() => patch((d) => ({ ...d, lines: d.lines.filter((x) => x.id !== l.id) }))}>{t(UI.remove)}</button>}
              </div>
            ))}
            {!doc.demo && doc.lines.length < 40 && <BatchForm onAdd={(l) => patch((d) => ({ ...d, lines: [...d.lines, l] }))} />}
          </div>
        </details>
      )}
    </article>
  );
}

export function Queue({ docs, update, purchases }: { docs: TbDoc[]; update: Update; purchases: boolean }) {
  const { t } = useLang();
  const [onlyPurchases, setOnlyPurchases] = useState(purchases);
  const [status, setStatus] = useState<DocStatus | "all">("all");
  const scoped = onlyPurchases ? docs.filter(inPurchaseQueue) : docs;
  const counts = statusCounts(scoped);
  const shown = status === "all" ? scoped : scoped.filter((d) => d.status === status);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={onlyPurchases} className={chip} style={chipStyle(onlyPurchases, C.aqua)} onClick={() => setOnlyPurchases(true)}>{t(UI.purchasesOnly)}</button>
        <button type="button" aria-pressed={!onlyPurchases} className={chip} style={chipStyle(!onlyPurchases, C.aqua)} onClick={() => setOnlyPurchases(false)}>{t(UI.allDocs)}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={status === "all"} className={chip} style={chipStyle(status === "all")} onClick={() => setStatus("all")}>{t(UI.all)} {scoped.length}</button>
        {DOC_STATUSES.map((s) => (
          <button key={s} type="button" aria-pressed={status === s} className={chip} style={chipStyle(status === s, STATUS_TONE[s])} onClick={() => setStatus(s)}>{t(STATUS_NAME[s])} {counts[s]}</button>
        ))}
      </div>
      {shown.length === 0 && <p className="py-6 text-center" style={{ color: soft }}>{t(UI.none)}</p>}
      {shown.map((d) => <DocCard key={d.id} doc={d} update={update} />)}
    </section>
  );
}
