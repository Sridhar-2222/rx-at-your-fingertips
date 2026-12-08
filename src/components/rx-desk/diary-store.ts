// The business diary on this phone, per account and shop (see lib/business-diary.ts).
import { useEffect, useState } from "react";
import { diaryKey, readDiary, upsert, type DiaryEntry } from "@/lib/business-diary";
import { ics } from "@/lib/appointments";
import { useSession } from "@/hooks/use-session";

export function useDiary(shop: string | undefined) {
  const { session } = useSession();
  const user = session?.user.id;
  const key = user && shop ? diaryKey(user, shop) : null;
  const [list, setList] = useState<DiaryEntry[]>([]);
  useEffect(() => {
    if (!key) { setList([]); return; }
    try { setList(readDiary(localStorage.getItem(key))); } catch { setList([]); }
  }, [key]);
  const write = (next: DiaryEntry[]) => { setList(next); if (key) try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode */ } };
  return {
    ready: !!key,
    list,
    save: (e: DiaryEntry) => write(upsert(list, e)),
    remove: (id: string) => write(list.filter((x) => x.id !== id)),
  };
}

/** Downloads a calendar file so the phone's own calendar reminds on the review day (works with the page closed). */
export function reviewToCalendar(e: DiaryEntry, title: string) {
  const file = new File([ics({ id: e.id, title, place: null, starts_at: `${e.reviewOn}T04:30:00.000Z`, purpose: "Rx Desk — business diary review", prepare: null } as never)], "review.ics", { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a"); link.href = url; link.download = "review.ics"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
