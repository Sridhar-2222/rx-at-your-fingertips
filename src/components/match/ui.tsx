// Small shared pieces for Match pages (/p/<WORD>): big buttons, the mic button, chips and a message line.
import type { ReactNode } from "react";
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
