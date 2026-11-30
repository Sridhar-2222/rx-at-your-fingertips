// Learner door: tell teachers what I want, my requests (with offers to answer), what I asked for.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import {
  answer,
  asKind,
  cancel,
  codeOf,
  KINDS,
  kindInfo,
  ltUi as u,
  phoneOk,
  postWant,
  removeWant,
  type Kind,
  type My,
} from "@/lib/learn-teach";
import { Contact } from "./lt-teach";
import { area, Err, field, ghost, keepName, Panel, primary, problemOf, savedName } from "./lt-ui";

export function LearnExtras({ my }: { my: My }) {
  return (
    <div className="space-y-4">
      <MyRequests my={my} />
      <WantForm />
      <MyWants my={my} />
    </div>
  );
}

function WantForm() {
  const { t } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState({
    name: savedName(),
    subject: "",
    kind: "music" as Kind,
    town: "",
    child: false,
    note: "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const send = useMutation({
    mutationFn: () => postWant(f.name, f.subject, f.kind, f.town, f.child, f.note),
    onSuccess: () => {
      keepName(f.name.trim());
      setF({ ...f, subject: "", note: "" });
      setDone(true);
      setErr(null);
      void qc.invalidateQueries({ queryKey: ["lt"] });
    },
    onError: (e) => setErr(codeOf(e)),
  });
  const local =
    f.name.trim().length < 2
      ? "bad_name"
      : f.subject.trim().length < 2
        ? "bad_subject"
        : problemOf(f.name, f.subject, f.town, f.note);
  return (
    <Panel
      title={t(u.wantTitle)}
      icon="💡"
      tone="bg-gradient-to-br from-emerald-50 via-white to-sky-50"
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setDone(false);
          if (local) setErr(local);
          else send.mutate();
        }}
      >
        <input
          className={field}
          value={f.subject}
          onChange={(e) => setF({ ...f, subject: e.target.value })}
          placeholder={t(u.wantSubject)}
          aria-label={t(u.wantSubject)}
          maxLength={40}
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setF({ ...f, kind: k })}
              className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-semibold ${f.kind === k ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}
            >
              {kindInfo[k].icon} {t(kindInfo[k].name)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            className={field}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            placeholder={t(u.yourName)}
            aria-label={t(u.yourName)}
            maxLength={40}
          />
          <input
            className={field}
            value={f.town}
            onChange={(e) => setF({ ...f, town: e.target.value })}
            placeholder={t(u.town)}
            aria-label={t(u.town)}
            maxLength={40}
          />
        </div>
        <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={f.child}
            onChange={(e) => setF({ ...f, child: e.target.checked })}
          />
          {t(u.forChild)}
        </label>
        {f.child && <p className="text-sm text-slate-600">{t(u.childNote)}</p>}
        <textarea
          className={area}
          value={f.note}
          onChange={(e) => setF({ ...f, note: e.target.value })}
          placeholder={t(u.note)}
          aria-label={t(u.note)}
          maxLength={300}
        />
        <Err code={err} />
        {done && (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            ✓
          </p>
        )}
        <button
          type="submit"
          disabled={send.isPending}
          className={`${primary} w-full bg-emerald-600 shadow-emerald-200`}
        >
          {t(u.postWant)}
        </button>
      </form>
    </Panel>
  );
}

function MyRequests({ my }: { my: My }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const act = useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: "accept" | "decline" | "withdraw" }) =>
      kind === "withdraw" ? cancel(id) : answer(id, kind === "accept", phones[id] ?? ""),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lt"] }),
    onError: (e) => setErr(codeOf(e)),
  });
  const list = my.mine.filter((r) => r.status !== "cancelled");
  if (!list.length) return null;
  const offers = list.filter((r) => r.direction === "offer" && r.status === "waiting");
  const rest = list.filter((r) => !(r.direction === "offer" && r.status === "waiting"));
  return (
    <>
      {offers.length > 0 && (
        <Panel title={t(u.offersForYou)} icon="🎉" tone="bg-gradient-to-br from-amber-50 to-white">
          <ul className="space-y-2">
            {offers.map((r) => (
              <li key={r.id} className="space-y-2 rounded-2xl border border-amber-100 bg-white p-3">
                <p className="font-semibold">
                  {kindInfo[asKind(r.teacher_kind)].icon} {r.teacher_name} → {r.about}
                </p>
                {r.note && <p className="text-sm text-slate-700">“{r.note}”</p>}
                <input
                  className={field}
                  value={phones[r.id] ?? ""}
                  onChange={(e) => setPhones({ ...phones, [r.id]: e.target.value })}
                  placeholder={t(u.myPhone)}
                  aria-label={t(u.myPhone)}
                  inputMode="tel"
                  maxLength={20}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={act.isPending}
                    className={`${primary} flex-1`}
                    onClick={() => {
                      if (!phoneOk(phones[r.id] ?? "")) setErr("bad_phone");
                      else act.mutate({ id: r.id, kind: "accept" });
                    }}
                  >
                    {t(u.accept)}
                  </button>
                  <button
                    type="button"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ id: r.id, kind: "decline" })}
                    className={ghost}
                  >
                    {t(u.decline)}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {rest.length > 0 && (
        <Panel title={t(u.myRequests)} icon="📨">
          <ul className="space-y-2">
            {rest.slice(0, 30).map((r) => (
              <li key={r.id} className="space-y-2 rounded-2xl border border-slate-100 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">
                    {kindInfo[asKind(r.teacher_kind)].icon} {r.about}{" "}
                    <span className="font-normal text-slate-600">· {r.teacher_name}</span>
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${r.status === "accepted" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}
                  >
                    {t(u.status[r.status])}
                  </span>
                </div>
                {r.status === "waiting" && r.direction === "ask" && (
                  <button
                    type="button"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ id: r.id, kind: "withdraw" })}
                    className={ghost}
                  >
                    {t(u.withdraw)}
                  </button>
                )}
                {r.status === "accepted" && r.phone && <Contact phone={r.phone} about={r.about} />}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Err code={err} />
    </>
  );
}

function MyWants({ my }: { my: My }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const rm = useMutation({
    mutationFn: (id: string) => removeWant(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lt"] }),
  });
  if (!my.wants.length) return null;
  return (
    <Panel title={t(u.myWants)} icon="📝">
      <ul className="space-y-2">
        {my.wants.map((w) => (
          <li
            key={w.id}
            className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3"
          >
            <span aria-hidden className="text-xl">
              {kindInfo[asKind(w.kind)].icon}
            </span>
            <p className="min-w-0 flex-1 truncate font-semibold">
              {w.subject}
              {w.town ? <span className="font-normal text-slate-600"> · {w.town}</span> : null}
            </p>
            <button
              type="button"
              aria-label={t(u.remove)}
              disabled={rm.isPending}
              onClick={() => rm.mutate(w.id)}
              className={ghost}
            >
              <Trash2 aria-hidden className="h-5 w-5" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
