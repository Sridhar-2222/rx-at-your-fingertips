// Temple Doorway decorated page (/temple?d=<share token>, v51): the card picture, the slokas with meanings, the photos,
// the temple's details and a big "Join in WhatsApp" button. Opened from the link under a forwarded card. The person who
// made it (signed in on this phone from WhatsApp) also gets "Edit decoration" with every choice the WhatsApp screen has.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import { botLink, directionsUrl, mapsUrl, readKey, TYPE_INFO, whenText } from "@/lib/temple";
import {
  DEITIES,
  FRAMES,
  MAX_SLOKAS,
  OCCASIONS,
  SLOKAS,
  THEMES,
  decorOf,
  occasionName,
  slokaOf,
  wordsProblem,
  type Decor,
} from "@/lib/temple-decor";
import {
  cardSrc,
  loadDecorPage,
  myDecor,
  photoSrc,
  saveMyDecor,
  type DecorPage,
} from "@/lib/temple-decor-page";
import { area, Card, field, Note, primary, Section, soft, YouTubeFrame } from "./temple-ui";

const w = (en: string, te: string) => ({ en, te });

export function TempleDecorPage({ token, onBack }: { token: string; onBack: () => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const page = useQuery({
    queryKey: ["temple", "decor", token],
    queryFn: () => loadDecorPage(token),
  });
  const key = typeof window === "undefined" ? null : readKey();
  const code = page.data?.code ?? null;
  const mine = useQuery({
    queryKey: ["temple", "decor-mine", key, code],
    queryFn: () => myDecor(key!, code!),
    enabled: !!key && !!code,
    retry: false,
  });
  const [big, setBig] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);

  if (page.isLoading) return <Loading />;
  if (page.isError) return <LoadFailed onRetry={() => void page.refetch()} />;
  const p = page.data;
  if (!p) {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-4xl">🪔</p>
        <p className="text-lg text-stone-700">
          {t(
            w(
              "This card has ended or the link is not right.",
              "ఈ కార్డు ముగిసింది, లేదా లింక్ సరైనది కాదు.",
            ),
          )}
        </p>
        <button type="button" className={soft} onClick={onBack}>
          🛕 {t(w("Temple Circles", "Temple Circles"))}
        </button>
      </Card>
    );
  }
  const d = p.decor;
  const info = TYPE_INFO[p.type];
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.title, url });
      else {
        await navigator.clipboard.writeText(url);
        alertOnce(t(w("Link copied", "లింక్ కాపీ అయింది")));
      }
    } catch {
      /* closed */
    }
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="text-sm font-semibold text-orange-700">
        ← {t(w("Temple Circles", "Temple Circles"))}
      </button>
      <figure className="td-bloom overflow-hidden rounded-[2rem] border border-amber-200 bg-white shadow-lg shadow-orange-100">
        <img
          src={cardSrc(token, p.version)}
          alt={p.title}
          width={1080}
          height={1350}
          className="block h-auto w-full"
        />
      </figure>

      <div className="space-y-1 text-center">
        <p className="text-sm font-semibold text-rose-700">
          {info.icon} {[occasionName(d.occasion, lang), t(info.name)].filter(Boolean).join(" · ")}
        </p>
        <h1 className="font-display text-3xl font-semibold text-stone-800">{p.title}</h1>
        {d.family && <p className="text-lg font-semibold text-stone-700">{d.family}</p>}
        {p.starts_at && d.show_time && <p className="text-stone-600">🕰️ {whenText(p.starts_at)}</p>}
        {p.owner_name && (
          <p className="text-stone-600">
            {t(w(`With love, ${p.owner_name}`, `${p.owner_name} ఆహ్వానం`))} 🙏
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a className={primary} href={botLink(`TEMPLE ${p.code}`)} target="_blank" rel="noreferrer">
          🙏 {t(w("Join in WhatsApp", "వాట్సాప్‌లో చేరండి"))}
        </a>
        <button type="button" className={soft} onClick={() => void share()}>
          📤 {t(w("Share", "పంపండి"))}
        </button>
      </div>

      {p.status === "live" && p.youtube_id && <YouTubeFrame id={p.youtube_id} title={p.title} />}

      {(d.slokas.length > 0 || d.own_lines) && (
        <Section icon="🕉️" title={t(w("Slokas", "శ్లోకాలు"))}>
          <div className="space-y-3">
            {d.slokas
              .map((id) => slokaOf(id))
              .filter(Boolean)
              .map((s) => (
                <SlokaCard key={s!.id} id={s!.id} open={d.meaning} />
              ))}
            {d.own_lines && (
              <Card>
                <p className="whitespace-pre-line text-center text-lg text-rose-800">
                  🙏 {d.own_lines}
                </p>
              </Card>
            )}
          </div>
        </Section>
      )}

      {p.photos > 0 && (
        <Section icon="📷" title={t(w("Photos", "ఫోటోలు"))}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: p.photos }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setBig(i)}
                className="overflow-hidden rounded-2xl border border-amber-200 bg-white"
              >
                <img
                  src={photoSrc(token, i)}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              </button>
            ))}
          </div>
        </Section>
      )}
      {big !== null && (
        <button
          type="button"
          onClick={() => setBig(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3"
          aria-label={t(w("Close", "మూసేయండి"))}
        >
          <img src={photoSrc(token, big)} alt="" className="max-h-full max-w-full rounded-2xl" />
        </button>
      )}

      {p.temple && <TempleInfo tp={p.temple} />}

      {mine.data && (
        <Card className="space-y-3 border-orange-300">
          <p className="font-semibold text-stone-800">
            🎨 {t(w("This is your card", "ఇది మీ కార్డు"))}
          </p>
          {!editing ? (
            <button type="button" className={primary} onClick={() => setEditing(true)}>
              ✏️ {t(w("Edit decoration", "అలంకరణ మార్చండి"))}
            </button>
          ) : (
            <DecorEditor
              start={decorOf(mine.data.decor ?? {}).decor}
              onCancel={() => setEditing(false)}
              onSave={async (nd) => {
                await saveMyDecor(key!, p.code, nd);
                setEditing(false);
                await qc.invalidateQueries({ queryKey: ["temple", "decor", token] });
                await qc.invalidateQueries({ queryKey: ["temple", "decor-mine"] });
              }}
            />
          )}
          <p className="text-sm text-stone-600">
            {t(
              w(
                "Photos are added in WhatsApp: open the event → 🎨 Decorate → 📷 Photos.",
                "ఫోటోలు వాట్సాప్‌లో చేర్చండి: కార్యక్రమం → 🎨 అలంకరించండి → 📷 ఫోటోలు.",
              ),
            )}
          </p>
        </Card>
      )}
    </div>
  );
}

