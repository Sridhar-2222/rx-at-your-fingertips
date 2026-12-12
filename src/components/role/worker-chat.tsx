// v117 (owner, 12 Dec 2026): workers use only the simple tap flow inside WhatsApp ("నాకు పని కావాలి").
// The old job-seeker screens (nearby jobs, skills, resume, friends, games, earnings) now show this one button.
import { useEffect } from "react";
import { chatLink } from "@/lib/role-shell";

export const WORKER_CHAT_WORD = "నాకు పని కావాలి";

export function WorkerChat() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-5 bg-[#f6f6f2] p-6 text-center">
      <h1 className="text-3xl font-bold">👷 నాకు పని కావాలి <span className="block text-lg font-semibold opacity-70">I want work</span></h1>
      <p className="text-lg">WhatsApp లో నొక్కితే చాలు: పని, ఊరు, ఎప్పుడు.</p>
      <a href={chatLink(WORKER_CHAT_WORD)} className="flex min-h-16 items-center justify-center rounded-2xl text-xl font-bold text-white" style={{ background: "#25a35a" }}>
        WhatsApp లో తెరవండి · Open in WhatsApp
      </a>
      <a href="/jobzone" className="text-base font-semibold underline">పనివారు కావాలా? · Need workers?</a>
    </main>
  );
}
