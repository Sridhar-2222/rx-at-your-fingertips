// Reads a hospital's patient page (table hospital_patient_page, edited on /patient-page) and builds the
// WhatsApp texts for HELP, INFO and VIDEOS. Pure functions, not yet wired into handler.ts.
// Rule 00: only phone numbers to call; nothing about medicine lists, orders, bills or payments.
export type Contact = { label: string; phone: string };
export type Video = { title: string; url: string };
export type PageRow = {
  title?: string | null;
  welcome_en?: string | null;
  welcome_te?: string | null;
  emergency_phone?: string | null;
  emergency_info?: string | null;
  departments?: string[] | null;
  specialities?: string[] | null;
  contacts?: Contact[] | null;
  videos?: Video[] | null;
  words?: { key: string; on: boolean; label_en: string; label_te: string }[] | null;
};

const clean = (a: unknown): string[] => (Array.isArray(a) ? a.map((x) => String(x).trim()).filter(Boolean) : []);

/** HELP: 108 first, then the hospital's own emergency number, note and ambulance/emergency contacts. */
export function helpText(p: PageRow | null, te = false): string {
  const lines = [te ? "అత్యవసరమైతే 108 కు కాల్ చేయండి." : "In an emergency call 108."];
  if (p?.emergency_phone) lines.push(`${p.title ?? (te ? "ఆసుపత్రి" : "Hospital")}: ${p.emergency_phone}`);
  for (const c of p?.contacts ?? []) {
    if (/emergency|ambulance/i.test(c.label) && c.phone !== p?.emergency_phone) lines.push(`${c.label}: ${c.phone}`);
  }
  if (p?.emergency_info) lines.push(p.emergency_info);
  return lines.join("\n");
}

/** INFO: departments, specialities and numbers to call. */
export function infoText(p: PageRow | null, te = false): string {
  if (!p) return te ? "వివరాలు ఇంకా జోడించలేదు." : "Details are not added yet.";
  const lines: string[] = [];
  if (p.title) lines.push(p.title);
  const d = clean(p.departments);
  if (d.length) lines.push((te ? "విభాగాలు: " : "Departments: ") + d.join(", "));
  const s = clean(p.specialities);
  if (s.length) lines.push((te ? "స్పెషాలిటీలు: " : "Specialities: ") + s.join(", "));
  for (const c of p.contacts ?? []) lines.push(`${c.label}: ${c.phone}`);
  return lines.join("\n") || (te ? "వివరాలు ఇంకా జోడించలేదు." : "Details are not added yet.");
}

/** VIDEOS: promo video links (https only). */
export function videosText(p: PageRow | null, te = false): string {
  const v = (p?.videos ?? []).filter((x) => /^https:\/\/\S+$/.test(x.url));
  if (!v.length) return te ? "వీడియోలు ఇంకా లేవు." : "No videos yet.";
  return v.map((x, i) => `${i + 1}. ${x.title ? x.title + " " : ""}${x.url}`).join("\n");
}

/** Buttons the patient sees, in the hospital's order, only those switched on. */
export function buttonLines(p: PageRow | null, te = false): string[] {
  return (p?.words ?? []).filter((w) => w.on).map((w) => `${w.key} - ${te ? w.label_te : w.label_en}`);
}
