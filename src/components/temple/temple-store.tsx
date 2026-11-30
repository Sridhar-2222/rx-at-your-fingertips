// My Temple Store (the devotee's vault): my darshans & poojas (manage), blessings for me, blessings I sent, what I
// joined, temples I added, my details. Everything here is the same as in the WhatsApp chat.
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLang } from "@/lib/i18n";
import {
  errOf,
  inviteText,
  saveProfile,
  setEvent,
  STATUS_NAME,
  tu,
  TYPE_INFO,
  whenText,
  youtubeOf,
  type Me,
  type TempleEvent,
  type TempleFull,
} from "@/lib/temple";
import { Card, Empty, EventCard, field, Note, primary, Section, soft } from "./temple-ui";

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

function MyEvent({ e, keyId, name }: { e: TempleEvent; keyId: string; name: string | null }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [link, setLink] = useState("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const run = useMutation({
    mutationFn: (x: { status: "live" | "ended" | "cancelled" | "link"; yt?: string | null }) =>
      setEvent(keyId, e.code!, x.status, x.yt ?? null),
    onSuccess: (_r, x) => {
      void qc.invalidateQueries({ queryKey: ["temple"] });
      setMsg(
        x.status === "live"
          ? { tone: "ok", text: t(tu.liveTold) }
          : { tone: "ok", text: t(tu.saved) },
      );
      if (x.status === "link") {
        setLink("");
        setOpen(false);
      }
    },
    onError: (err) => setMsg({ tone: "warn", text: t(errOf(err)) }),
  });
  const info = TYPE_INFO[e.type];
  return (
    <Card className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-orange-700">
          {info.icon} {t(info.name)} · {t(STATUS_NAME[e.status])} ·{" "}
          {e.is_public ? t(tu.everyone) : "👨‍👩‍👧"}
        </p>
        <p className="text-lg font-semibold text-stone-800">{e.title}</p>
        <p className="text-sm text-stone-600">
          {e.code} {e.starts_at ? `· 🕰️ ${whenText(e.starts_at)}` : ""}
        </p>
        <p className="text-sm text-stone-600">
          👥 {e.joined ?? 0} {t(tu.joinedN)} · ▶️ {e.watched ?? 0} · 🙏 {e.praying} · 🌸{" "}
          {e.blessings}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(e.status === "scheduled" || e.status === "ended") && (
          <button
            type="button"
            className={`${primary} col-span-2`}
            disabled={run.isPending}
            onClick={() =>
              e.youtube_id || e.has_video_file ? run.mutate({ status: "live" }) : setOpen(true)
            }
          >
            🔴 {t(tu.goLive)}
          </button>
        )}
        {e.status === "live" && (
          <button
            type="button"
            className={soft}
            disabled={run.isPending}
            onClick={() => run.mutate({ status: "ended" })}
          >
            ⚪ {t(tu.end)}
          </button>
        )}
        <button
          type="button"
          className={soft}
          onClick={() => void shareOut(inviteText({ ...e, owner_name: name }, lang))}
        >
          📤 {t(tu.shareInvite)}
        </button>
        <button type="button" className={soft} onClick={() => setOpen((o) => !o)}>
          🔗 YouTube
        </button>
        <button
          type="button"
          className={soft}
          disabled={run.isPending}
          onClick={() => {
            if (window.confirm(t(tu.confirmCancel))) run.mutate({ status: "cancelled" });
          }}
        >
          ❌ {t(tu.cancel)}
        </button>
      </div>
      {open && (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-sm font-semibold text-stone-700">{t(tu.changeLink)}</span>
            <input
              value={link}
              onChange={(x) => setLink(x.target.value)}
              inputMode="url"
              placeholder="https://youtube.com/live/…"
              className={field}
            />
          </label>
          <button
            type="button"
            className={`${primary} w-full`}
            disabled={!link.trim() || run.isPending}
            onClick={() => {
              const yt = youtubeOf(link);
              if (!yt) {
                setMsg({ tone: "warn", text: t(tu.errLink) });
                return;
              }
              run.mutate({
                status: e.status === "scheduled" || e.status === "ended" ? "live" : "link",
                yt,
              });
            }}
          >
            {e.status === "live" ? t(tu.save) : `🔴 ${t(tu.goLive)}`}
          </button>
        </div>
      )}
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
    </Card>
  );
}

