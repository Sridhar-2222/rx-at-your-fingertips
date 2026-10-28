// Chemist → linked distributor orders: bilingual text + validation. Saved via submit_order / respond_order RPCs.
type T = { en: string; te: string };

export type Line = { product_name: string; qty: string };
export type LineErr = "required" | "qty" | "too_long";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isShopCode(s: string): boolean { return UUID.test(s.trim()); }

export function validateLines(lines: Line[]):
  | { ok: true; items: { product_name: string; qty: number }[] }
  | { ok: false; errors: Record<number, LineErr>; empty: boolean } {
  const errors: Record<number, LineErr> = {};
  const items: { product_name: string; qty: number }[] = [];
  lines.forEach((l, i) => {
    const n = l.product_name.trim(), q = l.qty.trim();
    if (!n && !q) return;
    if (!n) { errors[i] = "required"; return; }
    if (n.length > 200) { errors[i] = "too_long"; return; }
    const v = Number(q);
    if (!q || !Number.isFinite(v) || v <= 0 || v > 100_000) { errors[i] = "qty"; return; }
    items.push({ product_name: n, qty: Math.round(v * 100) / 100 });
  });
  if (Object.keys(errors).length || items.length === 0 || items.length > 100) return { ok: false, errors, empty: items.length === 0 };
  return { ok: true, items };
}

/** Status the distributor's answer will produce (mirrors respond_order in the database). */
export function answerStatus(rows: { requested: number; confirmed: number }[]): "accepted" | "part_fulfilled" | "rejected" {
  if (rows.every((r) => r.confirmed === r.requested)) return "accepted";
  if (rows.every((r) => r.confirmed === 0)) return "rejected";
  return "part_fulfilled";
}

export const statusText: Record<string, T> = {
  submitted: { en: "Sent — waiting", te: "పంపబడింది — వేచి ఉంది" },
  accepted: { en: "Confirmed in full", te: "పూర్తిగా నిర్ధారించారు" },
  part_fulfilled: { en: "Short supply", te: "తక్కువ సరఫరా" },
  rejected: { en: "Not available", te: "అందుబాటులో లేదు" },
  billed: { en: "Billed", te: "బిల్ అయింది" },
  cancelled: { en: "Cancelled", te: "రద్దు" },
};
export const linkStatusText: Record<string, T> = {
  pending: { en: "Waiting for approval", te: "అనుమతి కోసం వేచి ఉంది" },
  active: { en: "Linked", te: "లింక్ అయింది" },
  revoked: { en: "Declined", te: "తిరస్కరించారు" },
};
export const lineErrText: Record<LineErr, T> = {
  required: { en: "Enter medicine name", te: "మందు పేరు ఇవ్వండి" },
  qty: { en: "Quantity must be more than 0", te: "పరిమాణం 0 కంటే ఎక్కువ ఉండాలి" },
  too_long: { en: "Too long", te: "చాలా పొడవుగా ఉంది" },
};
export const rpcErrText: Record<string, T> = {
  distributor_not_found: { en: "No distributor with this code.", te: "ఈ కోడ్‌తో డిస్ట్రిబ్యూటర్ లేరు." },
  already_linked: { en: "Request already sent to this distributor.", te: "ఈ డిస్ట్రిబ్యూటర్‌కు ఇప్పటికే అభ్యర్థన పంపారు." },
  not_allowed: { en: "Only the shop owner or admin can do this.", te: "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే ఇది చేయగలరు." },
  not_linked: { en: "This distributor has not accepted your link yet.", te: "ఈ డిస్ట్రిబ్యూటర్ ఇంకా మీ లింక్ అంగీకరించలేదు." },
  already_answered: { en: "This order was already answered.", te: "ఈ ఆర్డర్‌కు ఇప్పటికే జవాబు ఇచ్చారు." },
  bad_qty: { en: "Check the quantities.", te: "పరిమాణాలు తనిఖీ చేయండి." },
};

