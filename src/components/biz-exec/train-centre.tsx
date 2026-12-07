// 🟩 BX AI Training Centre screens (owner "build it", 7 Dec 2026): businesses run from the app, no WhatsApp bot.
//  - TrainHome: the signed-in owner's businesses (progress, live-call status, link + QR, stop live calls)
//  - TrainBusiness: the AI asks the industry questions one at a time; the owner speaks or types, checks, taps OK
//  - AdminSetup: platform owner creates a business, links its owner by email, switches live calls on with a daily limit
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import qrcode from "qrcode-generator";
import { Loading, LoadFailed } from "@/components/net-status";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useLang } from "@/lib/i18n";
import { questionsFor } from "@/lib/biz-exec/industries";
import { KINDS, type OwnerBiz, allAnswers, cleanAnswer, talkLink, trainState, trainUi as u, wordFrom } from "@/lib/biz-exec/train";
import { adminAddOwner, adminCreate, adminList, adminSetLive, liveOff, myBusinesses, removeAnswer, saveAnswer, whyWords } from "@/lib/biz-exec/train-data";

const btn = "min-h-12 rounded-xl px-4 text-lg font-semibold";
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3 text-lg";

function useMine() {
  return useQuery({ queryKey: ["bx-mine"], queryFn: myBusinesses });
}

