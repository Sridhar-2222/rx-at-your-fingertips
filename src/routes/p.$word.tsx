// One Match page (owner, 27 Nov 2026: "Start building 1", first page Health Jobs). Public: page card + open posts.
// Signed in: Me (join / my card), side A: Post + My posts + People, side B: My applications. Staff: Run page.
// Data rules live in the database (20261127050000_match_skeleton); this screen only shows what it returns.
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useAppManifest } from "@/components/app-install";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { mx, type MxMine } from "@/lib/mx-data";
import { MATCH_BRAND, pageName, sideLabel, type MxPage } from "@/lib/mx";
import { Feed } from "@/components/match/feed";
import { JoinCard } from "@/components/match/join";
import { CardExtras } from "@/components/match/card-extras";
import { VaultReady } from "@/components/match/vault-ready";
import { MyPosts, NewPost, People } from "@/components/match/posts";
import { MyApplications } from "@/components/match/applications";
import { AdminPanel } from "@/components/match/admin";
import { Note } from "@/components/match/ui";
import { RoleStart, StaffSwitch } from "@/components/match/role-start";
import type { Side } from "@/lib/mx";

type Tab = "feed" | "me" | "post" | "people" | "apps" | "admin";
// "start" = the opening: only the two role buttons (owner, 27 Nov 2026). Not a link target.
type View = Tab | "start";
const TABS: Tab[] = ["feed", "me", "post", "people", "apps", "admin"];
export const Route = createFileRoute("/p/$word")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; side?: "a" | "b" } => ({
    ...(TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
    ...(s["side"] === "a" || s["side"] === "b" ? { side: s["side"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Fingertip Pages" }] }),
  component: MatchPage,
});

function MatchPage() {
  useAppManifest("/apps/pages.webmanifest");
  const { word } = Route.useParams();
  const search = Route.useSearch();
  const { t, lang } = useLang();
  const te = lang === "te";
  const [page, setPage] = useState<MxPage | null | undefined>(undefined);
  const [uid, setUid] = useState<string | null>(null);
  const [mine, setMine] = useState<MxMine | null>(null);
  // A bot link (?tab=me&side=b) survives sign-in: the wish is kept on this phone for this page word, then used once.
  const intentKey = `rxf-mx-intent:${word.toUpperCase()}`;
  const navigate = useNavigate();
  const [wish, setWish] = useState<{ tab?: Tab | undefined; side?: "a" | "b" | undefined }>(() => {
    if (search.side || search.tab) { try { localStorage.setItem(intentKey, JSON.stringify({ tab: search.tab, side: search.side })); } catch { /* private mode */ } return { tab: search.tab, side: search.side }; }
    try { return JSON.parse(localStorage.getItem(intentKey) ?? "{}") as { tab?: Tab | undefined; side?: "a" | "b" | undefined }; } catch { return {}; }
  });
  const [tab, setTab] = useState<View>(wish.tab ?? "start");
  const [err, setErr] = useState("");

  async function loadPage() {
    try { setPage(await mx.page(word)); } catch { setErr(t({ en: "Couldn't open the page. Check the internet and try again.", te: "పేజీ తెరవలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి." })); setPage(null); }
  }
  async function loadMine(p: MxPage | null | undefined = page) {
    if (!p || !uid) return setMine(null);
    try { setMine(await mx.my(p.id)); } catch { setMine(null); }
  }
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
    void loadPage();
  }, [word]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void loadMine(); }, [page?.id, uid]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once signed in and joined, the kept wish has done its job.
  useEffect(() => { if (mine?.me) { try { localStorage.removeItem(intentKey); } catch { /* ignore */ } } }, [mine?.me, intentKey]);

  if (page === undefined) return <SiteShell brand={MATCH_BRAND}><p className="flex justify-center p-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></p></SiteShell>;
  if (page === null) return (
    <SiteShell brand={MATCH_BRAND}><main className="mx-auto max-w-xl space-y-3 p-6 text-center">
      {err ? <Note bad>{err}</Note> : <p className="text-lg">{t({ en: "Page not found.", te: "పేజీ కనబడలేదు." })}</p>}
      <Link to="/p" className="inline-block text-primary underline">{t({ en: "Fingertip Pages", te: "ఫింగర్‌టిప్ పేజీలు" })}</Link>
    </main></SiteShell>
  );

  const me = mine?.me ?? null;
  const tabs: [Tab, { en: string; te: string }][] = [
    ["feed", { en: "💼 Jobs", te: "💼 ఉద్యోగాలు" }],
    ...(uid ? [["me", me ? { en: "👤 My card", te: "👤 నా కార్డ్" } : { en: "➕ Join", te: "➕ చేరండి" }] as [Tab, { en: string; te: string }]] : []),
    ...(me?.side === "a" ? [["post", { en: "📝 Post & applicants", te: "📝 పోస్ట్ & దరఖాస్తులు" }], ["people", { en: `🙋 ${page.b_label}`, te: `🙋 ${sideLabel(page, "b", true)}` }]] as [Tab, { en: string; te: string }][] : []),
    ...(me?.side === "b" ? [["apps", { en: "📋 My applications", te: "📋 నా దరఖాస్తులు" }]] as [Tab, { en: string; te: string }][] : []),
    ...(mine?.staff ? [["admin", { en: "⚙️ Run this page", te: "⚙️ పేజీ నిర్వహణ" }]] as [Tab, { en: string; te: string }][] : []),
  ];
  // The opening (role buttons) is only for people who have not joined yet.
  const shown: View = tab === "start" && !me ? "start" : tabs.some(([id]) => id === tab) ? tab : "feed";
  const reload = () => void loadMine();
  function pick(side: Side) {
    if (!uid) {
      try { localStorage.setItem(intentKey, JSON.stringify({ tab: "me", side })); } catch { /* private mode */ }
      void navigate({ to: "/auth", search: { next: `/p/${page!.word}` } });
      return;
    }
    setWish({ tab: "me", side });
    setTab("me");
  }

  return (
    <SiteShell brand={MATCH_BRAND}>
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <header className="space-y-1 text-center">
          <h1 className="font-display text-2xl font-bold">💼 {pageName(page, te)}</h1>
          {shown !== "start" && <p className="text-base text-muted-foreground">
            {[page.area, `${page.open_posts} ${t({ en: "open", te: "తెరిచినవి" })}`, `${page.members_b} ${sideLabel(page, "b", te)}`].filter(Boolean).join(" · ")}
          </p>}
          {shown !== "start" && page.fee_side && page.fee_note && <p className="text-sm">{t({ en: "Fee for", te: "ఫీజు:" })} {sideLabel(page, page.fee_side, te)}: {page.fee_note}{page.upi_id ? ` · UPI ${page.upi_id}` : ""}</p>}
        </header>
        {shown === "start" && <RoleStart page={page} onPick={pick} onJobs={() => setTab("feed")} />}
        {shown !== "start" && !uid && (
          <Link to="/auth" search={{ next: `/p/${page.word}` }} className="grid min-h-14 place-items-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
            {t({ en: "Sign in to join or post", te: "చేరడానికి లేదా పోస్ట్ చేయడానికి లాగిన్ అవ్వండి" })}
          </Link>
        )}
        {shown !== "start" && tabs.length > 1 && (
          <div className="grid grid-cols-2 gap-2">
            {tabs.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`min-h-12 rounded-xl border-2 text-base ${shown === id ? "border-primary bg-primary/10 font-bold" : ""}`}>{t(label)}</button>
            ))}
          </div>
        )}
        {shown === "feed" && <Feed page={page} me={me} signedIn={!!uid} />}
        {shown === "me" && uid && <>
          {me && <VaultReady side={me.side} />}
          {me && <CardExtras key={`x-${me.id}`} page={page} me={me} onDone={reload} />}
          {me && mine?.staff && <StaffSwitch page={page} me={me} onDone={reload} />}
          <JoinCard key={me ? `${me.id}-${me.side}` : `new-${wish.side ?? ""}`} page={page} me={me} initialSide={wish.side} onDone={reload} />
        </>}
        {shown === "post" && mine && <>{me?.status === "approved" ? <NewPost page={page} onDone={reload} /> : <Note>{t({ en: "The operator will approve you before you can post.", te: "పోస్ట్ చేయడానికి ముందు నిర్వాహకులు అనుమతిస్తారు." })}</Note>}<MyPosts mine={mine} onChange={reload} /></>}
        {shown === "people" && <People page={page} />}
        {shown === "apps" && mine && <MyApplications page={page} mine={mine} onChange={reload} />}
        {shown === "admin" && <AdminPanel page={page} onPageChange={() => void loadPage()} />}
      </main>
    </SiteShell>
  );
}
