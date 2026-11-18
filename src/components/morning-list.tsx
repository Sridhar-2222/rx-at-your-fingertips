// Today's list screen: grouped by Must / Should / This week, each with Why, one action, Done / Later / Not for me.
// "Read my list" speaks the open items. Marks are kept on this phone per shop (localStorage, wrapped in try/catch).
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock, EyeOff, Square, Volume2 } from "lucide-react";
import { Loading, LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { buildList, listUi as u, marksFor, spokenList, visible, type Item, type Level, type Marks } from "@/lib/morning-list";
import { loadInputs } from "@/lib/morning-list-data";
import { indiaToday } from "@/lib/voice-answers";

const COLOR: Record<Level, string> = { must: "border-red-500", should: "border-amber-500", week: "border-emerald-600" };
const DOT: Record<Level, string> = { must: "🔴", should: "🟡", week: "🟢" };

function readMarks(k: string): Marks | null { try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as Marks) : null; } catch { return null; } }
function saveMarks(k: string, m: Marks) { try { localStorage.setItem(k, JSON.stringify(m)); } catch { /* private mode */ } }

export function MorningList({ business, name, role }: { business: string; name: string; role: "chemist" | "distributor" }) {
  const { t, lang } = useLang();
  const today = indiaToday();
  const storeKey = `rxf-today:${business}`;
  const q = useQuery({ queryKey: ["morning-list", business, role, today], queryFn: () => loadInputs(business, role), staleTime: 5 * 60_000 });
  const [marks, setMarks] = useState<Marks>(() => marksFor(null, today));
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => { setMarks(marksFor(readMarks(storeKey), today)); }, [storeKey, today]);
  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);
  const list = useMemo(() => (q.data ? buildList(q.data) : null), [q.data]);
  const v = list ? visible(list.items, marks) : null;

  function update(f: (m: Marks) => Marks) { setMarks((m) => { const n = f(m); saveMarks(storeKey, n); return n; }); }
  const done = (i: Item) => update((m) => ({ ...m, done: [...m.done, i.id], later: m.later.filter((x) => x !== i.id) }));
  const later = (i: Item) => update((m) => ({ ...m, later: [...m.later, i.id] }));
  const notForMe = (i: Item) => update((m) => ({ ...m, done: [...m.done, i.id], hidden: { ...m.hidden, [i.kind]: (m.hidden[i.kind] ?? 0) + 1 } }));
  const undo = (i: Item) => update((m) => ({ ...m, done: m.done.filter((x) => x !== i.id), later: m.later.filter((x) => x !== i.id) }));

  function read() {
    const synth = window.speechSynthesis;
    if (!synth || !v) return;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const s = new SpeechSynthesisUtterance(spokenList(v.open, lang === "te" ? "te" : "en", name));
    s.lang = lang === "te" ? "te-IN" : "en-IN";
    s.onend = () => setSpeaking(false);
    synth.cancel(); synth.speak(s); setSpeaking(true);
  }

  if (q.isLoading) return <Loading />;
  if (q.error || !list || !v) return <LoadFailed onRetry={() => void q.refetch()} />;
  const hiddenKinds = Object.values(marks.hidden).some((n) => n >= 3);

  return (
    <div className="space-y-4">
      <button type="button" onClick={read} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
        {speaking ? <Square aria-hidden /> : <Volume2 aria-hidden />}{t(speaking ? u.stop : u.read)}
      </button>
      {v.open.length === 0 && <p role="status" className="rounded-xl bg-secondary p-4 text-lg font-semibold">{t(u.allDone)}</p>}
      {(["must", "should", "week"] as const).map((lv) => {
        const rows = v.open.filter((i) => i.level === lv);
        if (!rows.length) return null;
        return (
          <section key={lv} className="space-y-2">
            <h2 className="text-lg font-bold">{DOT[lv]} {t(u[lv])} ({rows.length})</h2>
            <ul className="space-y-2">
              {rows.map((i) => (
                <li key={i.id} className={`space-y-2 rounded-xl border-2 border-l-8 bg-card p-3 ${COLOR[lv]}`}>
                  <p className="text-lg font-semibold break-words">{t(i.text)}</p>
                  <details><summary className="cursor-pointer text-sm text-muted-foreground">{t(u.why)}</summary><p className="text-sm">{t(i.why)}</p></details>
                  {i.action && <Link to={i.action.to as never} className="flex min-h-12 items-center justify-center rounded-lg border-2 border-primary px-3 font-bold text-primary">{t(i.action.label)}</Link>}
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => done(i)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg bg-secondary text-sm font-bold"><Check aria-hidden className="h-4 w-4" />{t(u.done)}</button>
                    <button type="button" onClick={() => later(i)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg border text-sm font-semibold"><Clock aria-hidden className="h-4 w-4" />{t(u.later)}</button>
                    <button type="button" onClick={() => notForMe(i)} className="flex min-h-11 items-center justify-center gap-1 rounded-lg border text-xs font-semibold"><EyeOff aria-hidden className="h-4 w-4" />{t(u.notForMe)}</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {(v.later.length > 0 || v.done.length > 0) && (
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer font-semibold">{t(u.laterList)} ({v.later.length}) · {t(u.doneList)} ({v.done.length})</summary>
          <ul className="mt-2 space-y-1">
            {[...v.later, ...v.done].map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={`min-w-0 break-words ${v.done.includes(i) ? "line-through" : ""}`}>{t(i.text)}</span>
                <button type="button" onClick={() => undo(i)} className="min-h-10 shrink-0 rounded-lg border px-2 font-semibold">{t(u.undo)}</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {list.unread.length > 0 && (
        <p role="alert" className="text-sm text-destructive">{t(u.unread)} {list.unread.map((x) => t(x)).join(", ")} · <button type="button" onClick={() => void q.refetch()} className="underline">{t(u.retry)}</button></p>
      )}
      {hiddenKinds && <button type="button" onClick={() => update((m) => ({ ...m, hidden: {} }))} className="text-sm underline">{t(u.showHidden)}</button>}
      <p className="text-xs text-muted-foreground">{t(u.source)}</p>
    </div>
  );
}
