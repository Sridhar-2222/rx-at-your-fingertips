// Temple Doorway screen: Darshan (live now, poojas coming up, temples, open a code) · Temples (search, each temple's
// page) · Share (darshan, video, visit, pooja) · My Store (the devotee's vault). Links: ?e=TD-XXXXXX opens an event,
// ?t=<temple id> a temple, ?c=<one-time code from WhatsApp> signs this phone in.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import {
  browse,
  claim,
  codeOf,
  keepKey,
  loadMe,
  readKey,
  signOut,
  tu,
  type TempleFull,
} from "@/lib/temple";
import { TempleDecorPage } from "./temple-decor-page";
import { TemplePujariPage } from "./temple-pujari-page";
import { pj } from "@/lib/temple-pujari";
import { TempleEventView } from "./temple-event";
import { TempleForm, TemplePlace } from "./temple-place";
import { TempleShare } from "./temple-share";
import { TempleStore } from "./temple-store";
import { NityaBhakti } from "./nitya-bhakti";
import {
  Card,
  Empty,
  EventCard,
  field,
  Garland,
  Note,
  primary,
  Section,
  SignInCard,
  soft,
  TempleStyles,
  TempleTile,
} from "./temple-ui";

type Tab = "home" | "temples" | "share" | "store" | "nitya";
type View =
  | { tab: Tab }
  | { event: string }
  | { temple: string }
  | { form: TempleFull | null }
  | { decor: string }
  | { pujari: true };

function viewFromUrl(): View {
  if (typeof window === "undefined") return { tab: "home" };
  const q = new URLSearchParams(window.location.search);
  const d = q.get("d") ?? "";
  if (/^[0-9a-f]{32,64}$/.test(d)) return { decor: d };
  if (q.get("p") === "1") return { pujari: true };
  const e = codeOf(q.get("e") ?? "");
  if (e) return { event: e };
  const t = q.get("t") ?? "";
  if (/^[0-9a-f-]{36}$/.test(t)) return { temple: t };
  const tab = q.get("tab");
  return { tab: tab === "temples" || tab === "share" || tab === "store" || tab === "nitya" ? tab : "home" };
}
function urlOf(v: View): string {
  if ("pujari" in v) return "/temple?p=1";
  if ("decor" in v) return `/temple?d=${v.decor}`;
  if ("event" in v) return `/temple?e=${v.event}`;
  if ("temple" in v) return `/temple?t=${v.temple}`;
  if ("tab" in v && v.tab !== "home") return `/temple?tab=${v.tab}`;
  return "/temple";
}

