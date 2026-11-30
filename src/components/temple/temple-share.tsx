// Share with devotees: live darshan, temple video, friend's visit or family pooja → invitation code to forward.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Share2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import {
  createEvent,
  errOf,
  inviteText,
  istLocalToIso,
  textProblem,
  tu,
  TYPE_INFO,
  youtubeOf,
  type EvType,
  type TempleCard,
} from "@/lib/temple";
import { Card, field, Note, primary, soft } from "./temple-ui";

const TYPES: EvType[] = ["darshan", "family_pooja", "video", "friend_visit"];

async function shareOut(text: string) {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return;
    }
  } catch {
    /* closed */
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

export function TempleShare({
  keyId,
  name,
  temples,
  onOpen,
}: {
  keyId: string;
  name: string | null;
  temples: TempleCard[];
  onOpen: (code: string) => void;
}) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [type, setType] = useState<EvType>("darshan");
  const [title, setTitle] = useState("");
  const [temple, setTemple] = useState("");
  const [link, setLink] = useState("");
  const [when, setWhen] = useState("");
  const [pub, setPub] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const run = useMutation({
    mutationFn: () =>
      createEvent(keyId, {
        type,
        title,
        youtube: link.trim() ? youtubeOf(link) : null,
        temple: temple || null,
        startsAt: type === "family_pooja" ? istLocalToIso(when) : null,
        isPublic: pub && (type === "darshan" || type === "video"),
      }),
    onSuccess: (code) => {
      setDone(code);
      void qc.invalidateQueries({ queryKey: ["temple"] });
    },
    onError: (e) => setErr(t(errOf(e))),
  });

  if (done) {
    const ev = {
      code: done,
      title,
      type,
      starts_at: type === "family_pooja" ? istLocalToIso(when) : null,
      owner_name: name,
      temple: temples.find((x) => x.id === temple) ?? null,
    };
    return (
      <Card className="td-bloom space-y-3 bg-gradient-to-br from-amber-50 to-rose-50 text-center">
        <p className="text-5xl">
          <span className="td-flame">🪔</span>
        </p>
        <p className="text-stone-700">{t(tu.ready)}</p>
        <p className="font-display text-4xl font-semibold tracking-widest text-orange-700">
          {done}
        </p>
        <p className="text-stone-700">{t(tu.forward)}</p>
        <button
          type="button"
          className={`${primary} w-full`}
          onClick={() => void shareOut(inviteText(ev, lang))}
        >
          <Share2 aria-hidden className="h-4 w-4" />
          {t(tu.shareInvite)}
        </button>
        <div className="flex gap-2">
          <button type="button" className={`${soft} flex-1`} onClick={() => onOpen(done)}>
            ▶️ {t(tu.open)}
          </button>
          <button
            type="button"
            className={`${soft} flex-1`}
            onClick={() => {
              setDone(null);
              setTitle("");
              setLink("");
              setWhen("");
            }}
          >
            ➕ {t(tu.tabShare)}
          </button>
        </div>
      </Card>
    );
  }

  const needsLink = type !== "family_pooja";
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold text-stone-800">📹 {t(tu.shareTitle)}</h1>
      <div>
        <p className="mb-2 font-semibold text-stone-700">{t(tu.whatShare)}</p>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={type === x}
              onClick={() => setType(x)}
              className={`min-h-20 rounded-3xl border p-3 text-left transition active:scale-[0.98] ${type === x ? "border-orange-400 bg-gradient-to-br from-orange-100 to-amber-50 shadow-md" : "border-amber-100 bg-white/90"}`}
            >
              <span aria-hidden className="block text-2xl">
                {TYPE_INFO[x].icon}
              </span>
              <span className="font-semibold text-stone-800">{t(TYPE_INFO[x].name)}</span>
            </button>
          ))}
        </div>
      </div>
      <Card className="space-y-3">
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-stone-700">{t(tu.evTitle)} *</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            placeholder={t(tu.evTitleHint)}
            className={field}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-stone-700">{t(tu.whichTemple)}</span>
          <select value={temple} onChange={(e) => setTemple(e.target.value)} className={field}>
            <option value="">{t(tu.noTemple)}</option>
            {temples.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.town ? `, ${x.town}` : ""}
              </option>
            ))}
          </select>
        </label>
        {type === "family_pooja" && (
          <label className="block space-y-1">
            <span className="text-sm font-semibold text-stone-700">{t(tu.when)} * (IST)</span>
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              className={field}
            />
          </label>
        )}
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-stone-700">
            {t(tu.ytLink)}
            {needsLink ? " *" : ""}
          </span>
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            inputMode="url"
            placeholder="https://youtube.com/live/…"
            className={field}
          />
          <span className="block text-xs text-stone-500">
            {needsLink ? t(tu.ytHint) : t(tu.ytLater)}
          </span>
        </label>
        {(type === "darshan" || type === "video") && (
          <div>
            <p className="mb-1 text-sm font-semibold text-stone-700">{t(tu.whoSees)}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={!pub}
                onClick={() => setPub(false)}
                className={`${soft} ${!pub ? "!border-orange-400 !bg-orange-50" : ""}`}
              >
                {t(tu.family)}
              </button>
              <button
                type="button"
                aria-pressed={pub}
                onClick={() => setPub(true)}
                className={`${soft} ${pub ? "!border-orange-400 !bg-orange-50" : ""}`}
              >
                {t(tu.everyone)}
              </button>
            </div>
          </div>
        )}
      </Card>
      {err && <Note tone="warn">{err}</Note>}
      <button
        type="button"
        className={`${primary} w-full text-lg`}
        disabled={run.isPending}
        onClick={() => {
          setErr(null);
          const tt = title.trim();
          if (tt.length < 3 || tt.length > 80) {
            setErr(t(tu.errTitle));
            return;
          }
          if (textProblem(tt)) {
            setErr(t(tu.errText));
            return;
          }
          if (link.trim() && !youtubeOf(link)) {
            setErr(t(tu.errLink));
            return;
          }
          if (needsLink && !link.trim()) {
            setErr(t(tu.errLink));
            return;
          }
          if (type === "family_pooja" && !istLocalToIso(when)) {
            setErr(t(tu.errTime));
            return;
          }
          run.mutate();
        }}
      >
        🪔 {t(tu.create)}
      </button>
    </div>
  );
}
