// Shared pieces for Learn & Teach: buttons, fields, sign-in prompt, media player, announcement card.
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flag, MapPin, Share2, Users } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { shareText as shareOut } from "@/lib/share-text";
import {
  agesText,
  asKind,
  ask,
  codeOf,
  daysLeft,
  errText,
  kindInfo,
  ltUi as u,
  mediaUrl,
  modeName,
  phoneOk,
  postKindInfo,
  report,
  shareText,
  siteName,
  textProblem,
  youtubeEmbed,
  type Announcement,
} from "@/lib/learn-teach";

export const field =
  "min-h-12 w-full rounded-2xl border border-slate-200 bg-white/90 px-4 text-base shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
export const area =
  "min-h-24 w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
export const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 font-semibold text-white shadow-md shadow-indigo-200 transition active:scale-[0.98] disabled:opacity-50";
export const ghost =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 font-semibold text-slate-700 transition active:scale-[0.98] disabled:opacity-50";

export function Panel({
  title,
  icon,
  children,
  tone = "bg-white/80",
}: {
  title?: string;
  icon?: string;
  children: ReactNode;
  tone?: string;
}) {
  return (
    <section
      className={`space-y-3 rounded-3xl border border-white/70 p-4 shadow-sm backdrop-blur ${tone}`}
    >
      {title && (
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-slate-800">
          {icon && <span aria-hidden>{icon}</span>}
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function Err({ code }: { code: string | null }) {
  const { t } = useLang();
  return code ? (
    <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
      {t(errText(code))}
    </p>
  ) : null;
}

export function SignInPrompt({ next = "/learn-teach" }: { next?: "/learn-teach" | "/kids" }) {
  const { t } = useLang();
  return (
    <Link to="/auth" search={{ next } as never} className={`${primary} w-full`}>
      {t(u.signIn)}
    </Link>
  );
}

/** Checks a text field before sending (same rule as the database). */
export const problemOf = (...texts: string[]) =>
  texts.map((x) => textProblem(x)).find(Boolean) ?? null;

function Media({ a, signedIn }: { a: Announcement; signedIn: boolean }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (a.media_path && signedIn)
      void mediaUrl(a.media_path).then((x) => {
        if (live) setUrl(x);
      });
    return () => {
      live = false;
    };
  }, [a.media_path, signedIn]);
  const yt = a.link_url ? youtubeEmbed(a.link_url) : null;
  if (yt)
    return (
      <iframe
        title={a.title}
        src={yt}
        className="aspect-video w-full rounded-2xl"
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  if (a.link_url)
    return (
      <a href={a.link_url} target="_blank" rel="noopener noreferrer" className={`${ghost} w-full`}>
        ▶ {siteName(a.link_url)}
      </a>
    );
  if (!a.media_path) return null;
  if (!signedIn)
    return (
      <p className="rounded-2xl bg-slate-100 px-3 py-6 text-center text-sm text-slate-600">
        🎞 {t(u.watchSignIn)}
      </p>
    );
  if (!url) return <div className="aspect-video w-full animate-pulse rounded-2xl bg-slate-100" />;
  return (a.media_type ?? "").startsWith("video/") ? (
    <video
      src={url}
      controls
      playsInline
      preload="metadata"
      className="w-full rounded-2xl bg-black"
    />
  ) : (
    <img
      src={url}
      alt={a.title}
      className="max-h-80 w-full rounded-2xl object-cover"
      loading="lazy"
    />
  );
}

export function AnnouncementCard({
  a,
  signedIn,
  uid,
  onAsked,
  next = "/learn-teach",
}: {
  a: Announcement;
  signedIn: boolean;
  uid: string;
  onAsked?: () => void;
  next?: "/learn-teach" | "/kids";
}) {
  const { t, lang } = useLang();
  const k = kindInfo[asKind(a.teacher.kind)];
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(false);
  const pk = postKindInfo[a.kind] ?? postKindInfo.class;
  const share = () =>
    shareOut(shareText(a, `${window.location.origin}${a.for_kids ? "/kids" : "/learn-teach"}`));
  const ages = a.for_kids ? agesText(a, lang) : null;
  return (
    <article className="overflow-hidden rounded-3xl border border-white/80 bg-white shadow-sm">
      <div className={`bg-gradient-to-br ${k.tone} px-4 pb-3 pt-4`}>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <span aria-hidden>{pk.icon}</span>
          {t(pk.name)}
          {a.is_free && (
            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] text-white">
              {t(u.free)}
            </span>
          )}
          {a.for_kids && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] normal-case text-amber-950">
              🎈 {ages ?? t(u.kidsTag)}
            </span>
          )}
          <span className="ml-auto font-normal normal-case">
            {daysLeft(a.expires_at)} {t(u.daysLeft)}
          </span>
        </div>
        <h3 className="mt-1 font-display text-2xl font-semibold leading-tight text-slate-900">
          {a.title}
        </h3>
        {a.when_text && (
          <p className="mt-1 text-base font-medium text-slate-700">🗓 {a.when_text}</p>
        )}
      </div>
      <div className="space-y-3 p-4">
        <Media a={a} signedIn={signedIn} />
        {a.body && <p className="whitespace-pre-line text-slate-700">{a.body}</p>}
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-2xl"
          >
            {k.icon}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{a.teacher.name}</p>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
              {(a.town || a.teacher.town) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden className="h-3.5 w-3.5" />
                  {a.town || a.teacher.town}
                </span>
              )}
              {a.teacher.modes.map((m) => (
                <span key={m}>· {t(modeName[m])}</span>
              ))}
              {a.seats && (
                <span className="inline-flex items-center gap-1">
                  · <Users aria-hidden className="h-3.5 w-3.5" />
                  {a.seats}
                </span>
              )}
            </p>
          </div>
        </div>
        {a.teacher.subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {a.teacher.subjects.map((s) => (
              <span
                key={s}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {s}
              </span>
            ))}
          </div>
        )}
        {a.mine ? null : open ? (
          signedIn ? (
            <AskForm
              a={a}
              onDone={() => {
                setOpen(false);
                onAsked?.();
              }}
              onCancel={() => setOpen(false)}
            />
          ) : (
            <SignInPrompt next={next} />
          )
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(true)} className={`${primary} flex-1`}>
              {t(u.askJoin)}
            </button>
            <button type="button" onClick={share} aria-label={t(u.share)} className={ghost}>
              <Share2 aria-hidden className="h-5 w-5" />
            </button>
            {signedIn && uid && (
              <button
                type="button"
                disabled={reported}
                aria-label={t(u.report)}
                className={ghost}
                onClick={() => {
                  void report(a.id, "other")
                    .then(() => setReported(true))
                    .catch(() => setReported(true));
                }}
              >
                <Flag aria-hidden className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {reported && <p className="text-sm text-slate-600">{t(u.reported)}</p>}
      </div>
    </article>
  );
}

const NAME_KEY = "rxf-lt-name";
export const savedName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
export const keepName = (n: string) => {
  try {
    localStorage.setItem(NAME_KEY, n);
  } catch {
    /* private mode */
  }
};

function AskForm({
  a,
  onDone,
  onCancel,
}: {
  a: Announcement;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(savedName());
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [child, setChild] = useState(!!a.for_kids);
  const [err, setErr] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: () => ask(a.id, name, note, phone, child),
    onSuccess: () => {
      keepName(name.trim());
      void qc.invalidateQueries({ queryKey: ["lt"] });
      onDone();
    },
    onError: (e) => setErr(codeOf(e)),
  });
  const local =
    name.trim().length < 2 ? "bad_name" : !phoneOk(phone) ? "bad_phone" : problemOf(name, note);
  return (
    <form
      className="space-y-2 rounded-2xl bg-indigo-50/60 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (local) setErr(local);
        else send.mutate();
      }}
    >
      <input
        className={field}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t(u.yourName)}
        aria-label={t(u.yourName)}
        maxLength={40}
      />
      <label
        className={`flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 ${a.for_kids ? "hidden" : ""}`}
      >
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={child}
          onChange={(e) => setChild(e.target.checked)}
        />
        {t(u.forChild)}
      </label>
      {child && <p className="text-sm text-slate-600">{t(u.childNote)}</p>}
      <input
        className={field}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t(u.note)}
        aria-label={t(u.note)}
        maxLength={300}
      />
      <input
        className={field}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={t(u.myPhone)}
        aria-label={t(u.myPhone)}
        inputMode="tel"
        maxLength={20}
      />
      <Err code={err} />
      <div className="flex gap-2">
        <button type="submit" disabled={send.isPending} className={`${primary} flex-1`}>
          {t(u.send)}
        </button>
        <button type="button" onClick={onCancel} className={ghost}>
          {t(u.cancel)}
        </button>
      </div>
    </form>
  );
}
