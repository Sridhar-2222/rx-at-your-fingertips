// Learn & Teach page: a welcoming opening with two doors, then the feed of announcements for everyone.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search, ShieldCheck } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import { browse, KINDS, kindInfo, loadMy, ltUi as u, type Kind } from "@/lib/learn-teach";
import { LearnExtras } from "./lt-learn";
import { TeachDoor } from "./lt-teach";
import { AnnouncementCard, ghost, Panel, SignInPrompt } from "./lt-ui";

type Door = "home" | "learn" | "teach";
const DOOR_KEY = "rxf-lt-door";
const readDoor = (): Door => {
  try {
    const d = localStorage.getItem(DOOR_KEY);
    return d === "learn" || d === "teach" ? d : "home";
  } catch {
    return "home";
  }
};
const keepDoor = (d: Door) => {
  try {
    localStorage.setItem(DOOR_KEY, d);
  } catch {
    /* private mode */
  }
};

export function LearnTeach() {
  const { t } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const [door, setDoor] = useState<Door>("home");
  useEffect(() => setDoor(readDoor()), []);
  const go = (d: Door) => {
    setDoor(d);
    keepDoor(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [kind, setKind] = useState<Kind | "">("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const h = setTimeout(() => setQuery(q.trim()), 350);
    return () => clearTimeout(h);
  }, [q]);
  const feed = useQuery({
    queryKey: ["lt", "feed", kind, query, uid],
    queryFn: () => browse(kind, query),
  });
  const my = useQuery({ queryKey: ["lt", "my", uid], queryFn: loadMy, enabled: !!uid });

  return (
    <div className="space-y-5">
      {door === "home" ? (
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-100 via-rose-50 to-amber-100 px-5 pb-6 pt-7 shadow-sm">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-6 -top-4 select-none text-7xl opacity-30"
          >
            🎶
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-3 left-3 select-none text-6xl opacity-20"
          >
            📚
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-slate-900">
            {t(u.title)}
          </h1>
          <p className="mt-2 max-w-md text-lg text-slate-700">{t(u.tagline)}</p>
          <div className="relative z-10 mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => go("learn")}
              className="group flex min-h-28 items-center gap-4 rounded-3xl bg-white/90 p-4 text-left shadow-md transition active:scale-[0.98]"
            >
              <span
                aria-hidden
                className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-4xl"
              >
                🎓
              </span>
              <span>
                <span className="block font-display text-2xl font-semibold text-slate-900">
                  {t(u.learnDoor)}
                </span>
                <span className="text-slate-600">{t(u.learnDoorSub)}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => go("teach")}
              className="group flex min-h-28 items-center gap-4 rounded-3xl bg-white/90 p-4 text-left shadow-md transition active:scale-[0.98]"
            >
              <span
                aria-hidden
                className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-4xl"
              >
                🎤
              </span>
              <span>
                <span className="block font-display text-2xl font-semibold text-slate-900">
                  {t(u.teachDoor)}
                </span>
                <span className="text-slate-600">{t(u.teachDoorSub)}</span>
              </span>
            </button>
          </div>
        </header>
      ) : (
        <header className="flex items-center gap-3">
          <button type="button" onClick={() => go("home")} aria-label={t(u.back)} className={ghost}>
            <ArrowLeft aria-hidden className="h-5 w-5" />
          </button>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            {door === "learn" ? `🎓 ${t(u.learnDoor)}` : `🎤 ${t(u.teachDoor)}`}
          </h1>
        </header>
      )}

      <p className="flex items-start gap-2 rounded-2xl bg-white/70 px-4 py-3 text-sm text-slate-700">
        <ShieldCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
        {t(u.safety)}
      </p>

      {door === "teach" &&
        (!uid ? (
          <Panel>
            <SignInPrompt />
          </Panel>
        ) : my.isLoading ? (
          <Loading />
        ) : my.error ? (
          <LoadFailed onRetry={() => void my.refetch()} />
        ) : my.data ? (
          <TeachDoor my={my.data} uid={uid} />
        ) : null)}
      {door === "learn" && uid && my.data && <LearnExtras my={my.data} />}

      {door !== "teach" && (
        <section className="space-y-3" aria-labelledby="lt-feed">
          <h2 id="lt-feed" className="font-display text-2xl font-semibold text-slate-800">
            {t(u.fresh)}
          </h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <button
              type="button"
              onClick={() => setKind("")}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${kind === "" ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}
            >
              {t(u.all)}
            </button>
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-semibold ${kind === k ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}
              >
                {kindInfo[k].icon} {t(kindInfo[k].name)}
              </button>
            ))}
          </div>
          <label className="relative block">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t(u.search)}
              aria-label={t(u.search)}
              className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-base shadow-sm outline-none focus:border-indigo-400"
            />
          </label>
          {feed.isLoading ? (
            <Loading />
          ) : feed.error ? (
            <LoadFailed onRetry={() => void feed.refetch()} />
          ) : (feed.data ?? []).length === 0 ? (
            <div className="rounded-3xl bg-white/80 p-6 text-center">
              <p className="text-4xl" aria-hidden>
                🌱
              </p>
              <p className="mt-2 text-slate-700">{t(u.nothing)}</p>
              {door === "home" && (
                <button type="button" onClick={() => go("learn")} className={`${ghost} mt-3`}>
                  {t(u.wantTitle)}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {(feed.data ?? []).map((a) => (
                <AnnouncementCard key={a.id} a={a} signedIn={!!uid} uid={uid} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
