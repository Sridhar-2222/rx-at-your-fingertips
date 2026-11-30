// Temple Doorway screen: shared look — marigold garland, diya, warm cards, big buttons, YouTube frame.
import type { ReactNode } from "react";
import { MapPin, Play } from "lucide-react";
import { useLang } from "@/lib/i18n";
import {
  botLink,
  embedOf,
  SIGN_IN_TEXT,
  STATUS_NAME,
  TYPE_INFO,
  tu,
  whenText,
  type TempleCard,
  type TempleEvent,
} from "@/lib/temple";

export const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 font-semibold text-white shadow-md shadow-orange-200 transition active:scale-[0.98] disabled:opacity-50";
export const soft =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white/90 px-4 font-semibold text-orange-800 transition active:scale-[0.98] disabled:opacity-50";
export const field =
  "min-h-12 w-full rounded-2xl border border-amber-200 bg-white/95 px-4 text-base text-stone-800 shadow-sm outline-none placeholder:text-stone-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
export const area = `${field} min-h-24 py-3`;

/** Keyframes for the diya flame and the garland sway (kept local to this screen). */
export function TempleStyles() {
  return (
    <style>{`
      @keyframes td-flicker { 0%,100% { transform: scale(1) rotate(-1deg); opacity: 1 } 45% { transform: scale(1.06) rotate(1.5deg); opacity: .92 } 70% { transform: scale(.97) rotate(-.5deg) } }
      @keyframes td-sway { 0%,100% { transform: rotate(-1.2deg) } 50% { transform: rotate(1.2deg) } }
      @keyframes td-bloom { from { transform: scale(.6); opacity: 0 } to { transform: scale(1); opacity: 1 } }
      .td-flame { display:inline-block; animation: td-flicker 2.4s ease-in-out infinite; transform-origin: 50% 90% }
      .td-garland { animation: td-sway 6s ease-in-out infinite; transform-origin: 50% 0 }
      .td-bloom { animation: td-bloom .5s ease-out both }
      .td-kolam { background-image: radial-gradient(circle at 1px 1px, rgba(234,88,12,.13) 1.2px, transparent 0); background-size: 18px 18px }
      @media (prefers-reduced-motion: reduce) { .td-flame, .td-garland, .td-bloom { animation: none } }
    `}</style>
  );
}

export function Garland() {
  return (
    <div
      aria-hidden
      className="td-garland pointer-events-none select-none overflow-hidden whitespace-nowrap text-center text-xl leading-none tracking-[-0.1em]"
    >
      {"🌼🌸".repeat(14)}
    </div>
  );
}

export function Section({
  title,
  icon,
  children,
  right,
}: {
  title: string;
  icon: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold text-stone-800">
          <span aria-hidden className="mr-1">
            {icon}
          </span>
          {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-3xl border border-amber-100 bg-white/90 p-4 shadow-sm shadow-amber-100 ${className}`}
    >
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-3xl border border-dashed border-amber-200 bg-amber-50/60 p-4 text-center text-stone-600">
      {children}
    </p>
  );
}

export function Note({
  tone = "info",
  children,
}: {
  tone?: "info" | "ok" | "warn";
  children: ReactNode;
}) {
  const c =
    tone === "ok"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "warn"
        ? "border-rose-200 bg-rose-50 text-rose-800"
        : "border-amber-200 bg-amber-50 text-amber-900";
  return (
    <p
      role={tone === "warn" ? "alert" : "status"}
      className={`rounded-2xl border px-4 py-3 text-sm ${c}`}
    >
      {children}
    </p>
  );
}

export function EventCard({ e, onOpen }: { e: TempleEvent; onOpen: () => void }) {
  const { t } = useLang();
  const info = TYPE_INFO[e.type];
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`td-bloom flex w-full items-center gap-3 rounded-3xl border border-amber-100 bg-gradient-to-br ${info.tone} p-3 text-left shadow-sm transition active:scale-[0.99]`}
    >
      <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/80 text-3xl">
        {e.youtube_id ? (
          <img
            src={`https://i.ytimg.com/vi/${e.youtube_id}/mqdefault.jpg`}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden>{info.icon}</span>
        )}
        {e.status === "live" && (
          <span className="absolute left-1 top-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
            LIVE
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-stone-800">{e.title}</p>
        <p className="truncate text-sm text-stone-600">
          {info.icon} {t(info.name)} · {t(STATUS_NAME[e.status])}
          {e.starts_at ? ` · ${whenText(e.starts_at)}` : ""}
        </p>
        <p className="truncate text-xs text-stone-500">
          {e.temple ? `📍 ${e.temple.name}` : ""}
          {e.praying ? ` · 🙏 ${e.praying}` : ""}
          {e.blessings ? ` · 🌸 ${e.blessings}` : ""}
        </p>
      </div>
      <Play aria-hidden className="h-5 w-5 shrink-0 text-orange-500" />
    </button>
  );
}

export function TempleTile({ x, onOpen }: { x: TempleCard; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="td-bloom flex min-h-28 flex-col justify-between rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 text-left shadow-sm transition active:scale-[0.98]"
    >
      <span aria-hidden className="text-3xl">
        🛕
      </span>
      <span>
        <span className="block font-semibold leading-tight text-stone-800">{x.name}</span>
        <span className="block text-sm text-stone-600">
          {[x.deity, x.town].filter(Boolean).join(" · ")}
        </span>
        <span className="mt-1 flex items-center gap-2 text-xs text-stone-500">
          {x.lat != null && (
            <span className="inline-flex items-center gap-0.5">
              <MapPin aria-hidden className="h-3 w-3" />
              map
            </span>
          )}
          {x.live > 0 && (
            <span className="rounded-full bg-rose-500 px-2 font-bold text-white">
              LIVE {x.live}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

export function YouTubeFrame({ id, title }: { id: string; title: string }) {
  const src = embedOf(id);
  if (!src) return null;
  return (
    <div
      className="relative w-full overflow-hidden rounded-3xl bg-stone-900 shadow-lg"
      style={{ paddingTop: "56.25%" }}
    >
      <iframe
        src={src}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        allowFullScreen
        allow="autoplay; encrypted-media; picture-in-picture"
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  );
}

export function SignInCard({ compact = false }: { compact?: boolean }) {
  const { t } = useLang();
  return (
    <Card className="td-kolam space-y-3 bg-gradient-to-br from-orange-50 to-amber-50">
      {!compact && (
        <h2 className="font-display text-2xl font-semibold text-stone-800">
          🪔 {t(tu.signInTitle)}
        </h2>
      )}
      <p className="text-stone-700">{compact ? t(tu.signInFirst) : t(tu.signInWhy)}</p>
      <a
        href={botLink(SIGN_IN_TEXT)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${primary} w-full !from-emerald-500 !to-green-500 !shadow-emerald-200`}
      >
        {t(tu.signInButton)}
      </a>
      {!compact && <p className="text-sm text-stone-600">{t(tu.signInSteps)}</p>}
      <p className="text-xs text-stone-500">{t(tu.noPassword)}</p>
    </Card>
  );
}
