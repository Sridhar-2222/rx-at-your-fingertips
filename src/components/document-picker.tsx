import { FileUp } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { DOCUMENT_ACCEPT, normalizeUploads } from "@/lib/document-upload";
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
          accept={DOCUMENT_ACCEPT}
          multiple={multiple}
          disabled={disabled}
          className="sr-only"
          aria-label={t(ui.button)}
          onChange={(e) => {
            const files = normalizeUploads(e.target.files);
            if (files.length) onFiles(files);
            e.target.value = "";
          }}
        />
      </label>
      <p className="text-xs text-muted-foreground">{t(ui.hint)}</p>
    </div>
  );
}
