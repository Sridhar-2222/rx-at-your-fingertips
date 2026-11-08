import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Mic } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import {
  ui as u,
  type DeptKind,
  type IpNote,
  type Medicine,
  type OrderKind,
  type VisitStatus,
} from "@/lib/hospital-desk";

// The hospital tables are new (20261108133639) and not in the generated types yet.
export const hdb = () => supabase as unknown as SupabaseClient;

export type Hospital = { id: string; name: string; kind: string; manager: boolean };
export type Dept = {
  id: string;
  business_id: string;
  kind: DeptKind;
  name: string;
  phone: string | null;
  active: boolean;
};
export type Visit = {
  id: string;
  business_id: string;
  department_id: string;
  patient_id: string;
  visit_date: string;
  token: number;
  status: VisitStatus;
  doctor_id: string | null;
  complaints: string | null;
  diagnosis: string | null;
  advice: string | null;
  medicines: Medicine[];
  follow_up: string | null;
  bed: string | null;
  admitted_at: string | null;
  discharged_at: string | null;
  ip_notes: IpNote[];
  discharge_summary: string | null;
};
export type Order = {
  id: string;
  visit_id: string;
  kind: OrderKind;
  item: string;
  qty: number | null;
  status: "ordered" | "done" | "cancelled";
  result_note: string | null;
  result_path: string | null;
  done_at: string | null;
  created_at: string;
};
export type PatientRow = {
  id: string;
  name: string | null;
  age: number | null;
  sex: string | null;
  phone: string | null;
};

export const VISIT_COLS =
  "id, business_id, department_id, patient_id, visit_date, token, status, doctor_id, complaints, diagnosis, advice, medicines, follow_up, bed, admitted_at, discharged_at, ip_notes, discharge_summary";

export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 font-semibold";
export const primary = `${btn} bg-primary text-primary-foreground disabled:opacity-50`;
export const outline = `${btn} border-2 border-primary text-primary disabled:opacity-50`;
export const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";

/** Today's date in India (yyyy-mm-dd), the same day the database uses for tokens. */
export const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/** A small mic button: what is said is added to the field (browser speech; nothing is sent to AI). */
export function MicButton({ onText, label }: { onText: (text: string) => void; label?: string }) {
  const { t, lang } = useLang();
  const [on, setOn] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  const w =
    typeof window !== "undefined"
      ? (window as unknown as {
          SpeechRecognition?: new () => Recognition;
          webkitSpeechRecognition?: new () => Recognition;
        })
      : {};
  const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!R) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label ?? t(u.speak)}
      onClick={() => {
        if (on) return rec.current?.stop();
        const r = new R();
        r.lang = lang === "te" ? "te-IN" : "en-IN";
        r.interimResults = false;
        r.onresult = (e) => onText(e.results[0]?.[0]?.transcript ?? "");
        r.onerror = () => setOn(false);
        r.onend = () => setOn(false);
        rec.current = r;
        setOn(true);
        try {
          r.start();
        } catch {
          setOn(false);
        }
      }}
      className={`${btn} ${on ? "animate-pulse bg-destructive text-destructive-foreground" : "border-2 border-primary text-primary"}`}
    >
      <Mic aria-hidden className="h-5 w-5" /> {t(u.speak)}
    </button>
  );
}

/** Adds spoken words to existing text. */
export const addSaid = (cur: string, said: string) =>
  cur.trim() ? `${cur.trim()} ${said.trim()}` : said.trim();

export const patientLabel = (p: PatientRow | undefined) =>
  p
    ? [p.name ?? "—", p.age != null ? `${p.age}y` : "", p.sex ? p.sex[0]!.toUpperCase() : ""]
        .filter(Boolean)
        .join(" · ")
    : "—";