function Profile({ me, keyId }: { me: Me; keyId: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState(me.name ?? "");
  const [language, setLanguage] = useState(me.language);
  const [role, setRole] = useState(me.role);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const run = useMutation({
    mutationFn: () => saveProfile(keyId, name, language, role),
    onSuccess: () => {
      setMsg({ tone: "ok", text: t(tu.saved) });
      void qc.invalidateQueries({ queryKey: ["temple", "me"] });
    },
    onError: (e) => setMsg({ tone: "warn", text: t(errOf(e)) }),
  });
  return (
    <Card className="space-y-3">
      <label className="block space-y-1">
        <span className="text-sm font-semibold text-stone-700">{t(tu.name)}</span>
        <input
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
      </label>
      <div>
        <p className="mb-1 text-sm font-semibold text-stone-700">{t(tu.language)}</p>
        <div className="grid grid-cols-2 gap-2">
          {(["te", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={language === l}
              onClick={() => setLanguage(l)}
              className={`${soft} ${language === l ? "!border-orange-400 !bg-orange-50" : ""}`}
            >
              {l === "te" ? "తెలుగు" : "English"}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-stone-500">{t(tu.langNote)}</p>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold text-stone-700">{t(tu.role)}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["watcher", "uploader"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={`${soft} ${role === r ? "!border-orange-400 !bg-orange-50" : ""}`}
            >
              {t(r === "watcher" ? tu.watcher : tu.uploader)}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className={`${primary} w-full`}
        disabled={run.isPending || name.trim().length < 2}
        onClick={() => {
          setMsg(null);
          run.mutate();
        }}
      >
        {t(tu.save)}
      </button>
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
    </Card>
  );
}

export function TempleStore({
  me,
  keyId,
  onEvent,
  onTemple,
  onAddTemple,
  onEditTemple,
  onSignOut,
}: {
  me: Me;
  keyId: string;
  onEvent: (code: string) => void;
  onTemple: (id: string) => void;
  onAddTemple: () => void;
  onEditTemple: (t: TempleFull) => void;
  onSignOut: () => void;
}) {
  const { t } = useLang();
  return (
    <div className="space-y-6">
      <header className="td-kolam rounded-[2rem] bg-gradient-to-br from-rose-100 via-amber-50 to-orange-100 p-6 text-center shadow-sm">
        <p className="text-5xl">
          <span className="td-flame">🪔</span>
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-stone-800">
          {t(tu.signInTitle)}
        </h1>
        <p className="text-lg text-stone-700">
          {t(tu.namaskaram)} {me.name ?? ""} 🙏
        </p>
      </header>

      <Section icon="🌸" title={t(tu.blessingsReceived)}>
        {me.blessings.length ? (
          <div className="space-y-2">
            {me.blessings.map((b, i) => (
              <div
                key={i}
                className="td-bloom rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-amber-50 p-4 shadow-sm"
              >
                <p className="whitespace-pre-line text-stone-800">“{b.note}”</p>
                <p className="mt-1 text-sm text-stone-600">
                  — {b.name ?? "🙏"} · {b.title} · {whenText(b.at)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <Empty>{t(tu.noBlessings)}</Empty>
        )}
      </Section>

      <Section icon="🪔" title={t(tu.myEvents)}>
        {me.mine.length ? (
          <div className="space-y-3">
            {me.mine.map((e) => (
              <MyEvent key={e.code} e={e} keyId={keyId} name={me.name} />
            ))}
          </div>
        ) : (
          <Empty>{t(tu.noMine)}</Empty>
        )}
      </Section>

      <Section icon="🙏" title={t(tu.joinedEvents)}>
        {me.joined.length ? (
          <div className="space-y-2">
            {me.joined.map((e) => (
              <EventCard key={e.code} e={e} onOpen={() => e.code && onEvent(e.code)} />
            ))}
          </div>
        ) : (
          <Empty>{t(tu.noJoined)}</Empty>
        )}
      </Section>

      {me.sent.length > 0 && (
        <Section icon="💌" title={t(tu.blessingsSent)}>
          <div className="space-y-2">
            {me.sent.map((b, i) => (
              <Card key={i}>
                <p className="text-stone-800">“{b.note}”</p>
                <p className="text-sm text-stone-600">
                  {b.title} · {whenText(b.at)}
                </p>
              </Card>
            ))}
          </div>
        </Section>
      )}

      <Section
        icon="🛕"
        title={t(tu.myTemples)}
        right={
          me.temples.length < 5 ? (
            <button type="button" className={soft} onClick={onAddTemple}>
              ➕ {t(tu.addTemple)}
            </button>
          ) : undefined
        }
      >
        {me.temples.length ? (
          <div className="space-y-2">
            {me.temples.map((x) => (
              <Card key={x.id} className="flex items-center justify-between gap-2">
                <button type="button" className="min-w-0 text-left" onClick={() => onTemple(x.id)}>
                  <p className="truncate font-semibold text-stone-800">🛕 {x.name}</p>
                  <p className="truncate text-sm text-stone-600">
                    {[x.deity, x.town].filter(Boolean).join(" · ")}
                  </p>
                </button>
                <button type="button" className={soft} onClick={() => onEditTemple(x)}>
                  ✏️
                </button>
              </Card>
            ))}
          </div>
        ) : (
          <Empty>{t(tu.noTemples)}</Empty>
        )}
      </Section>

      <Section icon="👤" title={t(tu.profile)}>
        <Profile me={me} keyId={keyId} />
      </Section>
      <button type="button" className={`${soft} w-full`} onClick={onSignOut}>
        {t(tu.signOut)}
      </button>
    </div>
  );
}
