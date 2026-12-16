import { createFileRoute } from "@tanstack/react-router";
import { GemmaError } from "@/lib/gemma-core";
import { gemmaFail } from "@/lib/gemma.server";
import { makeDailyLimit } from "@/lib/temple-ask";
import { findPrompt, findQueryOk, parseFind, type FindAnswer } from "@/lib/temple-find";
import { callGrounded } from "@/lib/temple-find.server";

// AI temple search (owner, 16 Dec 2026): any temple in India -> address, details, history, stay, local travel,
// from Google's free AI with Google Search, with the web sources. Open to everyone (no sign-in), so it is limited:
// 10 searches a day per phone network address and 300 a day in all; the same name asked again the same day is
// answered from memory. Nothing about the person is stored; only the temple name is sent to Google.
const perPerson = makeDailyLimit(10);
const overall = makeDailyLimit(300);
const cache = new Map<string, { day: string; answer: FindAnswer }>();
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const json = (body: unknown) => Response.json(body, { headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/temple-find")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await request.text();
          if (raw.length > 500) throw new GemmaError("bad_input");
          let body: { q?: unknown; alt?: unknown };
          try {
            body = JSON.parse(raw);
          } catch {
            throw new GemmaError("bad_input");
          }
          const q = typeof body.q === "string" ? body.q.trim().replace(/\s+/g, " ") : "";
          const alt = body.alt === true;
          if (!findQueryOk(q)) throw new GemmaError("bad_input");
          const ck = `${alt ? "2" : "1"}:${q.toLowerCase()}`;
          const hit = cache.get(ck);
          if (hit && hit.day === today()) return json({ ok: true, answer: hit.answer });

          const fwd =
            request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "";
          const who = fwd.split(",")[0]?.trim() || "anon";
          if (!perPerson(who) || !overall("all")) throw new GemmaError("quota");

          const out = await callGrounded(findPrompt(q), alt);
          const parsed = parseFind(out.text, q);
          if (!parsed) return json({ ok: false, error: "not_found" });
          const answer: FindAnswer = {
            ...parsed,
            sources: out.sources,
            model: alt ? "second" : "first",
          };
          if (cache.size > 2000) cache.clear();
          cache.set(ck, { day: today(), answer });
          return json({ ok: true, answer });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
