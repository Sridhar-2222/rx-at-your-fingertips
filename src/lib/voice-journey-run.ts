// The work at the end of a Talk to Fingertip journey. Only paths the app already uses and checks:
// submit_preorder (patient order, RLS + joined shop), patient_register insert (staff RLS, consent ticked),
// voice answers (read-only voice_* RPCs), and the person's own WhatsApp / map links. No AI decides anything here.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { parseQuestion } from "./voice-answers";
import { answerQuestion } from "./voice-answer-data";
import { toRow, formProblem, blankPatient, type PatientForm } from "./patient-register";
import { reminderUrl } from "./vault/khata";
import { appPointerText } from "./app-pointer";
import { PLACES, reminderMessage, type Choice, type Draft, type JourneyId, type Role } from "./voice-journeys";

export type Outcome = { say: string; open?: string; share?: string };

/** Choices for a "shops" step: the patient's joined shops, or the person's own businesses of the journey's roles. */
export async function shopChoices(journey: JourneyId, mine: { business_id: string; businesses: { legal_name: string; kind: string } | null }[]): Promise<Choice[]> {
  if (journey === "order") {
    const { data, error } = await supabase.rpc("list_my_shops");
    if (error) throw error;
    return (data ?? []).filter((s) => s.status === "active").map((s) => ({ id: s.business_id, label: s.shop_name }));
  }
  const kinds: Record<string, Role[]> = {
    ask_shop: ["chemist", "distributor"], remind: ["chemist", "distributor"],
    register: ["hospital", "clinic", "chemist"], prescription: ["hospital", "clinic"],
  };
  const want = kinds[journey] ?? [];
  return mine.filter((m) => want.includes((m.businesses?.kind ?? "") as Role)).map((m) => ({ id: m.business_id, label: m.businesses?.legal_name ?? "" }));
}

export async function runJourney(id: JourneyId, d: Draft, lang: "en" | "te"): Promise<Outcome> {
  const te = lang === "te";
  const shop = d.shop as Choice | undefined;
  switch (id) {
    case "order": {
      if (!shop) throw new Error("no_shop");
      const items = (d.items as { name: string; qty: number }[]) ?? [];
      const { error } = await supabase.rpc("submit_preorder", {
        p_business: shop.id, p_request: crypto.randomUUID(), p_note: typeof d.note === "string" ? d.note : "", p_items: items,
      });
      if (error) throw error;
      return { say: te ? `ఆర్డర్ ${shop.label}కు పంపాను. షాపు సిద్ధం చేసినప్పుడు మీకు తెలుస్తుంది.` : `Order sent to ${shop.label}. You'll see when the shop has it ready.` };
    }
    case "nearby": {
      const place = PLACES.find((x) => x.id === (d.place as Choice | undefined)?.id);
      return { say: te ? "మ్యాప్ తెరుస్తున్నాను." : "Opening the map.", open: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place?.q ?? "hospital"} near me`)}` };
    }
    case "ask_shop": {
      if (!shop) throw new Error("no_shop");
      let q = parseQuestion(String(d.question ?? ""));
      if (!q) {
        // AI fallback: try to understand the question (owner, 20 Nov 2026).
        try {
          const res = await fetch("/api/voice-understand", { method: "POST", body: JSON.stringify({ text: String(d.question ?? "") }) });
          const data = (await res.json()) as { ok?: boolean; intent?: unknown };
          if (data.ok && data.intent && typeof data.intent === "object") {
            const intent = data.intent as Record<string, unknown>;
            if (intent["type"] === "question" && intent["question"]) q = intent["question"] as unknown as typeof q;
          }
        } catch {}
      }
      if (!q) return { say: te ? "దీనికి ఇంకా జవాబు చెప్పలేను. స్టాక్, గడువు, బాకీ లేదా అమ్మకాల గురించి అడగండి." : "I can't answer that yet. Ask about stock, expiry, dues or sales." };
      const r = await answerQuestion(q, shop.id, te);
      return { say: r.text };
    }
    case "remind": {
      const name = String(d.name ?? "");
      const amount = Number(d.amount ?? 0);
      const from = shop?.label ? (te ? ` — ${shop.label}` : ` — ${shop.label}`) : "";
      const msg = reminderMessage(name, amount, lang) + from;
      const phone = typeof d.phone === "string" ? d.phone : "";
      return { say: te ? "SMS తెరుస్తున్నాను. అక్కడ పంపండి నొక్కండి." : "Opening SMS. Tap send there.", open: reminderUrl(phone ? "91" + phone : "", msg) };
    }
    case "register": {
      if (!shop) throw new Error("no_shop");
      const f = (d.form as PatientForm | undefined) ?? blankPatient();
      const problem = formProblem(f, true);
      if (problem) throw new Error(problem);
      const db = supabase as unknown as SupabaseClient;
      const { error } = await db.from("patient_register").insert({ ...toRow(f), business_id: shop.id });
      if (error) throw error;
      return { say: te ? `${f.name} నమోదు అయ్యారు.` : `${f.name} is registered.` };
    }
    case "prescription": {
      // Medicines stay in the app; the message only points to it (owner rule, 26 Nov 2026).
      const base = typeof window !== "undefined" ? window.location.origin : "";
      return { say: te ? "ప్రిస్క్రిప్షన్ సిద్ధం. పేషెంట్‌కు పంపండి." : "Prescription ready. Send it to the patient.", share: appPointerText(te ? "te" : "en", te ? "ప్రిస్క్రిప్షన్ సిద్ధం" : "Prescription ready", null, base, "/my-records") };
    }
  }
}
