// One darshan / video / visit / pooja: watch, pray with them, send a blessing, temple map, share the invitation.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Flag, MapPin, Navigation, Share2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import {
  act,
  botLink,
  directionsUrl,
  errOf,
  eventOf,
  inviteText,
  mapsUrl,
  STATUS_NAME,
  textProblem,
  tu,
  TYPE_INFO,
  whenText,
} from "@/lib/temple";
import { area, Card, Note, primary, SignInCard, soft, YouTubeFrame } from "./temple-ui";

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

export function TempleEventView({
  code,
  keyId,
  onBack,
  onTemple,
}: {
  code: string;
  keyId: string | null;
  onBack: () => void;
  onTemple: (id: string) => void;
}) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["temple", "event", code], queryFn: () => eventOf(code) });
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const [prayed, setPrayed] = useState(false);
  const [reported, setReported] = useState(false);
  const run = useMutation({
    mutationFn: (x: { action: "watch" | "praying_now" | "blessing" | "report"; note?: string }) =>
      act(keyId!, code, x.action, x.note),
    onSuccess: (_r, x) => {
      void qc.invalidateQueries({ queryKey: ["temple"] });
      if (x.action === "praying_now") setPrayed(true);
      if (x.action === "blessing") {
        setNote("");
        setMsg({ tone: "ok", text: t(tu.blessSent) });
      }
      if (x.action === "report") setReported(true);
    },
    onError: (e) => setMsg({ tone: "warn", text: t(errOf(e)) }),
  });

  // A signed-in devotee opening a video counts as one watch (taps inside the YouTube frame cannot be seen by the page).
  const counted = useRef(false);
  useEffect(() => {
    if (!keyId || counted.current || !q.data?.youtube_id) return;
    counted.current = true;
    void act(keyId, code, "watch").catch(() => {});
  }, [keyId, code, q.data?.youtube_id]);

  const back = (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1 text-stone-600"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" />
      {t(tu.back)}
    </button>
  );
  if (q.isLoading)
    return (
      <div className="space-y-3">
        {back}
        <Loading />
      </div>
    );
  if (q.isError)
    return (
      <div className="space-y-3">
        {back}
        <LoadFailed onRetry={() => void q.refetch()} />
      </div>
    );
  const e = q.data;
  if (!e)
    return (
      <div className="space-y-3">
        {back}
        <Note tone="warn">{t(tu.notFound)}</Note>
      </div>
    );
  const info = TYPE_INFO[e.type];
  const tp = e.temple;

  return (
    <div className="space-y-4">
      {back}
      <div className="space-y-1">
        <p className="text-sm font-semibold text-orange-700">
          {info.icon} {t(info.name)} · {t(STATUS_NAME[e.status])}
        </p>
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-800">
          {e.title}
        </h1>
        <p className="text-stone-600">
          {e.owner_name ? `👤 ${e.owner_name}` : ""}
          {e.starts_at ? ` · 🕰️ ${whenText(e.starts_at)}` : ""}
        </p>
      </div>

      {e.youtube_id ? (
        <YouTubeFrame id={e.youtube_id} title={e.title} />
      ) : e.has_video_file ? (
        <Card className="space-y-2 text-center">
          <p className="text-stone-700">{t(tu.videoInChat)}</p>
          <a
            className={`${primary} w-full`}
            href={botLink(`TEMPLE ${e.code ?? code}`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            ▶️ WhatsApp
          </a>
        </Card>
      ) : (
        <Card className="td-kolam text-center">
          <p className="text-4xl">
            <span className="td-flame">🪔</span>
          </p>
          <p className="mt-2 text-stone-700">{t(tu.notStarted)}</p>
        </Card>
      )}

      <div className="flex items-center justify-center gap-6 text-stone-700">
        <span className="text-lg">
          🙏 <b>{e.praying}</b> <span className="text-sm">{t(tu.prayingCount)}</span>
        </span>
        <span className="text-lg">
          🌸 <b>{e.blessings}</b> <span className="text-sm">{t(tu.blessingCount)}</span>
        </span>
      </div>

      {!keyId ? (
        <SignInCard compact />
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            disabled={prayed || run.isPending}
            onClick={() => run.mutate({ action: "praying_now" })}
            className={`${primary} w-full text-lg`}
          >
            {prayed ? t(tu.prayingDone) : `🙏 ${t(tu.praying)}`}
          </button>
          <Card className="space-y-2 bg-gradient-to-br from-rose-50 to-amber-50">
            <label htmlFor="td-bless" className="block font-semibold text-stone-800">
              🌸 {t(tu.bless)}
            </label>
            <textarea
              id="td-bless"
              value={note}
              maxLength={300}
              onChange={(x) => setNote(x.target.value)}
              placeholder={t(tu.blessHint)}
              className={area}
            />
            <button
              type="button"
              className={`${primary} w-full`}
              disabled={!note.trim() || run.isPending}
              onClick={() => {
                setMsg(null);
                if (textProblem(note)) {
                  setMsg({ tone: "warn", text: t(tu.errText) });
                  return;
                }
                run.mutate({ action: "blessing", note: note.trim() });
              }}
            >
              {t(tu.send)}
            </button>
          </Card>
        </div>
      )}
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}

      {tp && (
        <Card className="space-y-2">
          <button type="button" onClick={() => onTemple(tp.id)} className="text-left">
            <p className="font-semibold text-stone-800">🛕 {tp.name}</p>
            <p className="text-sm text-stone-600">
              {[tp.deity, tp.town].filter(Boolean).join(" · ")}
            </p>
          </button>
          {tp.lat != null && tp.lng != null && (
            <div className="flex gap-2">
              <a
                className={`${soft} flex-1`}
                href={mapsUrl(tp.lat, tp.lng)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin aria-hidden className="h-4 w-4" />
                {t(tu.map)}
              </a>
              <a
                className={`${soft} flex-1`}
                href={directionsUrl(tp.lat, tp.lng)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation aria-hidden className="h-4 w-4" />
                {t(tu.directions)}
              </a>
            </div>
          )}
        </Card>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          className={`${soft} flex-1`}
          onClick={() => void shareOut(inviteText({ ...e, code: e.code ?? code }, lang))}
        >
          <Share2 aria-hidden className="h-4 w-4" />
          {t(tu.shareInvite)}
        </button>
        {e.is_public && keyId && (
          <button
            type="button"
            aria-label={t(tu.report)}
            className={soft}
            disabled={reported || run.isPending}
            onClick={() => run.mutate({ action: "report" })}
          >
            <Flag aria-hidden className="h-4 w-4" />
          </button>
        )}
      </div>
      {reported && <Note>{t(tu.reported)}</Note>}
    </div>
  );
}
