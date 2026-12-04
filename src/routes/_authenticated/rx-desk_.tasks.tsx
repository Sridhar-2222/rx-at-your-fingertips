// Delegation board. Owner/admin: give work (speak or tap), then the board: problems first, to verify, overdue, open,
// to close, done. Staff: only their own work. Status flow: Assigned → In progress → Submitted → Verified → Completed.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { DeskShell, DeskShopPicker, desk, Notice, useDeskShop } from "@/components/rx-desk/desk-shell";
import { errText, OwnerTaskCard, StaffTaskCard } from "@/components/rx-desk/task-cards";
import { Loading, LoadFailed } from "@/components/net-status";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { useLang } from "@/lib/i18n";
import {
  boardGroups, canDo, deskUi, isKind, KIND_IDS, parseTaskSpeech, TASK_KINDS, type StaffMember, type T, type TaskKind, type TaskRow,
} from "@/lib/rx-desk";
import { createTask, isSetupMissing, loadStaff, loadTasks } from "@/lib/rx-desk-data";

export const Route = createFileRoute("/_authenticated/rx-desk_/tasks")({
  validateSearch: (s: Record<string, unknown>): { say?: string | undefined; kind?: string | undefined } => ({
    say: typeof s["say"] === "string" ? s["say"].slice(0, 300) : undefined,
    kind: typeof s["kind"] === "string" && isKind(s["kind"]) ? s["kind"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Staff tasks — Rx Desk" }] }),
  component: TasksPage,
});

function TasksPage() {
  const { t } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const { shops, list, shop, isAdmin } = useDeskShop(picked);
  const biz = shop?.business_id;
  const tasks = useQuery({ queryKey: ["rxd-tasks", biz], queryFn: () => loadTasks(biz!), enabled: !!biz });
  const staff = useQuery({ queryKey: ["rxd-staff", biz], queryFn: () => loadStaff(biz!), enabled: !!biz && isAdmin });
  const off = isSetupMissing(tasks.error) || isSetupMissing(staff.error);
  return (
    <DeskShell title={t(isAdmin ? deskUi.tasks : deskUi.myWork)}>
      {shops.isLoading ? <Loading /> : !shop ? <Notice tone="warn" text={t(deskUi.noShop)} /> : (
        <>
          <DeskShopPicker list={list} value={shop.business_id} onChange={setPicked} />
          {off ? <Notice tone="warn" text={t(deskUi.notOn)} /> : null}
          {isAdmin && !off ? <NewTask business={shop.business_id} staff={staff.data ?? []} loading={staff.isLoading} /> : null}
          {tasks.isLoading ? <Loading /> : tasks.error ? (off ? null : <LoadFailed onRetry={() => tasks.refetch()} />) : isAdmin
            ? <Board tasks={tasks.data ?? []} staff={staff.data ?? []} />
            : <div className="space-y-3">{(tasks.data ?? []).filter((x) => x.status === "assigned" || x.status === "in_progress" || x.status === "submitted").map((x) => <StaffTaskCard key={x.id} task={x} />)}</div>}
        </>
      )}
    </DeskShell>
  );
}

const toLocalInput = (iso: string) => {
  const d = new Date(Date.parse(iso) + 5.5 * 3600_000);
  return d.toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => new Date(Date.parse(`${v}:00Z`) - 5.5 * 3600_000).toISOString();

function NewTask({ business, staff, loading }: { business: string; staff: StaffMember[]; loading: boolean }) {
  const { lang, t } = useLang();
  const { say, kind: kindParam } = Route.useSearch();
  const qc = useQueryClient();
  const people = useMemo(() => staff.filter((s) => s.role !== "owner"), [staff]);
  const [kind, setKind] = useState<TaskKind | "">(kindParam && isKind(kindParam) ? kindParam : "");
  const [who, setWho] = useState("");
  const [due, setDue] = useState(() => toLocalInput(parseTaskSpeech("", [], new Date()).due));
  const [note, setNote] = useState("");
  const [heard, setHeard] = useState<{ text: string; problems: T[] } | null>(null);
  const [err, setErr] = useState<T | null>(null);
  const [done, setDone] = useState(false);

  function fromSpeech(text: string) {
    const d = parseTaskSpeech(text, people, new Date());
    if (d.kind) setKind(d.kind);
    if (d.assignee) setWho(d.assignee.user_id);
    setDue(toLocalInput(d.due));
    setNote(text.slice(0, 500));
    setHeard({ text, problems: d.problems });
    setDone(false);
  }
  useEffect(() => { if (say && people.length) fromSpeech(say); }, [say, people.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = useListen(lang, fromSpeech);

  const person = people.find((s) => s.user_id === who);
  const blocked = !!(kind && person && !canDo(kind, person));
  const create = useMutation({
    mutationFn: () => createTask(business, kind as TaskKind, TASK_KINDS[kind as TaskKind].title.en, note.trim(), who, fromLocalInput(due)),
    onSuccess: () => { setDone(true); setHeard(null); setNote(""); setErr(null); void qc.invalidateQueries({ queryKey: ["rxd-tasks", business] }); void qc.invalidateQueries({ queryKey: ["rxd-brief", business] }); },
    onError: (e) => setErr(errText(e)),
  });

  return (
    <section className={`${desk.card} space-y-3`}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={v.listening ? v.stop : v.listen} className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl ${v.listening ? "animate-pulse bg-[#e5674f]" : "bg-[#2fbf71]"} text-[#06120c]`} aria-label={t(deskUi.ask)}>🎙️</button>
        <div>
          <p className="font-extrabold">{lang === "te" ? "పని ఇవ్వండి" : "Give work"}</p>
          <p className={`text-xs ${desk.soft}`}>{lang === "te" ? "ఉదా: “రవి 5 గంటలకు ఎక్స్‌పైరీ తనిఖీ”" : "e.g. “Ravi check expiry by 5 pm”"}</p>
        </div>
      </div>
      <OnlineAsk v={v} />
      {heard ? (
        <div className="space-y-1 rounded-xl bg-[#0b110f] p-3 text-sm">
          <p className={desk.soft}>“{heard.text}”</p>
          <p className="font-semibold">{t(deskUi.heardTask)}</p>
          {heard.problems.map((x) => <p key={x.en} className="text-[#e2b341]">⚠ {t(x)}</p>)}
        </div>
      ) : null}
      {loading ? <Loading /> : people.length === 0 ? (
        <Notice tone="warn" text={lang === "te" ? "ఇంకా సిబ్బంది లేరు. ముందు ఒకరిని జోడించండి." : "No staff yet. Add one person first."} />
      ) : null}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(null); create.mutate(); }}>
        <label className="block space-y-1"><span className="text-sm font-semibold">{t(deskUi.what)}</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as TaskKind)} className={desk.input} required>
            <option value="">—</option>
            {KIND_IDS.map((k) => <option key={k} value={k}>{TASK_KINDS[k].title[lang]}{TASK_KINDS[k].regulated ? " ⚕" : ""}</option>)}
          </select>
        </label>
        <label className="block space-y-1"><span className="text-sm font-semibold">{t(deskUi.who)}</span>
          <select value={who} onChange={(e) => setWho(e.target.value)} className={desk.input} required>
            <option value="">—</option>
            {people.map((s) => <option key={s.user_id} value={s.user_id} disabled={!!kind && !canDo(kind, s)}>{s.name}{s.pharmacist ? " ⚕" : ""}</option>)}
          </select>
        </label>
        <label className="block space-y-1"><span className="text-sm font-semibold">{t(deskUi.when)}</span>
          <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={desk.input} required />
        </label>
        <label className="block space-y-1"><span className="text-sm font-semibold">{t(deskUi.note)}</span>
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={desk.input} />
        </label>
        {blocked ? <Notice tone="bad" text={lang === "te" ? "ఈ పని అర్హత గల ఫార్మసిస్ట్‌కు మాత్రమే." : "This work is for a qualified pharmacist only."} /> : null}
        <button type="submit" disabled={!kind || !who || blocked || create.isPending} className={`${desk.btn} ${desk.green} w-full`}>✓ {t(deskUi.confirm)}</button>
        <Link to="/rx-desk/staff-list" className={`block text-center text-sm underline ${desk.soft}`}>{lang === "te" ? "సిబ్బంది & ఫార్మసిస్ట్ గుర్తింపు" : "Staff & pharmacist marking"}</Link>
      </form>
      {done ? <Notice text={lang === "te" ? "పని ఇచ్చారు. వారి Rx డెస్క్‌లో కనిపిస్తుంది." : "Task given. It shows in their Rx Desk."} /> : null}
      {err ? <Notice tone="bad" text={t(err)} /> : null}
    </section>
  );
}

function Board({ tasks, staff }: { tasks: TaskRow[]; staff: StaffMember[] }) {
  const { lang } = useLang();
  const g = boardGroups(tasks);
  const name = (id: string) => staff.find((s) => s.user_id === id)?.name ?? "—";
  const groups: [string, string, TaskRow[]][] = [
    ["⚠", lang === "te" ? "సమస్యలు — మీరు చూడాలి" : "Problems — need you", g.exceptions],
    ["✓", lang === "te" ? "నిర్ధారించాలి" : "To verify", g.toVerify],
    ["⏰", lang === "te" ? "ఆలస్యం" : "Overdue", g.overdue],
    ["…", lang === "te" ? "జరుగుతున్నవి" : "Open", g.open],
    ["✔", lang === "te" ? "ముగించాలి" : "Verified — to close", g.toClose],
    ["🏁", lang === "te" ? "పూర్తైనవి" : "Done", g.done],
  ];
  if (!tasks.length) return <p className={`text-sm ${desk.soft}`}>{lang === "te" ? "ఇంకా పనులు లేవు." : "No tasks yet."}</p>;
  return (
    <div className="space-y-5">
      {groups.filter(([, , xs]) => xs.length).map(([icon, title, xs]) => (
        <section key={title} className="space-y-2">
          <h2 className="font-extrabold">{icon} {title} ({xs.length})</h2>
          {xs.map((x) => <OwnerTaskCard key={x.id} task={x} who={name(x.assigned_to)} />)}
        </section>
      ))}
    </div>
  );
}
