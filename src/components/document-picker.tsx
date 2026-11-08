import { FileUp, ImagePlus } from "lucide-react";
import { uploadChoicesUi } from "@/components/upload-choices";
import { useLang } from "@/lib/i18n";
import { normalizeUploadsAsync } from "@/lib/document-upload";
import { documentUploadUi as ui } from "@/lib/document-upload-content";
export function DocumentPicker({
  onFiles,
  multiple = false,
  disabled = false,
  gallery = true,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  /** Also show a Gallery button (accept image/*), which opens the phone's photo gallery where WhatsApp photos are.
   * Without a type filter some phones offer only Camera / Video / Files (owner screenshot, 8 Nov 2026). */
  gallery?: boolean;
}) {
  const { t } = useLang();
  const take = (input: HTMLInputElement) => {
    // Copy first: clearing the input empties its live file list.
    const picked = Array.from(input.files ?? []);
    input.value = "";
    void normalizeUploadsAsync(picked).then((files) => {
      if (files.length) onFiles(files);
    });
  };
  return (
    <div className="space-y-1">
      <div className={gallery ? "grid grid-cols-2 gap-2" : ""}>
        {gallery && (
          <label
            className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-3 py-2 font-semibold text-primary ${disabled ? "opacity-50" : ""}`}
          >
            <ImagePlus aria-hidden size={20} />
            {t(uploadChoicesUi.gallery)}
            <input
              type="file"
              accept="image/*"
              multiple={multiple}
              disabled={disabled}
              className="sr-only"
              aria-label={t(uploadChoicesUi.gallery)}
              onChange={(e) => take(e.target)}
            />
          </label>
        )}
        <label
          className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-primary px-3 py-2 font-semibold text-primary ${disabled ? "opacity-50" : ""}`}
        >
          <FileUp aria-hidden size={20} />
          {t(ui.button)}
          <input
            type="file"
            // No type filter (owner, 8 Nov 2026): WhatsApp and Downloads files often carry no type or a wrong one,
            // and a filter greys them out. Every file can be chosen; the real type is read from the file itself
            // and each page still refuses what it cannot use, with a clear message.
            multiple={multiple}
            disabled={disabled}
            className="sr-only"
            aria-label={t(ui.button)}
            onChange={(e) => take(e.target)}
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t(ui.hint)}</p>
    </div>
  );
}
