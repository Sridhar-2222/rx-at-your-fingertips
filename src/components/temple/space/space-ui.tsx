// Shared pieces for the Sanatana AI screens. Colours come from CSS variables set per screen (lib/sanatana.ts PALETTES),
// so one set of classes serves the stone home, midnight Mahadev, maroon darshan and emerald programme screens.
import type { CSSProperties, ReactNode } from "react";
import type { Palette } from "@/lib/sanatana";

export const vars = (p: Palette) =>
  ({
    "--bg": p.bg,
    "--band": p.band,
    "--band-text": p.bandText,
    "--card": p.card,
    "--line": p.line,
    "--accent": p.accent,
    "--accent-text": p.accentText,
    "--text": p.text,
  }) as CSSProperties;

export const GO =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--accent-text)] disabled:opacity-50";
export const SOFT =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 font-semibold text-[var(--text)]";
export const FIELD =
  "w-full rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-base text-stone-900";

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div
    className={`rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-[var(--text)] shadow-sm ${className}`}
  >
    {children}
  </div>
);

export const Empty = ({ t = "ఇంకా ఏమీ లేదు" }: { t?: string }) => (
  <p className="rounded-xl border border-dashed border-[var(--line)] px-4 py-6 text-center opacity-75">
    {t}
  </p>
);

/** A full-width list row (design pack list screens): icon, label, optional sub line, chevron. */
export function Row({
  icon,
  label,
  sub,
  onClick,
  href,
}: {
  icon: string;
  label: string;
  sub?: string | undefined;
  onClick?: (() => void) | undefined;
  href?: string | undefined;
}) {
  const inner = (
    <>
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--bg)] text-xl"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-snug">{label}</span>
        {sub && <span className="block text-sm opacity-75">{sub}</span>}
      </span>
      <span aria-hidden className="text-xl opacity-60">
        ›
      </span>
    </>
  );
  const cls =
    "flex min-h-16 w-full items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-3 py-3 text-left text-[var(--text)] shadow-sm active:scale-[0.99]";
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export async function share(title: string, text: string) {
  const url = window.location.origin + "/temple/space";
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }
  } catch {
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${text}\n${url}`)}`, "_blank");
}