let alerted = false;
function alertOnce(msg: string) {
  if (!alerted) {
    alerted = true;
    window.alert(msg);
    setTimeout(() => (alerted = false), 3000);
  }
}

function SlokaCard({ id, open }: { id: string; open: boolean }) {
  const { t, lang } = useLang();
  const s = slokaOf(id)!;
  const [show, setShow] = useState(open);
  const dt = DEITIES.find((x) => x.id === s.deity);
  return (
    <Card className="space-y-2 text-center">
      <p className="text-sm font-semibold text-orange-700">
        {dt ? (lang === "te" ? dt.te : dt.en) : ""} · {lang === "te" ? s.name_te : s.name_en}
      </p>
      <div className="space-y-1 text-xl leading-relaxed text-stone-800">
        {s.lines.map((ln) => (
          <p key={ln}>{ln}</p>
        ))}
      </div>
      {show ? (
        <p className="text-stone-600">{lang === "te" ? s.meaning_te : s.meaning_en}</p>
      ) : (
        <button
          type="button"
          className="text-sm font-semibold text-orange-700"
          onClick={() => setShow(true)}
        >
          📖 {t(w("Meaning", "అర్థం"))}
        </button>
      )}
    </Card>
  );
}

function TempleInfo({ tp }: { tp: NonNullable<DecorPage["temple"]> }) {
  const { t } = useLang();
  return (
    <Section icon="🛕" title={`${tp.name}${tp.town ? `, ${tp.town}` : ""}`}>
      <Card className="space-y-2">
        {tp.deity && <p>🙏 {tp.deity}</p>}
        {tp.timings && <p>🕰️ {tp.timings}</p>}
        {tp.festivals && <p>🎉 {tp.festivals}</p>}
        {tp.about && <p className="whitespace-pre-line text-stone-700">{tp.about}</p>}
        {tp.lat != null && tp.lng != null && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a className={soft} href={mapsUrl(tp.lat, tp.lng)} target="_blank" rel="noreferrer">
              📍 {t(w("Map", "పటం"))}
            </a>
            <a
              className={soft}
              href={directionsUrl(tp.lat, tp.lng)}
              target="_blank"
              rel="noreferrer"
            >
              🧭 {t(w("Directions", "దారి"))}
            </a>
          </div>
        )}
      </Card>
    </Section>
  );
}