export const orUi = {
  title: { en: "Orders", te: "ఆర్డర్లు" },
  open: { en: "Open orders", te: "ఆర్డర్లు తెరవండి" },
  noShop: { en: "Create or join a chemist or distributor shop first.", te: "ముందుగా కెమిస్ట్ లేదా డిస్ట్రిబ్యూటర్ షాప్ సృష్టించండి లేదా చేరండి." },
  wrongKind: { en: "Ordering is for chemist and distributor shops.", te: "ఆర్డరింగ్ కెమిస్ట్, డిస్ట్రిబ్యూటర్ షాపులకు మాత్రమే." },
  loadFailed: { en: "Could not load. Try again.", te: "లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
  // links
  distributors: { en: "My distributors", te: "నా డిస్ట్రిబ్యూటర్లు" },
  chemists: { en: "Linked chemists", te: "లింక్ అయిన కెమిస్టులు" },
  addDist: { en: "Link a distributor", te: "డిస్ట్రిబ్యూటర్‌ను లింక్ చేయండి" },
  codeLabel: { en: "Distributor shop code (ask your distributor)", te: "డిస్ట్రిబ్యూటర్ షాప్ కోడ్ (మీ డిస్ట్రిబ్యూటర్‌ను అడగండి)" },
  badCode: { en: "Code looks wrong. Copy it exactly.", te: "కోడ్ తప్పుగా ఉంది. సరిగ్గా కాపీ చేయండి." },
  sendRequest: { en: "Send link request", te: "లింక్ అభ్యర్థన పంపండి" },
  requestSent: { en: "Request sent. Waiting for the distributor to accept.", te: "అభ్యర్థన పంపారు. డిస్ట్రిబ్యూటర్ అంగీకారం కోసం వేచి ఉండండి." },
  myCode: { en: "Your shop code — share it with chemists so they can link to you", te: "మీ షాప్ కోడ్ — కెమిస్టులు లింక్ అవ్వడానికి వారితో పంచుకోండి" },
  copy: { en: "Copy code", te: "కోడ్ కాపీ చేయండి" },
  copied: { en: "Copied", te: "కాపీ అయింది" },
  accept: { en: "Accept", te: "అంగీకరించండి" },
  decline: { en: "Decline", te: "తిరస్కరించండి" },
  noLinks: { en: "No links yet.", te: "ఇంకా లింకులు లేవు." },
  // new order
  newOrder: { en: "New order", te: "కొత్త ఆర్డర్" },
  pickDist: { en: "Send to distributor", te: "డిస్ట్రిబ్యూటర్‌కు పంపండి" },
  needLink: { en: "Link a distributor and wait for them to accept before ordering.", te: "ఆర్డర్ చేయడానికి ముందు డిస్ట్రిబ్యూటర్‌ను లింక్ చేసి, వారు అంగీకరించే వరకు వేచి ఉండండి." },
  medicine: { en: "Medicine name", te: "మందు పేరు" },
  qty: { en: "Qty", te: "పరిమాణం" },
  addLine: { en: "+ Add medicine", te: "+ మందు జోడించండి" },
  removeLine: { en: "Remove", te: "తీసివేయండి" },
  note: { en: "Note to distributor (optional)", te: "డిస్ట్రిబ్యూటర్‌కు గమనిక (ఐచ్ఛికం)" },
  needItem: { en: "Add at least one medicine with quantity.", te: "కనీసం ఒక మందు, పరిమాణంతో జోడించండి." },
  submit: { en: "Send order", te: "ఆర్డర్ పంపండి" },
  sending: { en: "Sending…", te: "పంపుతోంది…" },
  sent: { en: "Order sent", te: "ఆర్డర్ పంపబడింది" },
  sendFailed: { en: "Order not sent.", te: "ఆర్డర్ పంపలేదు." },
  stockHint: { en: "Suggestions come from your distributor's uploaded stock, if any. You can also type any name.", te: "సూచనలు మీ డిస్ట్రిబ్యూటర్ అప్‌లోడ్ చేసిన స్టాక్ నుండి (ఉంటే). ఏ పేరైనా టైప్ చేయవచ్చు." },
  // lists
  sentOrders: { en: "Orders I sent", te: "నేను పంపిన ఆర్డర్లు" },
  inbox: { en: "Orders received", te: "వచ్చిన ఆర్డర్లు" },
  noOrders: { en: "No orders yet.", te: "ఇంకా ఆర్డర్లు లేవు." },
  requested: { en: "Asked", te: "అడిగినది" },
  confirmed: { en: "Supply", te: "సరఫరా" },
  confirmAll: { en: "Confirm", te: "నిర్ధారించండి" },
  rejectAll: { en: "Not available (reject)", te: "అందుబాటులో లేదు (తిరస్కరించు)" },
  willBe: { en: "Result", te: "ఫలితం" },
  from: { en: "From", te: "నుండి" },
  to: { en: "To", te: "కు" },
  billLater: { en: "Bills and ledger: coming next — not working yet.", te: "బిల్లులు, లెడ్జర్: తదుపరి — ఇంకా పని చేయడం లేదు." },
} satisfies Record<string, T>;
