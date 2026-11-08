import { FileUp } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { normalizeUploadsAsync } from "@/lib/document-upload";
import { documentUploadUi as ui } from "@/lib/document-upload-content";
export function DocumentPicker({
  onFiles,
  multiple = false,
  disabled = false,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const { t } = useLang();
  return (
    <div className="space-y-1">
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
          onChange={(e) => {
            // Copy first: clearing the input empties its live file list.
            const picked = Array.from(e.target.files ?? []);
            e.target.value = "";
            void normalizeUploadsAsync(picked).then((files) => {
              if (files.length) onFiles(files);
            });
          }}
        />
      </label>
      <p className="text-xs text-muted-foreground">{t(ui.hint)}</p>
    </div>
  );
}
