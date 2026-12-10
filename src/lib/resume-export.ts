// HONEST LABEL: this makes HTML (print / Save as PDF in the browser) and an HTML file named .doc that Word can open. It is NOT a real DOCX or PDF generator.
// Resume outbound: one fields object -> printable HTML (browser Print / "Save as PDF"), a Word-compatible .doc, and plain text for sharing.
// Pure and escaped; the page calls window.print(), a download or navigator.share. No upload, no server.
export type ResumeData = { name: string; headline?: string; area?: string; experience?: string; qualification?: string; languages?: string; about?: string; skills?: string[] };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const rows = (r: ResumeData): [string, string][] => ([
  ["Experience", r.experience], ["Qualification", r.qualification], ["Languages", r.languages], ["Area", r.area],
  ["Skills", r.skills?.filter(Boolean).join(", ")], ["About", r.about],
] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]?.trim());

/** Phone numbers are never added here: the person decides what to write in the fields. */
export function resumeHtml(r: ResumeData): string {
  const body = rows(r).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.name)}</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#111}h1{margin:0}p.h{color:#555;margin:4px 0 16px}table{border-collapse:collapse;width:100%}th{text-align:left;width:28%;vertical-align:top;padding:6px 8px;border-bottom:1px solid #ddd}td{padding:6px 8px;border-bottom:1px solid #ddd}@media print{body{margin:12mm}}</style></head><body><h1>${esc(r.name)}</h1>${r.headline ? `<p class="h">${esc(r.headline)}</p>` : ""}<table>${body}</table></body></html>`;
}
export function resumeText(r: ResumeData): string {
  return [r.name, r.headline ?? "", ...rows(r).map(([k, v]) => `${k}: ${v}`)].filter((x) => x.trim()).join("\n");
}
/** Word opens HTML saved as .doc; recruiters' upload forms that want a Word file accept it. A real .docx/PDF generator is not built. */
export function resumeDocBlob(r: ResumeData): Blob { return new Blob(["﻿", resumeHtml(r)], { type: "application/msword" }); }
export function resumeFileName(r: ResumeData, ext: "doc" | "html"): string {
  return (r.name.replace(/[^\p{L}\p{M}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "resume") + "." + ext;
}
