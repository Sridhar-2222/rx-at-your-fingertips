// Groups home (owner, 30 Nov 2026): my groups, open groups to join, start a group. Names, never phone numbers.
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus, ShieldCheck, Users } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { codeOf, createGroup, errText, grUi as u, joinGroup, keepName, listGroups, myMemberships, savedName, textProblem, topicLabel, TOPICS } from "@/lib/groups";

export const Route = createFileRoute("/_authenticated/vault_/groups")({
  // Circles (2 Dec 2026) is the one home for groups; old links to /vault/groups open it. The threads stay at /vault/groups/$id.
  beforeLoad: () => { throw redirect({ to: "/circles" }); },
  head: () => ({ meta: [{ title: "Groups — Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: GroupsPage,
});

const field = "min-h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-base";

function GroupsPage() {
  const { t } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const qc = useQueryClient();
  const groups = useQuery({ queryKey: ["gr", "groups"], queryFn: listGroups });
  const mine = useQuery({ queryKey: ["gr", "mine", uid], queryFn: () => myMemberships(uid), enabled: !!uid });
  const [name, setName] = useState("");
  useEffect(() => setName(savedName()), []);
  const [err, setErr] = useState<string | null>(null);
  const nameProblem = name.trim().length < 2 ? "bad_display" : textProblem(name);
  const join = useMutation({
    mutationFn: (g: string) => joinGroup(g, name.trim()),
    onSuccess: () => { keepName(name.trim()); setErr(null); void qc.invalidateQueries({ queryKey: ["gr"] }); },
    onError: (e) => setErr(codeOf(e)),
  });
  const [form, setForm] = useState({ name: "", about: "", topic: "jobs", town: "" });
  const create = useMutation({
    mutationFn: () => createGroup({ ...form, display: name.trim() }),
    onSuccess: () => { keepName(name.trim()); setForm({ name: "", about: "", topic: "jobs", town: "" }); setErr(null); void qc.invalidateQueries({ queryKey: ["gr"] }); },
    onError: (e) => setErr(codeOf(e)),
  });
  const memberOf = new Set((mine.data ?? []).map((m) => m.group_id));
  const all = groups.data ?? [];
  const my = all.filter((g) => memberOf.has(g.id));
  const others = all.filter((g) => !memberOf.has(g.id) && g.is_open);

  return (
    <SiteShell brand={VAULT_BRAND}>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="flex items-center gap-2 font-display text-4xl font-semibold"><Users aria-hidden className="h-8 w-8" /> {t(u.title)}</h1>
        <p className="flex items-start gap-2 rounded-2xl border bg-card p-3 text-sm"><ShieldCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />{t(u.safety)}</p>
        {groups.isLoading || mine.isLoading ? <Loading /> : groups.error ? <LoadFailed onRetry={() => void groups.refetch()} /> : (
          <>
            {my.length > 0 && (
              <section className="space-y-2" aria-labelledby="gr-mine">
                <h2 id="gr-mine" className="font-display text-2xl font-semibold">{t(u.mine)}</h2>
                <ul className="space-y-2">
                  {my.map((g) => (
                    <li key={g.id}>
                      <Link to="/vault/groups/$id" params={{ id: g.id }} className="flex min-h-16 items-center gap-3 rounded-2xl border bg-card px-4">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 font-bold text-primary">{g.name.charAt(0)}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{g.name}</span><span className="block text-sm text-muted-foreground">{t(topicLabel[g.topic] ?? topicLabel["other"]!)}{g.town ? ` · ${g.town}` : ""}</span></span>
                        <ChevronRight aria-hidden className="h-5 w-5 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="space-y-3" aria-labelledby="gr-find">
              <h2 id="gr-find" className="font-display text-2xl font-semibold">{t(u.find)}</h2>
              <label className="block space-y-1 font-semibold">{t(u.yourName)}
                <input className={field} value={name} maxLength={30} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
              </label>
              {name.trim() && nameProblem && <p role="alert" className="text-sm font-semibold text-destructive">{t(errText(nameProblem))}</p>}
              <ul className="space-y-2">
                {others.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint font-bold text-mint-foreground">{g.name.charAt(0)}</span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{g.name}</span>{g.about && <span className="block text-sm text-muted-foreground">{g.about}</span>}</span>
                    <button type="button" disabled={!!nameProblem || join.isPending} onClick={() => join.mutate(g.id)}
                      className="min-h-11 shrink-0 rounded-full bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50">{t(u.join)}</button>
                  </li>
                ))}
              </ul>
            </section>
            <details className="rounded-2xl border bg-card p-4">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><Plus aria-hidden className="h-5 w-5" /> {t(u.start)}</summary>
              <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
                <label className="block space-y-1 font-semibold">{t(u.groupName)}<input className={field} required minLength={2} maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label className="block space-y-1 font-semibold">{t(u.about)}<input className={field} maxLength={300} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 font-semibold">{t(u.topic)}
                    <select className={field} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                      {TOPICS.map((k) => <option key={k} value={k}>{t(topicLabel[k]!)}</option>)}
                    </select>
                  </label>
                  <label className="block space-y-1 font-semibold">{t(u.town)}<input className={field} maxLength={40} value={form.town} onChange={(e) => setForm({ ...form, town: e.target.value })} /></label>
                </div>
                <button type="submit" disabled={!!nameProblem || create.isPending || form.name.trim().length < 2}
                  className="min-h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50">{t(u.create)}</button>
                {nameProblem && <p className="text-sm text-muted-foreground">{t(u.yourName)}</p>}
              </form>
            </details>
            {err && <p role="alert" className="rounded-xl bg-destructive/10 p-3 font-semibold text-destructive">{t(errText(err))}</p>}
          </>
        )}
      </main>
    </SiteShell>
  );
}
