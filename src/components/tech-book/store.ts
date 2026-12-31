// Tech Book records live on this phone only (see lib/tech-book.ts). Nothing here calls a server.
import { useCallback, useEffect, useRef, useState } from "react";
import { BOOK_KEY, emptyBook, parseBook, withDemo, type Book } from "@/lib/tech-book";
import { PACK_COLOURS } from "@/lib/pharmacy-pack";

export const C = PACK_COLOURS;
export const soft = "rgba(244,250,255,.72)";
export const line = "rgba(244,250,255,.22)";
export const card = "rounded-2xl border p-3";
export const cardStyle = { background: C.glass, borderColor: line } as const;
export const field = "min-h-12 w-full min-w-0 rounded-xl border bg-transparent px-3 text-base outline-hidden focus:border-[#72f0ac]";
export const fieldStyle = { borderColor: line, color: C.ink, colorScheme: "dark" } as const;
export const mainBtn = "min-h-12 rounded-xl px-4 text-base font-bold disabled:opacity-50";
export const mainBtnStyle = { background: C.acc, color: "#062017" } as const;
export const chip = "min-h-11 rounded-full border px-3 text-sm font-semibold";
export const chipStyle = (on: boolean, tone: string = C.acc) => ({ borderColor: on ? tone : line, color: on ? tone : C.ink, background: on ? "rgba(114,240,172,.10)" : "transparent" });

const write = (b: Book) => { try { window.localStorage.setItem(BOOK_KEY, JSON.stringify(b)); return true; } catch { return false; } };

export type Update = (fn: (b: Book) => Book) => boolean;

export function useBook() {
  const ref = useRef<Book>(emptyBook());
  const [book, setBook] = useState<Book>(ref.current);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let text: string | null = null;
    try { text = window.localStorage.getItem(BOOK_KEY); } catch { /* private mode: records last for this visit */ }
    const saved = parseBook(text);
    const b = withDemo(saved, new Date());
    if (b !== saved) write(b);
    ref.current = b;
    setBook(b);
    setReady(true);
  }, []);
  const update = useCallback<Update>((fn) => {
    const next = fn(ref.current);
    if (!write(next)) { setFailed(true); return false; }
    ref.current = next;
    setBook(next);
    setFailed(false);
    return true;
  }, []);
  return { book, ready, failed, update };
}

/** A small copy of a photo for the queue (the full file is not kept). undefined when the phone cannot decode it. */
export async function makeThumb(file: File): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(bmp.width * k));
    cv.height = Math.max(1, Math.round(bmp.height * k));
    cv.getContext("2d")?.drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close();
    const url = cv.toDataURL("image/jpeg", 0.6);
    return url.startsWith("data:image/jpeg") ? url : undefined;
  } catch { return undefined; }
}
