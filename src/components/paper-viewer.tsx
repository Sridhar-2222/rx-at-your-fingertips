import { useEffect, useState } from "react";
import { getPaper, playType, safeOpenType } from "@/lib/phone-papers";

/** True when a phone file can be shown right inside the list: a photo, a video clip or a voice note. */
export function viewableInline(p: { name: string; type: string }): boolean {
  const t = safeOpenType(p);
  return Boolean(playType(p) || (t && t.startsWith("image/")));
}

/**
 * Shows one phone file inline (owner, 9 Nov 2026: "video player clips on each account"). The file is read from
 * this phone's own storage and re-typed as plain image / video / audio, so nothing can run inside the site.
 * Playback starts only when the person presses Play.
 */
export function PaperViewer({ id, name }: { id: string; name: string }) {
  const [src, setSrc] = useState<{ url: string; kind: "image" | "video" | "audio" } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    let live = true;
    void getPaper(id).then((f) => {
      if (!f || !live) return;
      const play = playType(f);
      const open = safeOpenType(f);
      const kind = play ? play.media : open?.startsWith("image/") ? "image" : null;
      if (!kind) { setFailed(true); return; }
      url = URL.createObjectURL(new Blob([f.blob], { type: play ? play.type : open! }));
      setSrc({ url, kind });
    }).catch(() => setFailed(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  if (failed) return null;
  if (!src) return <div className="h-24 animate-pulse rounded-lg bg-secondary" aria-hidden />;
  if (src.kind === "video")
    return <video src={src.url} controls playsInline preload="metadata" aria-label={name} className="max-h-[70vh] w-full rounded-lg bg-black" onError={() => setFailed(true)} />;
  if (src.kind === "audio") return <audio src={src.url} controls preload="metadata" aria-label={name} className="w-full" />;
  return <img src={src.url} alt={name} className="max-h-[70vh] w-full rounded-lg object-contain" />;
}
