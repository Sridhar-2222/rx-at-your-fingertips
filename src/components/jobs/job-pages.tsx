// Job seeker (/work/me) and employer (/work/hire) pages. Pure views: data and actions come from the route
// (src/routes/_authenticated/work_.me.tsx, work_.hire.tsx), so the same screens can be checked with stand-in data.
// Owner screen rules (6 Dec 2026): a symbol plus a short name per button, Telugu first, no descriptions, big taps.
import { useMemo, useState, type ReactNode } from "react";
import {
  APPLY_RESULT, EDUCATION, applyText, PROBLEMS, STATUS, jobProblem, profileProblem, waTo, yearsFrom,
  type Applicant, type HjProfile, type Me, type Pair, type PostedJob, type WebApplication, type WebJob,
} from "@/lib/hj-web";
import { THEMES, chatLink, type RoleId } from "@/lib/role-shell";

const Two = ({ v, small = false }: { v: Pair; small?: boolean }) => (
  <span className="flex flex-col leading-tight">
    <span className={small ? "text-base font-bold" : "text-lg font-bold"}>{v.te}</span>
    <span className="text-xs font-semibold opacity-75">{v.en}</span>
  </span>
);

function Card({ title, icon, children, role }: { title: Pair; icon: string; children: ReactNode; role: RoleId }) {
  const th = THEMES[role];
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm" style={{ color: th.text }}>
      <h2 className="mb-3 flex items-center gap-2"><span className="text-2xl" aria-hidden>{icon}</span><Two v={title} /></h2>
      {children}
    </section>
  );
}

function BigButton({ role, v, onClick, disabled, kind = "main" }: { role: RoleId; v: Pair; onClick: () => void; disabled?: boolean; kind?: "main" | "soft" }) {
  const th = THEMES[role];
  const style = kind === "main" ? { background: th.accent, color: th.accentText } : { background: "#eef0f2", color: th.text };
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex min-h-12 w-full items-center justify-center rounded-2xl px-4 text-center disabled:opacity-50" style={style}>
      <Two v={v} small />
    </button>
  );
}

function Field({ label, value, onChange, inputMode, max }: { label: Pair; value: string; onChange: (v: string) => void; inputMode?: "text" | "numeric"; max: number }) {
  return (
    <label className="block">
      <span className="text-sm font-bold">{label.te} <span className="font-semibold opacity-70">· {label.en}</span></span>
      <input value={value} onChange={(e) => onChange(e.target.value)} inputMode={inputMode} maxLength={max}
        className="mt-1 min-h-12 w-full rounded-xl border-2 border-black/10 bg-white px-3 text-lg" />
    </label>
  );
}

