// Change notes (owner request, 21 Dec 2026: "Add an edit widget button on each page for me to add changes required").
// A reviewer turns the Edit button on once with ?edit=on (off with ?edit=off). Notes stay on this phone only
// (localStorage) and are sent by the person through the phone's Share list. No database, no network call.

export const EDIT_FLAG_KEY = "rxf-edit-mode";
export const NOTES_KEY = "rxf-change-notes";
export const MAX_NOTES = 200;
export const MAX_NOTE_LENGTH = 2000;

export type ChangeNote = { page: string; text: string; at: string };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Reads ?edit=on / ?edit=off. Returns the new state, or null when the address says nothing. */
export function editFlagFromSearch(search: string): boolean | null {
  const v = new URLSearchParams(search).get("edit");
  if (v === null) return null;
  const s = v.trim().toLowerCase();
  if (s === "on" || s === "1" || s === "yes") return true;
  if (s === "off" || s === "0" || s === "no") return false;
  return null;
}

export function readNotes(store: Store): ChangeNote[] {
  try {
    const raw = JSON.parse(store.getItem(NOTES_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (n): n is ChangeNote =>
        n && typeof n.page === "string" && typeof n.text === "string" && typeof n.at === "string",
    );
  } catch {
    return [];
  }
}

/** Adds one note. Empty text is refused; text is trimmed and cut to MAX_NOTE_LENGTH; the oldest drop past MAX_NOTES. */
export function addNote(store: Store, page: string, text: string, now: Date = new Date()): ChangeNote[] {
  const t = text.trim().slice(0, MAX_NOTE_LENGTH);
  const notes = readNotes(store);
  if (!t) return notes;
  const next = [...notes, { page: page || "/", text: t, at: now.toISOString() }].slice(-MAX_NOTES);
  store.setItem(NOTES_KEY, JSON.stringify(next));
  return next;
}

export function removeNote(store: Store, index: number): ChangeNote[] {
  const next = readNotes(store).filter((_, i) => i !== index);
  store.setItem(NOTES_KEY, JSON.stringify(next));
  return next;
}

export function clearNotes(store: Store): void {
  store.removeItem(NOTES_KEY);
}

/** India time, e.g. "21 Dec, 1:45 PM". */
export function noteTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Plain text to share: one numbered line per note, grouped by page in the order first noted. */
export function notesText(notes: ChangeNote[], app = "Rx Fingertip"): string {
  if (notes.length === 0) return "";
  const pages: string[] = [];
  for (const n of notes) if (!pages.includes(n.page)) pages.push(n.page);
  const lines = [`Changes needed in ${app} (${notes.length})`];
  let i = 1;
  for (const p of pages) {
    lines.push("", `Page ${p}`);
    for (const n of notes.filter((x) => x.page === p)) lines.push(`${i++}. ${n.text} (${noteTime(n.at)})`);
  }
  return lines.join("\n");
}
