// A temple's own page (deity, timings, festivals, about, map, live darshan and poojas there) and the add / edit form.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Navigation } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import {
  directionsUrl,
  errOf,
  mapsUrl,
  saveTemple,
  templeOf,
  textProblem,
  tu,
  type TempleFull,
  type TempleInput,
} from "@/lib/temple";
import { area, Card, Empty, EventCard, field, Note, primary, soft } from "./temple-ui";

export function TemplePlace({
  id,
  mine,
  onBack,
  onEvent,
  onEdit,
}: {
  id: string;
  mine: boolean;
  onBack: () => void;
  onEvent: (code: string) => void;
  onEdit: (t: TempleFull) => void;
}) {
  const { t } = useLang();
  const q = useQuery({ queryKey: ["temple", "place", id], queryFn: () => templeOf(id) });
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
  const x = q.data;
  if (!x)
    return (
      <div className="space-y-3">
        {back}
        <Note tone="warn">{t(tu.notFound)}</Note>
      </div>
    );
  const rows: [string, string, string | null][] = [
    ["🙏", t(tu.deity), x.deity],
    ["🕰️", t(tu.timings), x.timings],
    ["🎉", t(tu.festivals), x.festivals],
    ["📜", t(tu.about), x.about],
  ];
  return (
    <div className="space-y-4">
      {back}
      <header className="td-kolam relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100 p-6 shadow-sm">
        <div aria-hidden className="absolute -right-3 -top-2 text-7xl opacity-30">
          🛕
        </div>
        <h1 className="font-display text-3xl font-semibold leading-tight text-stone-800">
          {x.name}
        </h1>
        {x.town && <p className="mt-1 text-lg text-stone-700">📍 {x.town}</p>}
        {x.lat != null && x.lng != null && (
          <div className="relative z-10 mt-4 flex gap-2">
            <a
              className={`${soft} flex-1`}
              href={mapsUrl(x.lat, x.lng)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPin aria-hidden className="h-4 w-4" />
              {t(tu.map)}
            </a>
            <a
              className={`${primary} flex-1`}
              href={directionsUrl(x.lat, x.lng)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation aria-hidden className="h-4 w-4" />
              {t(tu.directions)}
            </a>
          </div>
        )}
      </header>
      {rows.some(([, , v]) => v) && (
        <Card className="space-y-3">
          {rows
            .filter(([, , v]) => v)
            .map(([icon, label, v]) => (
              <div key={label}>
                <p className="text-sm font-semibold text-orange-700">
                  {icon} {label}
                </p>
                <p className="whitespace-pre-line text-stone-800">{v}</p>
              </div>
            ))}
        </Card>
      )}
      <h2 className="font-display text-xl font-semibold text-stone-800">🪔 {t(tu.hereNow)}</h2>
      {x.events?.length ? (
        <div className="space-y-2">
          {x.events.map((e) => (
            <EventCard key={e.code ?? e.title} e={e} onOpen={() => e.code && onEvent(e.code)} />
          ))}
        </div>
      ) : (
        <Empty>{t(tu.nothingHere)}</Empty>
      )}
      {mine && (
        <button type="button" className={`${soft} w-full`} onClick={() => onEdit(x)}>
          ✏️ {t(tu.edit)}
        </button>
      )}
    </div>
  );
}

const blank: TempleInput = {
  name: "",
  town: "",
  deity: "",
  about: "",
  timings: "",
  festivals: "",
  lat: null,
  lng: null,
};

export function TempleForm({
  keyId,
  start,
  onDone,
}: {
  keyId: string;
  start: TempleFull | null;
  onDone: (id: string) => void;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [v, setV] = useState<TempleInput>(
    start
      ? {
          name: start.name,
          town: start.town ?? "",
          deity: start.deity ?? "",
          about: start.about ?? "",
          timings: start.timings ?? "",
          festivals: start.festivals ?? "",
          lat: start.lat,
          lng: start.lng,
        }
      : blank,
  );
  const [err, setErr] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const set = (k: keyof TempleInput) => (e: { target: { value: string } }) =>
    setV((o) => ({ ...o, [k]: e.target.value }));
  const save = useMutation({
    mutationFn: () => saveTemple(keyId, start?.id ?? null, v),
    onSuccess: (id) => {
      void qc.invalidateQueries({ queryKey: ["temple"] });
      onDone(id);
    },
    onError: (e) => setErr(t(errOf(e))),
  });
  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setV((o) => ({
          ...o,
          lat: +p.coords.latitude.toFixed(6),
          lng: +p.coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  const fields: [keyof TempleInput, string, string, boolean][] = [
    ["name", t(tu.tName), "", true],
    ["town", t(tu.tTown), "", false],
    ["deity", t(tu.tDeity), "", false],
    ["timings", t(tu.tTimings), t(tu.tTimingsHint), false],
    ["festivals", t(tu.tFestivals), "", false],
  ];
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-2xl font-semibold text-stone-800">
        🛕 {start ? t(tu.edit) : t(tu.addTemple)}
      </h2>
      {fields.map(([k, label, hint, req]) => (
        <label key={k} className="block space-y-1">
          <span className="text-sm font-semibold text-stone-700">
            {label}
            {req ? " *" : ""}
          </span>
          <input
            value={String(v[k] ?? "")}
            onChange={set(k)}
            placeholder={hint}
            maxLength={k === "festivals" ? 300 : k === "timings" ? 200 : 60}
            className={field}
          />
        </label>
      ))}
      <label className="block space-y-1">
        <span className="text-sm font-semibold text-stone-700">{t(tu.tAbout)}</span>
        <textarea value={v.about} onChange={set("about")} maxLength={600} className={area} />
      </label>
      <button type="button" className={`${soft} w-full`} onClick={locate} disabled={locating}>
        {v.lat != null ? t(tu.tLocated) : `📍 ${t(tu.tLocation)}`}
      </button>
      {err && <Note tone="warn">{err}</Note>}
      <button
        type="button"
        className={`${primary} w-full`}
        disabled={v.name.trim().length < 2 || save.isPending}
        onClick={() => {
          setErr(null);
          if (
            [v.name, v.town, v.deity, v.about, v.timings, v.festivals].some((x) => textProblem(x))
          ) {
            setErr(t(tu.errText));
            return;
          }
          save.mutate();
        }}
      >
        {t(tu.save)}
      </button>
    </Card>
  );
}