const Note = ({ v, bad = false }: { v: Pair; bad?: boolean }) => (
  <p role={bad ? "alert" : "status"} className={`rounded-xl px-3 py-2 text-sm font-bold ${bad ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>{v.te} · {v.en}</p>
);

/** Shown when the account has no WhatsApp number (email sign-in, or opened outside the bot link). */
export function OpenFromWhatsApp({ role, word }: { role: RoleId; word: string }) {
  const th = THEMES[role];
  return (
    <section className="rounded-3xl bg-white p-5 text-center shadow-sm" style={{ color: th.text }}>
      <p className="text-lg font-bold">{PROBLEMS.not_linked.te}</p>
      <p className="text-sm opacity-75">{PROBLEMS.not_linked.en}</p>
      <a href={chatLink(word)} className="mt-4 inline-flex min-h-12 items-center rounded-2xl px-5 font-bold text-white" style={{ background: "#25a35a" }}>WhatsApp · {word}</a>
    </section>
  );
}

// ───────────────────────── Job seeker ─────────────────────────

export type SeekerActions = {
  saveProfile: (p: HjProfile) => Promise<string | null>; // null = saved, else a PROBLEMS key
  apply: (code: string) => Promise<string>;
  answer: (id: string, share: boolean) => Promise<boolean>;
};

function ResumeForm({ initial, isNew, onSave, onCancel }: { initial: HjProfile; isNew: boolean; onSave: (p: HjProfile) => Promise<string | null>; onCancel?: (() => void) | undefined }) {
  const [name, setName] = useState(initial.name ?? "");
  const [title, setTitle] = useState(initial.title ?? "");
  const [town, setTown] = useState(initial.town ?? "");
  const [pay, setPay] = useState(initial.expected_salary ?? "");
  const [years, setYears] = useState(initial.experience_years == null ? "" : String(initial.experience_years));
  const [edu, setEdu] = useState(initial.qualification ?? "");
  const [msg, setMsg] = useState<{ v: Pair; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const y = yearsFrom(years);
    if (y === "bad") return setMsg({ v: PROBLEMS.bad_years, bad: true });
    const p: HjProfile = { ...initial, name: name.trim(), title: title.trim(), town: town.trim(), expected_salary: pay.trim(), experience_years: y, qualification: edu };
    const problem = profileProblem(p, isNew);
    if (problem) return setMsg({ v: PROBLEMS[problem], bad: true });
    setBusy(true);
    const r = await onSave(p);
    setBusy(false);
    setMsg(r ? { v: PROBLEMS[r as keyof typeof PROBLEMS] ?? PROBLEMS.failed, bad: true } : { v: { te: "✅ సేవ్ అయింది", en: "✅ Saved" }, bad: false });
  };
  return (
    <div className="space-y-3">
      <Field label={{ te: "పేరు", en: "Name" }} value={name} onChange={setName} max={60} />
      <Field label={{ te: "ఏ పని కావాలి", en: "Job you want" }} value={title} onChange={setTitle} max={80} />
      <Field label={{ te: "ఊరు", en: "Town" }} value={town} onChange={setTown} max={60} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={{ te: "జీతం", en: "Salary" }} value={pay} onChange={setPay} max={60} />
        <Field label={{ te: "అనుభవం (సం.)", en: "Experience (yrs)" }} value={years} onChange={setYears} inputMode="numeric" max={2} />
      </div>
      <div>
        <p className="text-sm font-bold">చదువు <span className="font-semibold opacity-70">· Education</span></p>
        <div className="mt-1 flex flex-wrap gap-2">
          {EDUCATION.map((e) => (
            <button key={e.id} type="button" onClick={() => setEdu(e.en)} aria-pressed={edu === e.en}
              className={`min-h-11 rounded-full border-2 px-3 text-sm font-bold ${edu === e.en ? "border-green-700 bg-green-100" : "border-black/10 bg-white"}`}>{e.te}</button>
          ))}
        </div>
      </div>
      {msg && <Note v={msg.v} bad={msg.bad} />}
      <div className="grid grid-cols-1 gap-2">
        <BigButton role="seeker" v={{ te: "💾 సేవ్", en: "Save" }} onClick={() => void save()} disabled={busy} />
        {onCancel && <BigButton role="seeker" kind="soft" v={{ te: "వద్దు", en: "Cancel" }} onClick={onCancel} />}
      </div>
    </div>
  );
}

function JobRow({ j, onApply }: { j: WebJob; onApply: (code: string) => Promise<string> }) {
  const [res, setRes] = useState<string | null>(j.applied ? "again" : null);
  const [busy, setBusy] = useState(false);
  const done = res === "ok" || res === "again" || j.applied;
  return (
    <li className="rounded-2xl border-2 border-black/5 p-3">
      <p className="text-lg font-bold">{j.title}</p>
      <p className="text-sm font-semibold">📍 {j.place}{j.pay ? ` · 💰 ${j.pay}` : ""}</p>
      {j.note && <p className="mt-1 text-sm opacity-80">{j.note}</p>}
      <div className="mt-2">
        {j.mine ? <Note v={APPLY_RESULT.own} />
          : done ? <Note v={res === "ok" ? APPLY_RESULT.ok : { te: "✅ పంపారు", en: "✅ Sent" }} />
          : <BigButton role="seeker" v={{ te: "📨 అప్లై", en: "Apply" }} disabled={busy}
              onClick={async () => { setBusy(true); setRes(await onApply(j.code)); setBusy(false); }} />}
        {res && !["ok", "again"].includes(res) && <div className="mt-2"><Note v={applyText(res)} bad /></div>}
      </div>
    </li>
  );
}

function MyApplication({ a, onAnswer }: { a: WebApplication; onAnswer: (id: string, share: boolean) => Promise<boolean> }) {
  const [status, setStatus] = useState(a.status);
  return (
    <li className="rounded-2xl border-2 border-black/5 p-3">
      <p className="font-bold">{a.title} <span className="font-semibold opacity-70">· {a.place}</span></p>
      <p className="text-sm font-bold">{STATUS[status].te} · {STATUS[status].en}{a.open ? "" : " · మూసివేశారు / closed"}</p>
      {status === "shortlisted" && (
        <div className="mt-2 space-y-2">
          <p className="text-sm font-bold">నంబర్ ఇవ్వనా? · Share my number?</p>
          <div className="grid grid-cols-2 gap-2">
            <BigButton role="seeker" v={{ te: "అవును", en: "Yes" }} onClick={async () => { if (await onAnswer(a.id, true)) setStatus("shared"); }} />
            <BigButton role="seeker" kind="soft" v={{ te: "వద్దు", en: "No" }} onClick={async () => { if (await onAnswer(a.id, false)) setStatus("declined"); }} />
          </div>
        </div>
      )}
    </li>
  );
}

/** Roadmap A pages (lib/roadmap.ts): each last-level page shows ONE of these, never the whole old page at once. */
export type SeekerView = "jobs" | "resume" | "code" | "applied" | "shortlisted";

export function SeekerSection({ view, me, act, onNeedResume }: { view: SeekerView; me: Me; act: SeekerActions; onNeedResume?: () => void }) {
  const p = me.profile;
  const [editing, setEditing] = useState(!p);
  const [q, setQ] = useState("");
  const jobs = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (me.jobs ?? []).filter((j) => words.every((w) => `${j.title} ${j.place} ${j.note}`.toLowerCase().includes(w)));
  }, [me.jobs, q]);
  if (view === "resume") {
    return editing || !p ? (
      <ResumeForm initial={p?.profile ?? {}} isNew={!p} onCancel={p ? () => setEditing(false) : undefined}
        onSave={async (x) => { const r = await act.saveProfile(x); if (!r) setEditing(false); return r; }} />
    ) : (
      <div className="space-y-2">
        <p className="text-lg font-bold">{p.profile.name} · {p.profile.title}</p>
        <p className="text-sm font-semibold">📍 {p.profile.town || "—"}{p.profile.expected_salary ? ` · 💰 ${p.profile.expected_salary}` : ""}{p.profile.experience_years != null ? ` · ⏳ ${p.profile.experience_years} సం.` : ""}</p>
        {p.profile.qualification && <p className="text-sm font-semibold">🎓 {p.profile.qualification}</p>}
        <BigButton role="seeker" kind="soft" v={{ te: "✏️ మార్చు", en: "Edit" }} onClick={() => setEditing(true)} />
      </div>
    );
  }
  if (view === "code") {
    return p ? (
      <div className="space-y-1">
        <p className="font-mono text-3xl font-bold">{p.code}</p>
        <p className="text-sm font-bold">{p.status === "verified" ? "✅ Verified" : "పేరు బదులు యజమానికి ఈ కోడ్ కనిపిస్తుంది · Employers see this code, not your name"}</p>
      </div>
    ) : <NeedResume onNeedResume={onNeedResume} />;
  }
  if (view === "jobs") {
    return (
      <div>
        {!p && <div className="mb-3"><NeedResume onNeedResume={onNeedResume} /></div>}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 పని / ఊరు · job / town" aria-label="Search jobs"
          className="mb-3 min-h-12 w-full rounded-xl border-2 border-black/10 px-3 text-lg" />
        {jobs.length === 0 ? <p className="text-sm font-bold opacity-70">ఇంకా ఉద్యోగాలు లేవు · No jobs yet</p> : (
          <ul className="space-y-3">{jobs.map((j) => <JobRow key={j.code} j={j} onApply={act.apply} />)}</ul>
        )}
      </div>
    );
  }
  const list = (me.applications ?? []).filter((a) => view === "applied" || a.status === "shortlisted" || a.status === "shared");
  return list.length === 0
    ? <p className="text-sm font-bold opacity-70">{view === "applied" ? "ఇంకా దరఖాస్తులు లేవు · No applications yet" : "ఇంకా షార్ట్‌లిస్ట్ లేదు · Not shortlisted yet"}</p>
    : <ul className="space-y-3">{list.map((a) => <MyApplication key={a.id} a={a} onAnswer={act.answer} />)}</ul>;
}

function NeedResume({ onNeedResume }: { onNeedResume?: (() => void) | undefined }) {
  return (
    <div className="space-y-2 rounded-2xl bg-[#e9f2ff] p-3">
      <p className="text-sm font-bold">ముందు రెజ్యూమ్ సేవ్ చేయండి · Save your resume first</p>
      {onNeedResume && <BigButton role="seeker" v={{ te: "📄 రెజ్యూమ్", en: "Resume" }} onClick={onNeedResume} />}
    </div>
  );
}

// ───────────────────────── Employer ─────────────────────────

type HireActions = {
  postJob: (j: { title: string; place: string; pay: string; note: string }) => Promise<string | null>; // null = posted
  closeJob: (code: string) => Promise<boolean>;
  applicants: (code: string) => Promise<Applicant[]>;
  shortlist: (id: string) => Promise<boolean>;
};

function PostForm({ onPost }: { onPost: HireActions["postJob"] }) {
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [pay, setPay] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ v: Pair; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const post = async () => {
    const j = { title: title.trim(), place: place.trim(), pay: pay.trim(), note: note.trim() };
    const problem = jobProblem(j);
    if (problem) return setMsg({ v: PROBLEMS[problem], bad: true });
    setBusy(true);
    const r = await onPost(j);
    setBusy(false);
    if (r) return setMsg({ v: PROBLEMS[r as keyof typeof PROBLEMS] ?? PROBLEMS.failed, bad: true });
    setTitle(""); setPlace(""); setPay(""); setNote("");
    setMsg({ v: { te: "✅ ఉద్యోగం పెట్టారు", en: "✅ Job posted" }, bad: false });
  };
  return (
    <div className="space-y-3">
      <Field label={{ te: "ఏ పని", en: "Job" }} value={title} onChange={setTitle} max={60} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={{ te: "ఊరు", en: "Place" }} value={place} onChange={setPlace} max={40} />
        <Field label={{ te: "జీతం", en: "Pay" }} value={pay} onChange={setPay} max={30} />
      </div>
      <label className="block">
        <span className="text-sm font-bold">వివరాలు <span className="font-semibold opacity-70">· Details (optional)</span></span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2}
          className="mt-1 w-full rounded-xl border-2 border-black/10 bg-white px-3 py-2 text-lg" />
      </label>
      {msg && <Note v={msg.v} bad={msg.bad} />}
      <BigButton role="employer" v={{ te: "➕ ఉద్యోగం పెట్టు", en: "Post job" }} onClick={() => void post()} disabled={busy} />
    </div>
  );
}

function ApplicantRow({ a, onShortlist }: { a: Applicant; onShortlist: (id: string) => Promise<boolean> }) {
  const [status, setStatus] = useState(a.status);
  const p = a.profile ?? {};
  return (
    <li className="rounded-2xl bg-[#f6f1fb] p-3">
      <p className="font-bold">🔖 {a.code ?? "—"}{status === "shared" && p.name ? ` · ${p.name}` : ""}{a.verified ? " · ✅" : ""}</p>
      <p className="text-sm font-semibold">{p.title || "—"} · 📍 {p.town || "—"}{p.experience_years != null ? ` · ⏳ ${p.experience_years} సం.` : ""}{p.expected_salary ? ` · 💰 ${p.expected_salary}` : ""}</p>
      {p.qualification && <p className="text-sm opacity-80">🎓 {p.qualification}</p>}
      <div className="mt-2">
        {status === "applied" && <BigButton role="employer" v={{ te: "⭐ షార్ట్‌లిస్ట్", en: "Shortlist" }} onClick={async () => { if (await onShortlist(a.id)) setStatus("shortlisted"); }} />}
        {status === "shortlisted" && <Note v={{ te: "వారి అనుమతి కోసం", en: "Waiting for their OK to share the number" }} />}
        {status === "declined" && <Note v={STATUS.declined} />}
        {status === "shared" && a.phone && (
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${a.phone}`} className="flex min-h-12 items-center justify-center rounded-2xl bg-white font-bold">📞 కాల్</a>
            <a href={waTo(a.phone)} className="flex min-h-12 items-center justify-center rounded-2xl font-bold text-white" style={{ background: "#25a35a" }}>WhatsApp</a>
          </div>
        )}
      </div>
    </li>
  );
}

