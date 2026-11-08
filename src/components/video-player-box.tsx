import { LocalVideoPlayer } from "@/components/local-video-player";
import { useLang } from "@/lib/i18n";
import { localVideoUi } from "@/lib/local-video";

/** The phone video player, folded under one tap so home screens stay buttons-first (owner, 8 Nov 2026). */
export function VideoPlayerBox() {
  const { t } = useLang();
  return (
    <details className="rounded-2xl border-2 border-primary/30 bg-card p-3">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-lg font-bold text-primary">
        ▶ {t(localVideoUi.title)}
      </summary>
      <div className="mt-3">
        <LocalVideoPlayer />
      </div>
    </details>
  );
}
