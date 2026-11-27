// Small shared pieces for Match pages (/p/<WORD>): big buttons, the mic button, chips and a message line.
import { useEffect, useState, type ReactNode } from "react";
import { addItems, splitItems } from "@/lib/mx";
import { useLang } from "@/lib/i18n";
import { OnlineAsk, useListen } from "@/components/speech-input";

export const input = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-lg";
export const bigBtn = "min-h-14 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50";
export const softBtn = "min-h-12 rounded-xl border-2 px-4 text-base font-semibold disabled:opacity-50";
export const card = "space-y-2 rounded-2xl border-2 p-3";

/** Tap, speak one sentence, get the words. Continuous listening for long profile sentences. */
export function SpeakButton({ label, onHeard, long = false }: { label: string; onHeard: (s: string) => void; long?: boolean }) {
  const { lang, t } = useLang();
  const v = useListen(lang === "te" ? "te" : "en", onHeard, long);
  return (
    <div className="space-y-1">
      <button type="button" onClick={() => (v.listening ? v.stop() : v.listen())}
        className={`min-h-14 w-full rounded-2xl border-2 border-primary text-lg font-bold ${v.listening ? "animate-pulse bg-primary/15" : ""}`}>
        {v.listening ? t({ en: "Listening… tap to stop", te: "వింటున్నాను… ఆపడానికి నొక్కండి" }) : label}
      </button>
      <OnlineAsk v={v} />
    </div>
  );
}

/** Category chips: tap to pick, tap again to clear. */
export function Chips({ items, value, onPick, allLabel }: { items: string[]; value: string | null; onPick: (v: string | null) => void; allLabel?: string }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {allLabel && <button type="button" onClick={() => onPick(null)} className={`min-h-11 rounded-full border-2 px-4 ${value === null ? "border-primary bg-primary/10 font-bold" : ""}`}>{allLabel}</button>}
      {items.map((c) => (
        <button key={c} type="button" onClick={() => onPick(value === c ? null : c)} className={`min-h-11 rounded-full border-2 px-4 ${value === c ? "border-primary bg-primary/10 font-bold" : ""}`}>{c}</button>
      ))}
    </div>
  );
}

export function Note({ children, bad = false }: { children: ReactNode; bad?: boolean }) {
  if (!children) return null;
  return <p role="status" className={`rounded-xl p-2 text-base ${bad ? "bg-destructive/10 text-destructive" : "bg-primary/10"}`}>{children}</p>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-sm font-semibold">{label}</span>{children}</label>;
}

/** The admin's own list (roles, job types): chips with ✕, add by typing or saying several at once. */
export function ListEditor({ items, onChange }: { items: string[]; onChange: (v: string[]) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const add = (s: string) => { const next = addItems(items, splitItems(s)); if (next.length !== items.length) onChange(next); setText(""); };
  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm text-muted-foreground">{t({ en: "No roles yet. Add the jobs this page is for.", te: "ఇంకా పాత్రలు లేవు. ఈ పేజీలోని ఉద్యోగాలు చేర్చండి." })}</p>}
      <div className="flex flex-wrap gap-2">
        {items.map((c) => (
          <span key={c} className="inline-flex min-h-11 items-center gap-1 rounded-full border-2 border-primary/40 pl-4 pr-1">
            {c}
            <button type="button" aria-label={`${t({ en: "Remove", te: "తీసేయండి" })} ${c}`} onClick={() => onChange(items.filter((x) => x !== c))} className="grid h-9 w-9 place-items-center rounded-full text-lg">✕</button>
          </span>
        ))}
      </div>
      <SpeakButton long label={t({ en: "🎤 Say roles, e.g. pharmacist, theatre assistant, male nurse", te: "🎤 పాత్రలు చెప్పండి, ఉదా: ఫార్మసిస్ట్, థియేటర్ అసిస్టెంట్, మేల్ నర్స్" })} onHeard={add} />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(text); }}>
        <input className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={t({ en: "Type a role (commas for many)", te: "పాత్ర టైప్ చేయండి (ఎక్కువైతే కామాలు)" })} />
        <button type="submit" className={softBtn} disabled={splitItems(text).length === 0}>{t({ en: "Add", te: "చేర్చండి" })}</button>
      </form>
    </div>
  );
}

/** A member's role: type anything, or tap one of the admin's roles to fill it. */
export function RoleInput({ value, onChange, roles }: { value: string; onChange: (v: string) => void; roles: string[] }) {
  return (
    <div className="space-y-2">
      <input className={input} value={value} maxLength={40} onChange={(e) => onChange(e.target.value)} />
      <Chips items={roles} value={roles.includes(value) ? value : null} onPick={(v) => onChange(v ?? "")} />
    </div>
  );
}

/** A private photo from mx-files, loaded through a short signed link (initial letter while loading or missing). */
export function MxPhoto({ path, name, size = 56 }: { path: string | null | undefined; name: string; size?: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (path) void import("@/lib/mx-data").then(({ mx }) => mx.fileUrl(path)).then((u) => { if (live) setUrl(u); });
    else setUrl(null);
    return () => { live = false; };
  }, [path]);
  const style = { width: size, height: size };
  return url
    ? <img src={url} alt="" style={style} className="shrink-0 rounded-full border-2 object-cover" />
    : <span style={style} aria-hidden className="grid shrink-0 place-items-center rounded-full bg-primary/15 text-xl font-bold text-primary">{(name.trim()[0] ?? "?").toUpperCase()}</span>;
}

/** Opens a private file (certificate) in a new tab through a short signed link. */
export function MxFileLink({ path, label }: { path: string; label: string }) {
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    const w = window.open("", "_blank");
    const { mx } = await import("@/lib/mx-data");
    const u = await mx.fileUrl(path);
    if (u && w) w.location.href = u; else w?.close();
    setBusy(false);
  }
  return <button type="button" onClick={open} disabled={busy} className={softBtn}>📄 {label}</button>;
}