function Qr({ text }: { text: string }) {
  const svg = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [text]);
  return <div className="mx-auto w-40" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function TrainHome() {
  const { t, lang } = useLang();
  const mine = useMine();
  const { isOwner } = usePlatformOwner();
  const qc = useQueryClient();
  const [copied, setCopied] = useState<string | null>(null);
  const off = useMutation({ mutationFn: liveOff, onSuccess: () => void qc.invalidateQueries({ queryKey: ["bx-mine"] }) });
  if (mine.isPending) return <Loading />;
  if (mine.isError) return <LoadFailed onRetry={() => void mine.refetch()} />;
  const list = mine.data;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t(u.title)}</h1>
      {isOwner && (
        <Link to="/biz-exec/admin" className={`${btn} flex items-center justify-center border-2`}>⚙️ {t(u.admin)}</Link>
      )}
      {list.length === 0 && <p className="rounded-xl border-2 p-4 text-lg">{t(u.none)}</p>}
      {list.map((b) => {
        const st = trainState(b, lang);
        const link = talkLink(b.word);
        return (
          <section key={b.word} className="space-y-3 rounded-2xl border-2 p-4">
            <h2 className="text-xl font-semibold">{b.name}</h2>
            <div className="h-3 overflow-hidden rounded-full bg-muted" aria-label={`${st.progress.percent}%`}>
              <div className="h-full bg-emerald-500" style={{ width: `${st.progress.percent}%` }} />
            </div>
            <p className="text-base">
              {st.progress.ready ? `✅ ${t(u.ready)}` : `${t(u.needed)}: ${st.progress.missingRequired}`} · {b.live ? t(u.live) : t(u.notLive)}
            </p>
            <Link to="/biz-exec/train/$word" params={{ word: b.word }} className={`${btn} flex items-center justify-center bg-emerald-600 text-white`}>
              {t(u.train)}
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`${btn} border-2`} onClick={() => { void navigator.clipboard?.writeText(link); setCopied(b.word); }}>
                {copied === b.word ? t(u.copied) : t(u.copy)}
              </button>
              <a href={link} target="_blank" rel="noreferrer" className={`${btn} flex items-center justify-center border-2`}>{t(u.open)}</a>
            </div>
            <Qr text={link} />
            {b.live && (
              <button type="button" disabled={off.isPending} onClick={() => off.mutate(b.word)} className={`${btn} w-full border-2 border-red-400 text-red-700`}>
                {t(u.liveOff)}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function TrainBusiness({ word }: { word: string }) {
  const { t, lang } = useLang();
  const mine = useMine();
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const [picked, setPicked] = useState<string | null>(null); // question id chosen from the list (to change an answer)
  const [msg, setMsg] = useState<string | null>(null);
  const v = useListen(lang, (heard) => setDraft((d) => cleanAnswer(d ? `${d} ${heard}` : heard)), true);
  const biz: OwnerBiz | undefined = mine.data?.find((b) => b.word === word);
  const save = useMutation({
    mutationFn: async (a: { key: string; topic: string | null; body: string }) => saveAnswer(word, a.key, a.topic, a.body),
    onSuccess: async (r) => {
      if (r?.ok) {
        setMsg(t(u.saved));
        setDraft("");
        setPicked(null);
        await qc.invalidateQueries({ queryKey: ["bx-mine"] });
      } else setMsg(whyWords(r?.why, lang === "te"));
    },
    onError: () => setMsg(t(u.failed)),
  });
  const remove = useMutation({
    mutationFn: (key: string) => removeAnswer(word, key),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["bx-mine"] }),
  });
  if (mine.isPending) return <Loading />;
  if (mine.isError) return <LoadFailed onRetry={() => void mine.refetch()} />;
  if (!biz) return <p className="rounded-xl border-2 p-4 text-lg">{t(u.none)}</p>;

  const st = trainState(biz, lang);
  const qs = questionsFor(st.industry);
  const current = picked ? qs.find((q) => q.id === picked) ?? null : st.next?.q ?? null;
  const body = cleanAnswer(draft);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{biz.name}</h1>
      <div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full bg-emerald-500" style={{ width: `${st.progress.percent}%` }} /></div>
      <p>{st.progress.ready ? `✅ ${t(u.ready)}` : `${t(u.needed)}: ${st.progress.missingRequired}`}</p>

      {current ? (
        <section className="space-y-3 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4">
          <p className="text-xl font-semibold">🤖 {current.ask[lang]}</p>
          {current.required && <p className="text-sm font-semibold text-emerald-800">{t(u.required)}</p>}
          {current.topic === null && <p className="text-sm">{t(u.privateNote)}</p>}
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={600} placeholder={t(u.typeHere)} className={`${input} py-2`} />
          <button type="button" onClick={() => (v.listening ? v.stop() : v.listen())} className={`${btn} w-full ${v.listening ? "bg-red-600 text-white" : "border-2"}`}>
            {v.listening ? t(u.stop) : t(u.speak)}
          </button>
          <OnlineAsk v={v} />
          {body && (
            <div className="space-y-2 rounded-xl bg-white p-3">
              <p className="text-sm font-semibold">{t(u.check)}</p>
              <p className="text-lg">{body}</p>
              <button type="button" disabled={save.isPending} onClick={() => save.mutate({ key: current.id, topic: current.topic, body })} className={`${btn} w-full bg-emerald-600 text-white`}>
                {t(u.save)}
              </button>
            </div>
          )}
          {!picked && (
            <button type="button" onClick={() => setPicked(qs.find((q) => q.id !== current.id && !allAnswers(biz).find((a) => a.q.id === q.id)?.answer)?.id ?? null)} className="text-base underline">
              {t(u.skip)}
            </button>
          )}
          {msg && <p role="status" className="text-base">{msg}</p>}
        </section>
      ) : (
        <p className="rounded-xl border-2 p-4 text-lg">{t(u.allDone)}</p>
      )}

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">{t(u.answers)}</h2>
        {allAnswers(biz).map(({ q, answer }) => (
          <div key={q.id} className="space-y-1 rounded-xl border p-3">
            <p className="font-semibold">{q.ask[lang]}{q.topic === null ? " 🔒" : ""}</p>
            <p className="text-base">{answer ?? t(u.empty)}</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => { setPicked(q.id); setDraft(answer ?? ""); setMsg(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="min-h-11 underline">
                {t(u.change)}
              </button>
              {answer && <button type="button" onClick={() => remove.mutate(q.id)} className="min-h-11 text-red-700 underline">{t(u.remove)}</button>}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export function AdminSetup() {
  const { t, lang } = useLang();
  const te = lang === "te";
  const { isOwner, checking } = usePlatformOwner();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["bx-admin"], queryFn: adminList, enabled: isOwner });
  const [name, setName] = useState("");
  const [word, setWord] = useState("");
  const [kind, setKind] = useState<string>("hospital");
  const [email, setEmail] = useState<Record<string, string>>({});
  const [cap, setCap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["bx-admin"] });
  const done = (r: { ok?: boolean; why?: string } | null) => { setMsg(r?.ok ? t(u.saved) : whyWords(r?.why, te)); void refresh(); };
  if (checking) return <Loading />;
  if (!isOwner) return <p className="rounded-xl border-2 p-4 text-lg">{whyWords("not_allowed", te)}</p>;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">⚙️ {t(u.admin)}</h1>
      <section className="space-y-2 rounded-2xl border-2 p-4">
        <h2 className="text-xl font-semibold">{te ? "కొత్త వ్యాపారం" : "New business"}</h2>
        <input className={input} value={name} placeholder={te ? "వ్యాపారం పేరు" : "Business name"} onChange={(e) => { setName(e.target.value); if (!word) setWord(wordFrom(e.target.value)); }} />
        <input className={input} value={word} placeholder={te ? "లింక్ పదం (ఉదా: suryahospital)" : "Link word (e.g. suryahospital)"} onChange={(e) => setWord(wordFrom(e.target.value))} />
        <select className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
          {KINDS.map((k) => <option key={k.id} value={k.id}>{te ? k.te : k.en}</option>)}
        </select>
        <button type="button" className={`${btn} w-full bg-emerald-600 text-white`} onClick={() => void adminCreate(word, name, kind).then((r) => { done(r); if (r?.ok) { setName(""); setWord(""); } })}>
          {te ? "➕ సృష్టించండి" : "➕ Create"}
        </button>
        {msg && <p role="status">{msg}</p>}
      </section>
      {list.isPending ? <Loading /> : list.isError ? <LoadFailed onRetry={() => void list.refetch()} /> : (list.data ?? []).map((b) => (
        <section key={b.word} className="space-y-2 rounded-2xl border-2 p-4">
          <h2 className="text-lg font-semibold">{b.name} <span className="text-sm font-normal">/talk/{b.word}</span></h2>
          <p className="text-sm">{te ? "వివరాలు" : "Facts"}: {b.facts} · {te ? "ఈరోజు కాల్స్" : "Calls today"}: {b.today}/{b.cap} · {b.live ? "📞 ON" : "OFF"}</p>
          <p className="text-sm">{te ? "యజమానులు" : "Owners"}: {b.owners.length ? b.owners.join(", ") : "—"}</p>
          <div className="flex gap-2">
            <input className={input} type="email" value={email[b.word] ?? ""} placeholder={te ? "యజమాని ఇమెయిల్" : "Owner's email"} onChange={(e) => setEmail({ ...email, [b.word]: e.target.value })} />
            <button type="button" className={`${btn} border-2`} onClick={() => void adminAddOwner(b.word, email[b.word] ?? "").then(done)}>{te ? "జోడించు" : "Add"}</button>
          </div>
          <div className="flex items-center gap-2">
            <input className={`${input} w-28`} inputMode="numeric" value={cap[b.word] ?? String(b.cap)} onChange={(e) => setCap({ ...cap, [b.word]: e.target.value.replace(/\D/g, "") })} aria-label={te ? "రోజుకు కాల్స్" : "Calls a day"} />
            <button type="button" className={`${btn} flex-1 ${b.live ? "border-2 border-red-400 text-red-700" : "bg-emerald-600 text-white"}`}
              onClick={() => void adminSetLive(b.word, !b.live, Number(cap[b.word] ?? b.cap)).then(done)}>
              {b.live ? (te ? "లైవ్ కాల్ ఆపు" : "Turn live calls off") : (te ? "📞 లైవ్ కాల్ ఆన్" : "📞 Turn live calls on")}
            </button>
          </div>
          {b.live && (
            <button type="button" className="min-h-11 underline" onClick={() => void adminSetLive(b.word, true, Number(cap[b.word] ?? b.cap)).then(done)}>
              {te ? "రోజుకు కాల్స్ మార్చు" : "Save calls a day"}
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