function PostedRow({ j, act }: { j: PostedJob; act: HireActions }) {
  const [open, setOpen] = useState(j.open);
  const [list, setList] = useState<Applicant[] | null>(null);
  const [shown, setShown] = useState(false);
  const see = async () => { setShown(!shown); if (!list) setList(await act.applicants(j.code).catch(() => [])); };
  return (
    <li className="rounded-2xl border-2 border-black/5 p-3">
      <p className="text-lg font-bold">{j.title} <span className="text-sm font-semibold opacity-70">· {j.code}</span></p>
      <p className="text-sm font-semibold">📍 {j.place}{j.pay ? ` · 💰 ${j.pay}` : ""} · 👥 {j.applicants}{open ? "" : " · మూసివేశారు / closed"}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <BigButton role="employer" v={{ te: `👥 చూడు (${j.applicants})`, en: "Applicants" }} onClick={() => void see()} />
        {open && <BigButton role="employer" kind="soft" v={{ te: "🔒 మూసివేయి", en: "Close" }} onClick={async () => { if (await act.closeJob(j.code)) setOpen(false); }} />}
      </div>
      {shown && (
        <div className="mt-3">
          {list === null ? <p className="text-sm">…</p> : list.length === 0
            ? <p className="text-sm font-bold opacity-70">ఇంకా ఎవరూ అప్లై చేయలేదు · No one yet</p>
            : <ul className="space-y-2">{list.map((a) => <ApplicantRow key={a.id} a={a} onShortlist={act.shortlist} />)}</ul>}
        </div>
      )}
    </li>
  );
}

export function HirePage({ me, act, mode = "all" }: { me: Me; act: HireActions; mode?: "all" | "post" | "posted" }) {
  return (
    <div className="space-y-4">
      {mode !== "posted" && <Card role="employer" icon="➕" title={{ te: "ఉద్యోగం పెట్టు", en: "Post a job" }}>
        <PostForm onPost={act.postJob} />
      </Card>}
      {mode !== "post" && <Card role="employer" icon="📋" title={{ te: "నా ఉద్యోగాలు", en: "My jobs" }}>
        {(me.posted?.length ?? 0) === 0 ? <p className="text-sm font-bold opacity-70">ఇంకా లేవు · None yet</p> : (
          <ul className="space-y-3">{me.posted!.map((j) => <PostedRow key={j.code} j={j} act={act} />)}</ul>
        )}
      </Card>}
    </div>
  );
}
