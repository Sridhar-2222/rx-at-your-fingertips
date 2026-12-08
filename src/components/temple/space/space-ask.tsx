// Ask the temple (owner, 8 Dec 2026): Home of Temple Circles, right under the name. A devotee speaks or types one question
// about the chosen temple; /api/temple-ask answers only from that temple's public page and our reading lists, with the
// sources listed, or says it has no checked answer and offers the help request. The answer can be read aloud.
// Rules: lib/temple-ask.ts. Nothing is stored on the phone or the server.
import { useState } from "react";
import { OnlineAsk, useListen } from "@/components/speech-input";
import { ASK_MAX, ASK_TEXT, questionOk } from "@/lib/temple-ask";
import { Card, FIELD, GO, SOFT } from "./space-ui";

type Reply = { answered: boolean; answer: string };

function say(text: string) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "te-IN";
    u.rate = 0.9;
    s.speak(u);
  } catch {
    /* no voice on this phone */
  }
}

export function AskTemple({
  keyId,
  temple,
  onAskPujari,
}: {
  keyId: string | null;
  temple: { id: string; name: string } | null;
  /** Opens the help request with the question filled in. */
  onAskPujari: (question: string) => void;
}) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const v = useListen("te", (heard) => {
    setQ(heard.slice(0, ASK_MAX));
    void ask(heard.slice(0, ASK_MAX));
  });

  async function ask(question = q) {
    setReply(null);
    setErr(null);
    if (!keyId) return setErr(ASK_TEXT.signIn);
    if (!temple) return setErr(ASK_TEXT.pickTemple);
    if (!questionOk(question)) return setErr(ASK_TEXT.failed.bad_input);
    setBusy(true);
    try {
      const r = await fetch("/api/temple-ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: keyId, temple: temple.id, question, lang: "te" }),
      });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; answered?: boolean; answer?: string; error?: string } | null;
      if (!j?.ok) {
        const code = (j?.error ?? "other") as keyof typeof ASK_TEXT.failed;
        setErr(ASK_TEXT.failed[code] ?? ASK_TEXT.failed.other);
        return;
      }
      setReply({ answered: !!j.answered, answer: j.answer ?? "" });
    } catch {
      setErr(ASK_TEXT.failed.other);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-testid="ask-temple">
    <Card className="!bg-[#fffaf3] text-[#3a2414]">
      <p className="text-xl font-bold">{ASK_TEXT.title}</p>
      <p className="mt-1 text-sm">
        {temple ? <b>{temple.name}</b> : null}
        {temple ? " · " : ""}
        {ASK_TEXT.sub}
      </p>
      <textarea
        className={`${FIELD} mt-2`}
        rows={2}
        maxLength={ASK_MAX}
        value={q}
        placeholder={ASK_TEXT.placeholder}
        aria-label={ASK_TEXT.title}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className={SOFT} onClick={() => (v.listening ? v.stop() : v.listen())} disabled={busy}>
          {v.listening ? "🔴 వింటున్నాను…" : ASK_TEXT.speak}
        </button>
        <button type="button" className={GO} onClick={() => void ask()} disabled={busy || q.trim().length < 2}>
          {busy ? ASK_TEXT.thinking : ASK_TEXT.ask}
        </button>
      </div>
      <OnlineAsk v={v} />
      {err && (
        <p role="alert" className="mt-2 text-sm font-semibold text-rose-800">
          {err}
        </p>
      )}
      {reply && (
        <div className="mt-3 rounded-xl border border-[#dcc3a3] bg-white p-3" data-testid="ask-reply">
          <p className="whitespace-pre-line">{reply.answer}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className={SOFT} onClick={() => say(reply.answer)}>
              🔊 వినండి
            </button>
            {!reply.answered && (
              <button type="button" className={GO} onClick={() => onAskPujari(q)}>
                {ASK_TEXT.askPujari}
              </button>
            )}
          </div>
        </div>
      )}
      <p className="mt-2 text-xs opacity-75">{ASK_TEXT.note}</p>
    </Card>
    </div>
  );
}
