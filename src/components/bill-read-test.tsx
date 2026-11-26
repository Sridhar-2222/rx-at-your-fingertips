// Test panel for the bill reader (read-bill edge function, owner decision 26 Nov 2026).
// Shown ONLY on bill pages (/sales-bill), never on product-photo pages. Nothing is saved: the photo goes to
// the reader once, the answer is shown, and the page forgets it. Totals and checks are done in code (bill-totals.ts).
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { totalBills, spokenSummary, type Bill, type DayTotals } from "@/lib/bill-totals";

type Read = { file: string; bill?: Record<string, unknown>; reason?: string };

const FN_URL = `${import.meta.env["VITE_SUPABASE_URL"] ?? ""}/functions/v1/read-bill`;

function toBase64(buf: ArrayBuffer): string {
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function readOne(file: File, token: string): Promise<Read> {
  const mime = file.type || "image/jpeg";
  const res = await fetch(FN_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ image_base64: toBase64(await file.arrayBuffer()), mime }),
  });
  const j = (await res.json().catch(() => ({}))) as { ok?: boolean; bill?: Record<string, unknown>; reason?: string };
  return j.ok && j.bill ? { file: file.name, bill: j.bill } : { file: file.name, reason: j.reason ?? `http_${res.status}` };
}

export function BillReadTest() {
  const [busy, setBusy] = useState(false);
  const [reads, setReads] = useState<Read[]>([]);
  const [totals, setTotals] = useState<DayTotals | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [msg, setMsg] = useState("");

  async function run(files: FileList | null) {
    if (!files || !files.length) return;
    setBusy(true); setMsg(""); setTotals(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) { setMsg("Sign in first."); return; }
      const out: Read[] = [];
      for (const f of Array.from(files)) out.push(await readOne(f, token));
      setReads(out);
      const bills: Bill[] = out.filter((r) => r.bill).map((r) => {
        const b = r.bill!;
        return {
          bill_no: (b["bill_no"] as string) ?? null,
          bill_date: (b["bill_date"] as string) ?? null,
          items: (b["items"] as Bill["items"]) ?? [],
          total: (b["total"] as number) ?? null,
          unsure: !!b["unsure"],
        };
      });
      if (from && to && bills.length) setTotals(totalBills(bills, from, to));
    } catch {
      setMsg("Could not reach the reader. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border-2 border-dashed p-4">
      <h2 className="font-bold">Bill reader test</h2>
      <p className="text-sm text-muted-foreground">
        Test only. Photos are sent to the reader once and not saved. Use dummy or test bills.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">From (YYYY-MM-DD)
          <input className="rounded border px-2 py-2" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="2026-11-01" />
        </label>
        <label className="grid gap-1 text-sm">To (YYYY-MM-DD)
          <input className="rounded border px-2 py-2" value={to} onChange={(e) => setTo(e.target.value)} placeholder="2026-11-30" />
        </label>
      </div>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy}
        onChange={(e) => void run(e.target.files)} className="block min-h-12 w-full text-sm" />
      {busy && <p className="text-sm">Reading…</p>}
      {msg && <p className="text-sm text-destructive">{msg}</p>}
      {reads.length > 0 && (
        <ul className="space-y-2 text-sm">
          {reads.map((r, i) => (
            <li key={i} className="rounded bg-secondary p-2">
              <div className="font-semibold">{r.file}</div>
              {r.bill ? (
                <div>
                  Bill {String(r.bill["bill_no"] ?? "—")} · {String(r.bill["bill_date"] ?? "no date")} · total {String(r.bill["total"] ?? "—")}
                  {r.bill["unsure"] ? " · unsure, check" : ""}
                  <div className="text-muted-foreground">Unclear: {(r.bill["unclear"] as string[] | undefined)?.join(", ") || "none"}</div>
                </div>
              ) : (
                <div className="text-destructive">Not read: {r.reason}</div>
              )}
            </li>
          ))}
        </ul>
      )}
      {totals && <p className="rounded bg-accent p-3 text-sm font-semibold">{spokenSummary(totals, "en")}</p>}
    </section>
  );
}