/** Every choice of the WhatsApp decorate screen, with more room: look, border, slokas by deity, words, details. */
export function DecorEditor({
  start,
  onSave,
  onCancel,
}: {
  start: Decor;
  onSave: (d: Decor) => Promise<void>;
  onCancel: () => void;
}) {
  const { t, lang } = useLang();
  const [d, setD] = useState<Decor>(start);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const L = (x: { te: string; en: string }) => (lang === "te" ? x.te : x.en);
  const byDeity = useMemo(
    () => DEITIES.map((x) => ({ x, list: SLOKAS.filter((s) => s.deity === x.id) })),
    [],
  );
  const chip = (on: boolean) =>
    `rounded-2xl border px-3 py-2 text-left text-sm font-semibold transition ${on ? "border-orange-500 bg-orange-50 text-orange-900" : "border-amber-200 bg-white text-stone-700"}`;
  const toggleSloka = (id: string) =>
    setD((v) => ({
      ...v,
      slokas: v.slokas.includes(id)
        ? v.slokas.filter((x) => x !== id)
        : v.slokas.length >= MAX_SLOKAS
          ? v.slokas
          : [...v.slokas, id],
    }));
  const save = async () => {
    if ((d.own_lines && wordsProblem(d.own_lines)) || (d.family && wordsProblem(d.family))) {
      setErr(
        t(
          w(
            "No phone numbers or links in your words, please.",
            "మీ మాటల్లో ఫోన్ నంబర్లు, లింక్‌లు వద్దు.",
          ),
        ),
      );
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await onSave(decorOf(d as unknown as Record<string, unknown>).decor);
    } catch {
      setErr(t(w("Could not save. Please try again.", "ఉంచలేకపోయాం. మళ్ళీ ప్రయత్నించండి.")));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="font-semibold">{t(w("Background", "నేపథ్యం"))}</legend>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((x) => (
            <button
              key={x.id}
              type="button"
              className={chip(d.theme === x.id)}
              onClick={() => setD({ ...d, theme: x.id })}
            >
              {L(x)}
              <span className="block text-xs font-normal text-stone-500">
                {lang === "te" ? x.hint_te : x.hint_en}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="font-semibold">{t(w("Border", "అంచు"))}</legend>
        <div className="grid grid-cols-3 gap-2">
          {FRAMES.map((x) => (
            <button
              key={x.id}
              type="button"
              className={chip(d.frame === x.id)}
              onClick={() => setD({ ...d, frame: x.id })}
            >
              {L(x)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="font-semibold">
          {t(
            w(
              `Slokas (${d.slokas.length}/${MAX_SLOKAS})`,
              `శ్లోకాలు (${d.slokas.length}/${MAX_SLOKAS})`,
            ),
          )}
        </legend>
        {byDeity.map(({ x, list }) => (
          <div key={x.id} className="space-y-1">
            <p className="text-sm font-semibold text-orange-800">{L(x)}</p>
            {list.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`${chip(d.slokas.includes(s.id))} w-full`}
                onClick={() => toggleSloka(s.id)}
              >
                {d.slokas.includes(s.id) ? "✅ " : ""}
                {lang === "te" ? s.name_te : s.name_en}
                <span className="block text-xs font-normal text-stone-500">{s.lines[0]}</span>
              </button>
            ))}
          </div>
        ))}
      </fieldset>
      <label className="block space-y-1">
        <span className="font-semibold">
          {t(w("Your own lines (optional)", "మీ మాటలు (ఐచ్ఛికం)"))}
        </span>
        <textarea
          className={area}
          maxLength={300}
          value={d.own_lines ?? ""}
          onChange={(e) => setD({ ...d, own_lines: e.target.value || null })}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">{t(w("Occasion", "సందర్భం"))}</span>
        <select
          className={field}
          value={d.occasion ?? ""}
          onChange={(e) => setD({ ...d, occasion: (e.target.value || null) as Decor["occasion"] })}
        >
          <option value="">—</option>
          {OCCASIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {L(o)}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">
          {t(w("Family names (optional)", "కుటుంబం పేర్లు (ఐచ్ఛికం)"))}
        </span>
        <input
          className={field}
          maxLength={120}
          value={d.family ?? ""}
          onChange={(e) => setD({ ...d, family: e.target.value || null })}
        />
      </label>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-1 font-semibold">
          {t(w("Show on the card", "కార్డుపై చూపించండి"))}
        </legend>
        {(
          [
            ["show_temple", w("🛕 Temple name", "🛕 గుడి పేరు")],
            ["show_time", w("🕰️ Time", "🕰️ సమయం")],
            ["show_name", w("👤 My name", "👤 నా పేరు")],
            ["meaning", w("📖 Sloka meaning", "📖 శ్లోకార్థం")],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={chip(d[k])}
            onClick={() => setD({ ...d, [k]: !d[k] })}
          >
            {d[k] ? "✅ " : ""}
            {t(label)}
          </button>
        ))}
      </fieldset>
      {err && <Note tone="warn">{err}</Note>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={primary} disabled={busy} onClick={() => void save()}>
          🙏 {t(w("Save card", "కార్డు ఉంచండి"))}
        </button>
        <button type="button" className={soft} onClick={onCancel}>
          {t(w("Cancel", "వద్దు"))}
        </button>
      </div>
    </div>
  );
}
