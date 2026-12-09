// Remembers which temple a person picked on this phone (reviewer point, 9 Dec 2026): without it "మీ ఆలయం" fell back to
// the first temple in the list after every reload. Stored value is only a temple id, on this phone only.
const KEY = "rxf-temple-pick";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readTemplePick(storage: Pick<Storage, "getItem"> | null = safe()): string | null {
  try {
    const v = storage?.getItem(KEY) ?? null;
    return v && UUID.test(v) ? v : null;
  } catch {
    return null;
  }
}
export function keepTemplePick(id: string, storage: Pick<Storage, "setItem"> | null = safe()) {
  try {
    if (UUID.test(id)) storage?.setItem(KEY, id);
  } catch {
    /* private mode */
  }
}
function safe(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Remembered temple (if it is still in the list), else the first temple the person administers, else the first listed. */
export function defaultTemple(adminIds: string[], listedIds: string[], remembered: string | null): string | null {
  if (remembered && (listedIds.includes(remembered) || adminIds.includes(remembered))) return remembered;
  return adminIds[0] ?? listedIds[0] ?? null;
}

/** D2 (owner, 9 Dec 2026): what the Home "special events" box shows. With no temple chosen it must ask to choose one
 *  (never "no events announced", which says nothing about the missing choice); with a temple it lists or says none. */
export function eventsBox(templeId: string | null, eventCount: number): "choose" | "none" | "list" {
  if (!templeId) return "choose";
  return eventCount > 0 ? "list" : "none";
}
