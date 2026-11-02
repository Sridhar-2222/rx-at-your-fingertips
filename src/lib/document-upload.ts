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