export function TempleScreen() {
  const { t } = useLang();
  const qc = useQueryClient();
  const [key, setKey] = useState<string | null>(null);
  const [view, setView] = useState<View>({ tab: "home" });
  const [banner, setBanner] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [code, setCode] = useState("");
  const [find, setFind] = useState("");

  // First open: device key, the view from the address, and the one-time WhatsApp code (swapped once, then removed).
  useEffect(() => {
    setKey(readKey());
    setView(viewFromUrl());
    const c = new URLSearchParams(window.location.search).get("c");
    const toPujari = new URLSearchParams(window.location.search).get("p") === "1";
    if (c && /^[0-9a-f]{24}$/.test(c)) {
      setClaiming(true);
      void claim(c)
        .then((r) => {
          keepKey(r.token);
          setKey(r.token);
          setBanner({ tone: "ok", text: `🙏 ${t(tu.signedInAs)} ${r.name ?? ""}` });
          setView(toPujari ? { pujari: true } : { tab: "store" });
        })
        .catch(() => setBanner({ tone: "warn", text: t(tu.linkUsed) }))
        .finally(() => {
          setClaiming(false);
          window.history.replaceState(null, "", toPujari ? "/temple?p=1" : "/temple?tab=store");
        });
    }
    const pop = () => setView(viewFromUrl());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    window.history.pushState(null, "", urlOf(v));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const feed = useQuery({ queryKey: ["temple", "browse"], queryFn: browse, refetchInterval: 30000, refetchIntervalInBackground: false });
  const me = useQuery({
    queryKey: ["temple", "me", key],
    queryFn: () => loadMe(key!),
    enabled: !!key,
    retry: false,
  });
  useEffect(() => {
    if (me.error && /not_signed_in/.test(String((me.error as Error).message))) {
      keepKey(null);
      setKey(null);
    }
  }, [me.error]);

  const myIds = useMemo(() => new Set((me.data?.temples ?? []).map((x) => x.id)), [me.data]);
  const temples = useMemo(() => feed.data?.temples ?? [], [feed.data]);
  const shown = useMemo(() => {
    const f = find.trim().toLowerCase();
    return f
      ? temples.filter((x) => [x.name, x.town, x.deity].some((s) => s?.toLowerCase().includes(f)))
      : temples;
  }, [temples, find]);

  const tab: Tab | null = "tab" in view ? view.tab : null;
  const tabs: [Tab, string, string][] = [
    ["home", "🪔", t(tu.tabHome)],
    ["temples", "🛕", t(tu.tabTemples)],
    ["share", "📹", t(tu.tabShare)],
    ["store", "🌸", t(tu.tabStore)],
  ];
  const out = async () => {
    if (key) await signOut(key).catch(() => {});
    keepKey(null);
    setKey(null);
    qc.removeQueries({ queryKey: ["temple", "me"] });
    go({ tab: "home" });
  };

  return (
    <div className="space-y-5 pb-24">
      <TempleStyles />
      <Garland />
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => go({ tab: "home" })}
          className="font-display text-xl font-semibold text-orange-800"
        >
          🛕 {t(tu.title)}
        </button>
      </div>
      {claiming && <Note>{t(tu.signingIn)}</Note>}
      {banner && <Note tone={banner.tone === "info" ? "info" : banner.tone}>{banner.text}</Note>}

      {"pujari" in view && (
        <TemplePujariPage keyId={key} temples={temples} onBack={() => go({ tab: "home" })} />
      )}
      {"decor" in view && <TempleDecorPage token={view.decor} onBack={() => go({ tab: "home" })} />}
      {"event" in view && (
        <TempleEventView
          code={view.event}
          keyId={key}
          onBack={() => (window.history.length > 1 ? window.history.back() : go({ tab: "home" }))}
          onTemple={(id) => go({ temple: id })}
        />
      )}
      {"temple" in view && (
        <TemplePlace
          id={view.temple}
          mine={myIds.has(view.temple)}
          onBack={() =>
            window.history.length > 1 ? window.history.back() : go({ tab: "temples" })
          }
          onEvent={(c) => go({ event: c })}
          onEdit={(x) => go({ form: x })}
        />
      )}
      {"form" in view &&
        (key ? (
          <TempleForm keyId={key} start={view.form} onDone={(id) => go({ temple: id })} />
        ) : (
          <SignInCard />
        ))}

      {tab === "home" && (
        <div className="space-y-6">
          <header className="td-kolam relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100 px-5 pb-6 pt-7 text-center shadow-sm">
            <div
              aria-hidden
              className="pointer-events-none absolute -left-2 top-2 text-5xl opacity-40"
            >
              🔔
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute -right-2 top-2 text-5xl opacity-40"
            >
              🔔
            </div>
            <p className="text-6xl">
              <span className="td-flame">🪔</span>
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-800">
              {t(tu.title)}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-lg text-stone-700">
              {me.data?.name ? `${t(tu.namaskaram)} ${me.data.name} 🙏 · ` : ""}
              {t(tu.tagline)}
            </p>
          </header>

          <button type="button" className={`${primary} w-full`} onClick={() => go({ tab: "nitya" })}>🪔 నిత్య చింతన · Nitya Chintana</button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={soft} onClick={() => { document.getElementById("temple-live")?.scrollIntoView({ behavior: "smooth" }); void feed.refetch(); }}>🔴 {t(tu.liveNow)}</button>
            <button type="button" className={soft} onClick={() => go({ tab: "share" })}>📹 {t(tu.tabShare)}</button>
            <button type="button" className={soft} onClick={() => go({ tab: "temples" })}>🛕 {t(tu.tabTemples)}</button>
            <button type="button" className={soft} onClick={() => go({ pujari: true })}>🙏 {t(pj.title)}</button>
          </div>
          <div id="temple-live" className="scroll-mt-4">
          <Section icon="🔴" title={t(tu.liveNow)}>
            {feed.isLoading ? (
              <Loading />
            ) : feed.isError ? (
              <LoadFailed onRetry={() => void feed.refetch()} />
            ) : feed.data?.live.length ? (
              <div className="space-y-2">
                {feed.data.live.map((e) => (
                  <EventCard key={e.code} e={e} onOpen={() => e.code && go({ event: e.code })} />
                ))}
              </div>
            ) : (
              <Empty>{t(tu.noLive)}</Empty>
            )}
          </Section>

          </div>

          {!!feed.data?.soon.length && (
            <Section icon="🪔" title={t(tu.soon)}>
              <div className="space-y-2">
                {feed.data.soon.map((e) => (
                  <EventCard key={e.code} e={e} onOpen={() => e.code && go({ event: e.code })} />
                ))}
              </div>
            </Section>
          )}

          <Card className="space-y-2">
            <label htmlFor="td-code" className="block font-semibold text-stone-800">
              🔑 {t(tu.haveCode)}
            </label>
            <div className="flex gap-2">
              <input
                id="td-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t(tu.codeHint)}
                autoCapitalize="characters"
                className={field}
              />
              <button
                type="button"
                className={primary}
                onClick={() => {
                  const c = codeOf(code);
                  if (c) go({ event: c });
                  else setBanner({ tone: "warn", text: t(tu.badCode) });
                }}
              >
                {t(tu.open)}
              </button>
            </div>
          </Card>

          <Section
            icon="🛕"
            title={t(tu.temples)}
            right={
              temples.length > 6 ? (
                <button
                  type="button"
                  className="text-sm font-semibold text-orange-700"
                  onClick={() => go({ tab: "temples" })}
                >
                  {t(tu.allTemples)} →
                </button>
              ) : undefined
            }
          >
            {temples.length ? (
              <div className="grid grid-cols-2 gap-3">
                {temples.slice(0, 6).map((x) => (
                  <TempleTile key={x.id} x={x} onOpen={() => go({ temple: x.id })} />
                ))}
              </div>
            ) : (
              !feed.isLoading && <Empty>{t(tu.noTemples)}</Empty>
            )}
          </Section>

          {key && (
            <button
              type="button"
              onClick={() => go({ pujari: true })}
              className={`${soft} w-full justify-start`}
            >
              🙏 {t(pj.title)} — {t(pj.intro)}
            </button>
          )}

          {!key && <SignInCard />}
        </div>
      )}

      {tab === "nitya" && <NityaBhakti />}

      {tab === "temples" && (
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-semibold text-stone-800">🛕 {t(tu.temples)}</h1>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400"
            />
            <input
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder={t(tu.search)}
              className={`${field} pl-11`}
            />
          </div>
          {feed.isLoading ? (
            <Loading />
          ) : shown.length ? (
            <div className="grid grid-cols-2 gap-3">
              {shown.map((x) => (
                <TempleTile key={x.id} x={x} onOpen={() => go({ temple: x.id })} />
              ))}
            </div>
          ) : (
            <Empty>{t(tu.noTemples)}</Empty>
          )}
          {key ? (
            <button type="button" className={`${soft} w-full`} onClick={() => go({ form: null })}>
              ➕ {t(tu.addTemple)}
            </button>
          ) : (
            <SignInCard compact />
          )}
        </div>
      )}

      {tab === "share" &&
        (key ? (
          <TempleShare
            keyId={key}
            name={me.data?.name ?? null}
            temples={temples}
            onOpen={(c) => go({ event: c })}
          />
        ) : (
          <SignInCard />
        ))}

      {tab === "store" &&
        (!key ? (
          <SignInCard />
        ) : me.isLoading ? (
          <Loading />
        ) : me.isError ? (
          <LoadFailed onRetry={() => void me.refetch()} />
        ) : me.data ? (
          <TempleStore
            me={me.data}
            keyId={key}
            onEvent={(c) => go({ event: c })}
            onTemple={(id) => go({ temple: id })}
            onAddTemple={() => go({ form: null })}
            onEditTemple={(x) => go({ form: x })}
            onSignOut={() => void out()}
          />
        ) : null)}

      <p className="pt-4 text-center text-xs text-stone-500">{t(tu.footer)}</p>

      <nav
        aria-label="Temple"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-amber-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {tabs.map(([id, icon, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => go({ tab: id })}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${tab === id ? "text-orange-700" : "text-stone-500"}`}
            >
              <span aria-hidden className={`text-2xl transition ${tab === id ? "scale-110" : ""}`}>
                {icon}
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
