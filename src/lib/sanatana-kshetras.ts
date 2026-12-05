// Sanatana AI: nationwide centres of pilgrimage, kept by the central team (not by any one temple's Pujari).
// Local temples furnish their own details through Pujari Control; this list is the second space the owner asked for
// (3 Dec 2026). Only widely known basics are listed here (place, state, main deity, what the place is known for);
// timings, rates and booking details belong to each temple's own office, so none are shown.
export type Kshetra = {
  id: string;
  name: string;
  place: string;
  state: string;
  deity: string;
  known: string;
};

// Emptied on 5 Dec 2026 at the owner's request: the temple list will come later through uploads (future feature).
export const KSHETRAS: Kshetra[] = [];

/** Search the pilgrimage-centre list by name, place, state, deity or what it is known for (Telugu or Latin letters, any case). Empty search = everything. */
export function filterKshetras<
  T extends Pick<Kshetra, "name" | "place" | "state" | "deity" | "known">,
>(rows: T[], q: string): T[] {
  const words = q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((r) => {
    const hay = `${r.name} ${r.place} ${r.state} ${r.deity} ${r.known}`.toLocaleLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
