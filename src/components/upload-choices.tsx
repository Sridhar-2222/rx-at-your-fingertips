import { Camera, FolderOpen, ImagePlus, Video } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { normalizeUploadsAsync } from "@/lib/document-upload";

const p = (en: string, te: string) => ({ en, te });
export const uploadChoicesUi = {
  camera: p("Camera", "కెమెరా"),
  gallery: p("Gallery", "గ్యాలరీ"),
  anyFile: p("Any file / WhatsApp", "ఏ ఫైల్ / WhatsApp"),
  video: p("Video", "వీడియో"),
  hintVideo: p(
    "Take a photo or a video, pick photos and videos from the gallery, or choose any file on the phone (WhatsApp, Downloads, PDF).",
    "ఫోటో లేదా వీడియో తీయండి, గ్యాలరీ నుండి ఫోటోలు, వీడియోలు ఎంచుకోండి, లేదా ఫోన్‌లోని ఏ ఫైల్ అయినా (WhatsApp, డౌన్‌లోడ్స్, PDF) ఎంచుకోండి.",
  ),
  hint: p(
    "Take a photo, pick one from the gallery, or choose any file on the phone (WhatsApp, Downloads, PDF).",
    "ఫోటో తీయండి, గ్యాలరీ నుండి ఎంచుకోండి, లేదా ఫోన్‌లోని ఏ ఫైల్ అయినా (WhatsApp, డౌన్‌లోడ్స్, PDF) ఎంచుకోండి.",
  ),
};

const btn =
  "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-2 text-sm font-semibold text-primary";

/**
 * The three ways to add a file, the same everywhere (owner, 8 Nov 2026): Camera, Gallery, Any file / WhatsApp.
 * "Any file" has no type filter (filters grey out WhatsApp files); the real type is read from the file and the
 * page still refuses what it cannot use. Files are copied before the input is cleared (the FileList is live).
 */
export function UploadChoices({
  onFiles,
  multiple = false,
  disabled = false,
  video = false,
  showHint = true,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  /** Adds a "Video" camera button and lets the gallery pick videos too. */
  video?: boolean;
  showHint?: boolean;
}) {
  const { t } = useLang();
  const take = (list: FileList | null, input: HTMLInputElement) => {
    const files = Array.from(list ?? []);
    input.value = "";
    void normalizeUploadsAsync(files).then((ready) => {
      if (ready.length) onFiles(multiple ? ready : ready.slice(0, 1));
    });
  };
  return (
    <div className="space-y-1">
      <div className={`grid ${video ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"} gap-2 ${disabled ? "pointer-events-none opacity-50" : ""}`}>
        <label className={btn}>
          <Camera aria-hidden size={18} /> {t(uploadChoicesUi.camera)}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={disabled}
            aria-label={t(uploadChoicesUi.camera)}
            onChange={(e) => take(e.target.files, e.target)}
          />
        </label>
        {video && (
          <label className={btn}>
            <Video aria-hidden size={18} /> {t(uploadChoicesUi.video)}
            <input
              type="file"
              accept="video/*"
              capture="environment"
              className="sr-only"
              disabled={disabled}
              aria-label={t(uploadChoicesUi.video)}
              onChange={(e) => take(e.target.files, e.target)}
            />
          </label>
        )}
        <label className={btn}>
          <ImagePlus aria-hidden size={18} /> {t(uploadChoicesUi.gallery)}
          <input
            type="file"
            accept={video ? "image/*,video/*" : "image/*"}
            multiple={multiple}
            className="sr-only"
            disabled={disabled}
            aria-label={t(uploadChoicesUi.gallery)}
            onChange={(e) => take(e.target.files, e.target)}
          />
        </label>
        <label className={btn}>
          <FolderOpen aria-hidden size={18} /> {t(uploadChoicesUi.anyFile)}
          <input
            type="file"
            multiple={multiple}
            className="sr-only"
            disabled={disabled}
            aria-label={t(uploadChoicesUi.anyFile)}
            onChange={(e) => take(e.target.files, e.target)}
          />
        </label>
      </div>
      {showHint && <p className="text-xs text-muted-foreground">{t(video ? uploadChoicesUi.hintVideo : uploadChoicesUi.hint)}</p>}
    </div>
  );
}
