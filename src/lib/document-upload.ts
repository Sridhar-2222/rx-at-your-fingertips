/** Document attachments are stored/downloaded; Office files are never treated as OCR images. */
export const OFFICE_TYPES = [
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
];
export const DOCUMENT_TYPES = ["application/pdf", ...OFFICE_TYPES];
export const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.csv," + DOCUMENT_TYPES.join(",");
const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/csv": "csv",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};
const extensionTypes = Object.fromEntries(
  Object.entries(extensions).map(([type, ext]) => [ext, type]),
);
const genericTypes = new Set([
  "",
  "application/octet-stream",
  "binary/octet-stream",
  "application/zip",
  "application/x-zip-compressed",
]);
export function uploadMime(file: { type: string; name?: string }): string {
  const type = file.type.toLowerCase();
  if (type === "image/jpg") return "image/jpeg";
  if (type === "application/x-pdf") return "application/pdf";
  if (!genericTypes.has(type)) return type;
  const ext = file.name?.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return ext ? (extensionTypes[ext] ?? type) : type;
}
export function normalizeUpload(file: File): File {
  const type = uploadMime(file);
  return type === file.type
    ? file
    : new File([file], file.name, { type, lastModified: file.lastModified });
}
export function normalizeUploads(files: ArrayLike<File> | readonly File[] | null): File[] {
  return Array.from(files ?? []).map(normalizeUpload);
}
export function uploadExtension(type: string): string {
  return extensions[type] ?? "bin";
}
export function isOfficeFile(type: string): boolean {
  return OFFICE_TYPES.includes(type);
}

/** File type from the first bytes (JPEG, PNG, WebP, HEIC/HEIF, PDF). null when not recognised. */
export function sniffMime(head: Uint8Array): string | null {
  const at = (i: number) => head[i] ?? 0;
  const ascii = (from: number, to: number) => String.fromCharCode(...Array.from(head.slice(from, to)));
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if (at(0) === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 4) === "%PDF") return "application/pdf";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (["heic", "heix", "hevc", "hevx"].includes(brand)) return "image/heic";
    if (["mif1", "msf1", "heim", "heis"].includes(brand)) return "image/heif";
  }
  return null;
}

/**
 * Android galleries, Drive and WhatsApp often hand over photos with no type or a name without an extension
 * ("image:1000012345"). Those used to be refused. Here the real type is read from the file itself.
 */
export async function normalizeUploadsAsync(files: ArrayLike<File> | readonly File[] | null): Promise<File[]> {
  const out: File[] = [];
  for (const file of normalizeUploads(files)) {
    const known = [...extensionsKnownTypes()].includes(file.type);
    if (known || (file.type && !genericTypes.has(file.type) && !file.type.startsWith("image/"))) {
      out.push(file);
      continue;
    }
    try {
      const sniffed = sniffMime(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
      out.push(sniffed ? new File([file], file.name, { type: sniffed, lastModified: file.lastModified }) : file);
    } catch {
      out.push(file);
    }
  }
  return out;
}
function extensionsKnownTypes() {
  return Object.keys(extensions);
}
