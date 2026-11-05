import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { CalendarDays, MapPin, Megaphone, Phone, Siren } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  addDays,
  annErrorText,
  annUi,
  ANN_KINDS,
  dateRange,
  draftError,
  isAnnKind,
  kindLabel,
  serverError,
  type AnnDraft,
  type AnnError,
  type AnnKind,
} from "@/lib/announcements";

export const Route = createFileRoute("/_authenticated/announcements")({
  head: () => ({
    meta: [
      { title: "Health announcements — Rx Fingertip" },
      {
        name: "description",
        content:
          "Free OPD, health camps, vaccination drives and emergency notices from doctors and hospitals.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AnnouncementsPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** Clinic (doctor) and hospital workspaces where the person is owner or admin. */
async function loadPublisherWorkspaces() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("signin");
  const { data, error } = await supabase
    .from("business_members")
    .select("business_id, role, businesses(legal_name, kind)")
    .eq("user_id", u.user.id);
  if (error) throw error;
  return (data ?? [])
    .filter(
      (m) =>
        (m.role === "owner" || m.role === "admin") &&
        ["clinic", "hospital"].includes(m.businesses?.kind ?? ""),
    )
    .map((m) => ({ id: m.business_id, name: m.businesses?.legal_name ?? "" }));
}

function AnnouncementsPage() {
  const { t } = useLang();
  const mine = useQuery({ queryKey: ["ann-publisher"], queryFn: loadPublisherWorkspaces });
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <BackHome />
        <header className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Megaphone aria-hidden className="h-8 w-8" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-primary sm:text-3xl">
              {t(annUi.title)}
            </h1>
            <p className="text-muted-foreground">{t(annUi.intro)}</p>
          </div>
        </header>
        {mine.data && mine.data.length > 0 && <Publisher workspaces={mine.data} />}
        <Feed />
      </div>
    </SiteShell>
  );
}

function Feed() {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["ann-feed"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_care_announcements");
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <section className="space-y-3" aria-live="polite">
      <h2 className="text-xl font-bold text-primary">{t(annUi.current)}</h2>
      {q.isLoading && <Loading />}
      {q.error && <LoadFailed onRetry={() => q.refetch()} />}
      {q.data?.length === 0 && <p className="rounded-xl border bg-card p-4">{t(annUi.none)}</p>}
      <ul className="space-y-3">
        {q.data?.map((a) => {
          const emergency = a.kind === "emergency";
          return (
            <li
              key={a.id}
              className={`space-y-2 rounded-2xl border-2 p-4 ${emergency ? "border-destructive bg-destructive/10" : "border-primary/20 bg-card"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold ${emergency ? "bg-destructive text-destructive-foreground" : "bg-primary/10 text-primary"}`}
                >
                  {emergency && <Siren aria-hidden className="h-3.5 w-3.5" />}
                  {isAnnKind(a.kind) ? t(kindLabel[a.kind]) : a.kind}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold">
                  <CalendarDays aria-hidden className="h-4 w-4" />
                  {dateRange(a.starts_on, a.ends_on)}
                </span>
              </div>
              <h3
                className={`text-lg font-bold leading-snug ${emergency ? "text-destructive" : "text-primary"}`}
              >
                {a.title}
              </h3>
              <p className="whitespace-pre-line break-words">{a.body}</p>
              <p className="text-sm text-muted-foreground">
                {t(annUi.by)}: <b>{a.publisher}</b>
                {a.town && (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <MapPin aria-hidden className="h-3.5 w-3.5" />
                    {a.town}
                  </span>
                )}
              </p>
              {a.contact_phone && (
                <a
                  href={`tel:${a.contact_phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-primary px-3 font-semibold text-primary"
                >
                  <Phone aria-hidden className="h-4 w-4" />
                  {t(annUi.call)} {a.contact_phone}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Publisher({ workspaces }: { workspaces: { id: string; name: string }[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const blank = (): AnnDraft => ({
    kind: "free_opd",
    title: "",
    body: "",
    town: "",
    phone: "",
    startsOn: today(),
    endsOn: addDays(today(), 1),
  });
  const [biz, setBiz] = useState(workspaces[0]!.id);
  const [d, setD] = useState<AnnDraft>(blank);
  const [confirmEr, setConfirmEr] = useState(false);
  const [err, setErr] = useState<AnnError | null>(null);
  const [done, setDone] = useState(false);
  const set = (patch: Partial<AnnDraft>) => {
    setD((x) => ({ ...x, ...patch }));
    setDone(false);
  };

  const publish = useMutation({
    mutationFn: async () => {
      const problem = draftError(d, today(), confirmEr);
      if (problem) throw new Error(problem);
      const { error } = await supabase.rpc("publish_care_announcement", {
        p_business: biz,
        p_kind: d.kind,
        p_title: d.title.trim(),
        p_body: d.body.trim(),
        p_town: d.town.trim(),
        p_phone: d.phone.trim(),
        p_starts_on: d.startsOn,
        p_ends_on: d.endsOn,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setErr(null);
      setDone(true);
      setD(blank());
      setConfirmEr(false);
      void qc.invalidateQueries({ queryKey: ["ann-feed"] });
      void qc.invalidateQueries({ queryKey: ["ann-mine"] });
    },
    onError: (e: Error) => {
      setDone(false);
      setErr(
        (annErrorText as Record<string, unknown>)[e.message]
          ? (e.message as AnnError)
          : serverError(e.message),
      );
    },
  });

  return (
    <section className="space-y-4">
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          publish.mutate();
        }}
        className="space-y-3 rounded-2xl border-2 bg-card p-4"
      >
        <h2 className="text-xl font-bold text-primary">{t(annUi.publishTitle)}</h2>
        <p className="text-sm text-muted-foreground">{t(annUi.publishIntro)}</p>
        {workspaces.length > 1 && (
          <label className="block font-semibold">
            {t(annUi.workspace)}
            <select value={biz} onChange={(e) => setBiz(e.target.value)} className={input}>
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block font-semibold">
          {t(annUi.kind)}
          <select
            value={d.kind}
            onChange={(e) => {
              const k = e.target.value as AnnKind;
              set({ kind: k, ...(k === "emergency" ? { endsOn: addDays(d.startsOn, 1) } : {}) });
            }}
            className={input}
          >
            {ANN_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(kindLabel[k])}
              </option>
            ))}
          </select>
        </label>
        {d.kind === "emergency" && (
          <div className="space-y-2 rounded-xl border-2 border-destructive bg-destructive/10 p-3">
            <p className="text-sm font-semibold">{t(annUi.emergencyNote)}</p>
            <label className="flex items-start gap-2 font-semibold">
              <input
                type="checkbox"
                checked={confirmEr}
                onChange={(e) => setConfirmEr(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0"
              />
              {t(annUi.confirmEmergency)}
            </label>
          </div>
        )}
        <label className="block font-semibold">
          {t(annUi.noticeTitle)}
          <input
            value={d.title}
            onChange={(e) => set({ title: e.target.value })}
            maxLength={120}
            required
            className={input}
          />
        </label>
        <label className="block font-semibold">
          {t(annUi.body)}
          <textarea
            value={d.body}
            onChange={(e) => set({ body: e.target.value })}
            maxLength={1000}
            required
            rows={4}
            className={`${input} py-2`}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(annUi.starts)}
            <input
              type="date"
              value={d.startsOn}
              min={today()}
              onChange={(e) => set({ startsOn: e.target.value })}
              required
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(annUi.ends)}
            <input
              type="date"
              value={d.endsOn}
              min={d.startsOn}
              onChange={(e) => set({ endsOn: e.target.value })}
              required
              className={input}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0 font-semibold">
            {t(annUi.town)}
            <input
              value={d.town}
              onChange={(e) => set({ town: e.target.value })}
              maxLength={80}
              className={input}
            />
          </label>
          <label className="block min-w-0 font-semibold">
            {t(annUi.phone)}
            <input
              type="tel"
              value={d.phone}
              onChange={(e) => set({ phone: e.target.value })}
              maxLength={20}
              className={input}
            />
          </label>
        </div>
        {err && (
          <p role="alert" className="font-semibold text-destructive">
            {t(annErrorText[err])}
          </p>
        )}
        {done && (
          <p role="status" className="font-semibold text-primary">
            {t(annUi.published)}
          </p>
        )}
        <button
          disabled={publish.isPending}
          className={`min-h-12 w-full rounded-xl font-bold disabled:opacity-60 ${d.kind === "emergency" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
        >
          {publish.isPending ? t(annUi.publishing) : t(annUi.publish)}
        </button>
      </form>
      <MyNotices ids={workspaces.map((w) => w.id)} />
    </section>
  );
}

function MyNotices({ ids }: { ids: string[] }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ann-mine", ids],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("care_announcements")
        .select("id, kind, title, starts_on, ends_on, status")
        .in("business_id", ids)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
  const [err, setErr] = useState<AnnError | null>(null);
  const withdraw = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("withdraw_care_announcement", { p_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setErr(null);
      void qc.invalidateQueries({ queryKey: ["ann-mine"] });
      void qc.invalidateQueries({ queryKey: ["ann-feed"] });
    },
    onError: (e: Error) => setErr(serverError(e.message)),
  });
  if (!q.data?.length) return q.error ? <LoadFailed onRetry={() => q.refetch()} /> : null;
  const now = today();
  return (
    <div className="space-y-2">
      <h2 className="text-xl font-bold text-primary">{t(annUi.mine)}</h2>
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {t(annErrorText[err])}
        </p>
      )}
      <ul className="space-y-2">
        {q.data.map((a) => {
          const state =
            a.status === "withdrawn" ? annUi.withdrawn : a.ends_on < now ? annUi.ended : annUi.live;
          const canWithdraw = a.status === "published" && a.ends_on >= now;
          return (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold">{a.title}</p>
                <p className="text-sm text-muted-foreground">
                  {isAnnKind(a.kind) ? t(kindLabel[a.kind]) : a.kind} ·{" "}
                  {dateRange(a.starts_on, a.ends_on)} · <b>{t(state)}</b>
                </p>
              </div>
              {canWithdraw && (
                <button
                  type="button"
                  disabled={withdraw.isPending}
                  onClick={() => {
                    if (window.confirm(t(annUi.confirmWithdraw))) withdraw.mutate(a.id);
                  }}
                  className="min-h-11 rounded-lg border-2 border-destructive px-3 text-sm font-semibold text-destructive"
                >
                  {t(annUi.withdraw)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
