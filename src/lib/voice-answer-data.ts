// Voice answers: database reads (RLS as the signed-in person). Numbers come only from SQL.
import { supabase } from "@/integrations/supabase/client";
import {
  balanceAnswer, expiryAnswer, matchParties, rupees, stockAnswer, totalsAnswer,
  type ExpiryRow, type StockRow, type TotalRow, type VoiceQuestion,
} from "./voice-answers";

export type VoiceReply = { text: string; choices?: { id: string; name: string }[] };
// voice_* RPCs (migration 20261114043805) are not in the generated types yet.
const rpc = (fn: string, args: Record<string, unknown>) =>
  (supabase.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>)(fn, args);

async function partner(shop: string, spoken: string, te: boolean, pickedId?: string) {
  const { data, error } = await supabase.rpc("list_trade_links", { p_business: shop });
  if (error) throw error;
  const links = (data ?? []).filter((l) => l.status === "active").map((l) => ({ ...l, name: l.partner_name }));
  const found = pickedId ? links.filter((l) => l.partner_id === pickedId) : matchParties(spoken, links);
  if (found.length === 1) return { link: found[0] };
  if (!found.length) return { reply: { text: te ? `"${spoken}" పేరుతో లింక్ అయిన పార్టీ లేదు.` : `No linked party named "${spoken}".` } };
  return { reply: { text: te ? "ఏది?" : "Which one?", choices: found.slice(0, 6).map((l) => ({ id: l.partner_id, name: l.partner_name })) } };
}

export async function answerQuestion(q: VoiceQuestion, shop: string, te: boolean, pickedId?: string): Promise<VoiceReply> {
  if (q.kind === "expiry") {
    const { data, error } = await rpc("voice_expiry_summary", { p_business: shop });
    if (error) throw error;
    return { text: expiryAnswer((data ?? []) as ExpiryRow[], te) };
  }
  if (q.kind === "stock") {
    const { data, error } = await rpc("voice_product_stock", { p_business: shop, p_name: q.product });
    if (error) throw error;
    return { text: stockAnswer(q.product, (data ?? []) as StockRow[], te) };
  }
  if (q.kind === "totals") {
    const { data, error } = await rpc("voice_movement_totals", { p_business: shop, p_from: q.period.from, p_to: q.period.to });
    if (error) throw error;
    return { text: totalsAnswer(q.period, (data ?? []) as TotalRow[], te) };
  }
  const found = await partner(shop, q.party, te, pickedId);
  if (!("link" in found) || !found.link) return found.reply!;
  const l = found.link;
  const dist = l.i_am === "distributor" ? shop : l.partner_id;
  const chem = l.i_am === "distributor" ? l.partner_id : shop;
  if (q.kind === "balance") {
    const { data, error } = await supabase.rpc("party_ledger_summary", { p_distributor: dist, p_chemist: chem });
    if (error) throw error;
    return { text: balanceAnswer(l.partner_name, Number(data?.[0]?.outstanding ?? 0), te) };
  }
  if (q.kind === "last_payment") {
    const { data, error } = await supabase.from("party_payments").select("amount, paid_on")
      .eq("distributor_id", dist).eq("chemist_id", chem).order("paid_on", { ascending: false }).limit(1);
    if (error) throw error;
    const p = data?.[0];
    if (!p) return { text: te ? `${l.partner_name}: చెల్లింపులు లేవు.` : `${l.partner_name}: no payments recorded.` };
    return { text: te ? `${l.partner_name}: చివరి చెల్లింపు ${rupees(Number(p.amount))}, ${p.paid_on}.` : `${l.partner_name}: last payment ${rupees(Number(p.amount))} on ${p.paid_on}.` };
  }
  const { data, error } = await supabase.from("orders").select("status, created_at")
    .eq("distributor_id", dist).eq("chemist_id", chem).order("created_at", { ascending: false }).limit(1);
  if (error) throw error;
  const o = data?.[0];
  if (!o) return { text: te ? `${l.partner_name}: ఆర్డర్లు లేవు.` : `${l.partner_name}: no orders yet.` };
  return { text: te ? `${l.partner_name}: చివరి ఆర్డర్ ${o.created_at.slice(0, 10)}, స్థితి ${o.status}.` : `${l.partner_name}: last order on ${o.created_at.slice(0, 10)}, status ${o.status}.` };
}
