import { useEffect, useId, useState } from "react";
import { useLang } from "@/lib/i18n";
import { LOCAL_VIDEO_ACCEPT, localVideoUi as u, validateLocalVideo, type LocalVideoError } from "@/lib/local-video";

/** Deliberately local-only: choosing a file creates a blob URL, never an upload or a saved record. */
export function LocalVideoPlayer() {
  const { t } = useLang();
  const headingId = useId();
  const inputId = useId();
  const [source, setSource] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<LocalVideoError | null>(null);

  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);

  function choose(file: File | undefined) {
    if (!file) return;
    const invalid = validateLocalVideo(file);
    if (invalid) { setError(invalid); return; }
    try {
      const url = URL.createObjectURL(file);
      setSource({ url, name: file.name });
      setError(null);
    } catch { setError("unavailable"); }
  }

  return (
    <section aria-labelledby={headingId} className="space-y-3 rounded-2xl border-2 border-primary bg-card p-4">
      <h2 id={headingId} className="text-xl font-bold text-primary">{t(u.title)}</h2>
      <p className="text-sm text-muted-foreground">{t(u.privacy)}</p>
      <label htmlFor={inputId} className="inline-flex min-h-12 cursor-pointer items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
        {t(source ? u.replace : u.choose)}
        <input id={inputId} type="file" accept={LOCAL_VIDEO_ACCEPT} className="sr-only" onChange={event => {
          choose(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      </label>
      {source ? (
        <>
          <p className="break-all text-sm">{source.name}</p>
          <video key={source.url} src={source.url} controls playsInline preload="metadata" aria-label={t(u.player)}
            className="aspect-video w-full rounded-xl bg-foreground" onError={() => setError("unavailable")} />
          <button type="button" className="min-h-11 rounded-lg border-2 border-primary px-3 font-semibold text-primary" onClick={() => { setSource(null); setError(null); }}>{t(u.remove)}</button>
        </>
      ) : <p role="status" className="rounded-xl bg-muted p-3 text-sm">{t(u.empty)}</p>}
      {error && <p role="alert" className="font-semibold text-destructive">{t(error === "empty" ? u.emptyFile : error === "type" ? u.badType : u.unavailable)}</p>}
    </section>
  );
}

