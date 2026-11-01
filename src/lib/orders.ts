// Chemist → linked distributor orders: bilingual text + validation. Saved via submit_order / respond_order RPCs.
type T = { en: string; te: string };

export type Line = { product_name: string; qty: string; inventory_id?: string | undefined };
export type LineErr = "required" | "qty" | "too_long";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isShopCode(s: string): boolean { return UUID.test(s.trim()); }

export function validateLines(lines: Line[]):
  | { ok: true; items: { product_name: string; qty: number; inventory_id?: string }[] }
  | { ok: false; errors: Record<number, LineErr>; empty: boolean } {
  const errors: Record<number, LineErr> = {};
  const items: { product_name: string; qty: number; inventory_id?: string }[] = [];
  lines.forEach((l, i) => {
    const n = l.product_name.trim(), q = l.qty.trim();
    if (!n && !q) return;
    if (!n) { errors[i] = "required"; return; }
    if (n.length > 200) { errors[i] = "too_long"; return; }
    const v = Number(q);
    if (!q || !Number.isFinite(v) || v <= 0 || v > 100_000) { errors[i] = "qty"; return; }
    const item: { product_name: string; qty: number; inventory_id?: string } = { product_name: n, qty: Math.round(v * 100) / 100 };
    if (l.inventory_id && UUID.test(l.inventory_id)) item.inventory_id = l.inventory_id;
    items.push(item);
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
  submitted: { en: "Submitted — waiting for distributor", te: "సమర్పించబడింది — డిస్ట్రిబ్యూటర్ కోసం వేచి ఉంది" },
  accepted: { en: "Confirmed in full", te: "పూర్తిగా నిర్ధారించారు" },
  part_fulfilled: { en: "Short supply", te: "తక్కువ సరఫరా" },
  rejected: { en: "Not available", te: "అందుబాటులో లేదు" },
  billed: { en: "Billed", te: "బిల్ అయింది" },
  received: { en: "Received", te: "అందినది" },
  cancelled: { en: "Cancelled", te: "రద్దు" },
};

export type OrderLineState = "manual" | "linked_pending" | "reserved" | "released" | "received" | "not_reserved";
export function orderLineReceiptQty(
  receiptLines: readonly { order_item_id: string; received_qty: number }[] | null | undefined,
  orderItemId: string,
): number | null {
  const line = receiptLines?.find((receiptLine) => receiptLine.order_item_id === orderItemId);
  return line ? Number(line.received_qty) : null;
}

export function orderLineState(input: {
  inventoryLinked: boolean;
  status: string;
  confirmedQty: number | null;
  receivedQty: number | null;
}): OrderLineState {
  if (!input.inventoryLinked) return "manual";
  if (input.receivedQty !== null) return "received";
  if (input.status === "submitted") return "linked_pending";
  if (input.status === "cancelled" || input.status === "rejected") return "released";
  if (["accepted", "part_fulfilled", "billed"].includes(input.status) && Number(input.confirmedQty) > 0) return "reserved";
  return "not_reserved";
}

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
  stock_not_shared: { en: "This distributor has not shared that stock item with your shop.", te: "ఈ డిస్ట్రిబ్యూటర్ ఆ స్టాక్ వస్తువును మీ షాప్‌తో పంచుకోలేదు." },
  stock_changed: { en: "That shared stock item changed. Refresh the list and try again.", te: "ఆ పంచుకున్న స్టాక్ మారింది. జాబితాను రిఫ్రెష్ చేసి మళ్ళీ ప్రయత్నించండి." },
  insufficient_stock: { en: "Reported availability changed. The distributor cannot confirm more than the current unreserved stock.", te: "నివేదించిన అందుబాటు మారింది. ప్రస్తుతం కేటాయించని స్టాక్ కంటే ఎక్కువను డిస్ట్రిబ్యూటర్ నిర్ధారించలేరు." },
  duplicate_stock_line: { en: "Choose a shared item only once in the order.", te: "ఒకే పంచుకున్న వస్తువును ఆర్డర్‌లో ఒక్కసారి మాత్రమే ఎంచుకోండి." },
  import_conflicts_with_reservations: { en: "This upload conflicts with stock reserved for confirmed orders.", te: "ఈ అప్‌లోడ్ నిర్ధారించిన ఆర్డర్లకు కేటాయించిన స్టాక్‌తో విరుద్ధంగా ఉంది." },
  order_not_cancelable: { en: "This order can no longer be cancelled here.", te: "ఈ ఆర్డర్‌ను ఇక్కడ ఇక రద్దు చేయలేరు." },
  stock_not_reserved: { en: "The supplier stock reservation is missing. Contact the distributor before recording receipt.", te: "సరఫరాదారు స్టాక్ కేటాయింపు లేదు. అందినట్లు నమోదు చేయడానికి ముందు డిస్ట్రిబ్యూటర్‌ను సంప్రదించండి." },
  bad_visibility_mode: { en: "Choose one of the listed sharing levels.", te: "జాబితాలోని పంచుకునే స్థాయిలలో ఒకదాన్ని ఎంచుకోండి." },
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
  stockHint: { en: "Only items your distributor chose to share appear. Any quantity is reported/app-tracked stock, not a live or guaranteed feed. Off-app sales, transfers, damage, returns and other movement are not reflected until another import. A request is not reserved until the distributor confirms it.", te: "మీ డిస్ట్రిబ్యూటర్ పంచుకోవడానికి ఎంచుకున్న వస్తువులే కనిపిస్తాయి. ఏ పరిమాణమైనా నివేదించిన/యాప్‌లో ట్రాక్ చేసిన స్టాక్ మాత్రమే; ప్రత్యక్ష లేదా హామీ ఫీడ్ కాదు. యాప్ వెలుపల అమ్మకాలు, బదిలీలు, నష్టం, రిటర్నులు మరియు ఇతర కదలికలు తదుపరి దిగుమతి వరకు కనిపించవు. డిస్ట్రిబ్యూటర్ నిర్ధారించే వరకు ఆర్డర్‌కు స్టాక్ కేటాయించబడదు." },
  stockNoMatches: { en: "No shared match. You can still type a manual request.", te: "పంచుకున్న సరిపోలిక లేదు. అయినా చేతితో అభ్యర్థన టైప్ చేయవచ్చు." },
  stockAvailable: { en: "Available", te: "అందుబాటులో ఉంది" },
  stockUnavailable: { en: "Out of stock", te: "స్టాక్ లేదు" },
  stockReportedQty: { en: "Reported available", te: "నివేదించిన అందుబాటు" },
  stockLastUploaded: { en: "Last uploaded", te: "చివరిసారి అప్‌లోడ్" },
  stockAppUpdated: { en: "App stock updated", te: "యాప్ స్టాక్ నవీకరణ" },
  stockFresh: { en: "Fresh report", te: "తాజా నివేదిక" },
  stockNeedsUpdate: { en: "Needs update", te: "నవీకరణ అవసరం" },
  stockStale: { en: "Stale report", te: "పాత నివేదిక" },
  stockSnapshotTitle: { en: "Latest published snapshot", te: "తాజాగా ప్రచురించిన స్నాప్‌షాట్" },
  stockNoSnapshot: { en: "No published stock snapshot yet.", te: "ఇంకా ప్రచురించిన స్టాక్ స్నాప్‌షాట్ లేదు." },
  stockSnapshotWarning: { en: "Reported/app-tracked stock—not real-time or guaranteed. Off-app sales, transfers, damage, returns and other movements are not reflected until the next import.", te: "ఇది నివేదించిన/యాప్‌లో ట్రాక్ చేసిన స్టాక్ మాత్రమే; ప్రత్యక్ష లేదా హామీ ఉన్న ఫీడ్ కాదు. యాప్ వెలుపల అమ్మకాలు, బదిలీలు, నష్టం, రిటర్నులు మరియు ఇతర కదలికలు తదుపరి దిగుమతి వరకు కనిపించవు." },
  stockLinkedLine: { en: "Catalogue-linked and reservable only after distributor confirmation; not reserved on submission.", te: "క్యాటలాగ్‌తో లింక్ అయింది; డిస్ట్రిబ్యూటర్ నిర్ధారించిన తర్వాత మాత్రమే కేటాయించవచ్చు; సమర్పించినప్పుడు కేటాయింపు ఉండదు." },
  stockReservedLine: { en: "Confirmed quantity is reserved until receipt or cancellation.", te: "నిర్ధారించిన పరిమాణం అందినట్లు నమోదు చేసే వరకు లేదా రద్దు చేసే వరకు కేటాయించబడుతుంది." },
  stockReleasedLine: { en: "No active reservation remains; this order was rejected or cancelled.", te: "క్రియాశీల కేటాయింపు లేదు; ఈ ఆర్డర్ తిరస్కరించబడింది లేదా రద్దు చేయబడింది." },
  stockNotReservedLine: { en: "No active reservation for this line.", te: "ఈ వరుసకు క్రియాశీల కేటాయింపు లేదు." },
  stockReceivedLine: { en: "Receipt recorded: {received} received; {released} unreceived units released.", te: "అందినట్లు నమోదు: {received} అందాయి; {released} అందని యూనిట్లు విడుదలయ్యాయి." },
  stockManualLine: { en: "Manual request; distributor confirmation required. No app stock reservation is made.", te: "చేతి అభ్యర్థన; డిస్ట్రిబ్యూటర్ నిర్ధారణ అవసరం. యాప్‌లో స్టాక్ కేటాయింపు ఉండదు." },
  actionRequired: { en: "Distributor action required", te: "డిస్ట్రిబ్యూటర్ చర్య అవసరం" },
  sharingTitle: { en: "Stock sharing by chemist", te: "కెమిస్ట్ వారీగా స్టాక్ పంచుకోవడం" },
  sharingHint: { en: "Default is hidden. Availability shares only an in-stock badge; Exact shares app-reported quantity. MRP, supplier rate, batch and expiry are not shown. Uploads do not reflect outside sales. Revoking affects future queries, not information already seen or copied.", te: "డిఫాల్ట్‌గా దాచబడుతుంది. అందుబాటు స్థాయి స్టాక్ ఉందనే గుర్తును మాత్రమే చూపిస్తుంది; ఖచ్చిత స్థాయి యాప్‌లో నివేదించిన పరిమాణాన్ని చూపిస్తుంది. MRP, సరఫరాదారు రేటు, బ్యాచ్, గడువు చూపించబడవు. యాప్ వెలుపల అమ్మకాలు అప్‌లోడ్‌లో ఉండవు. పంచుకోవడం రద్దు చేసినా ఇప్పటికే చూసిన లేదా కాపీ చేసిన సమాచారం తొలగదు." },
  shareHidden: { en: "Hidden", te: "దాచినది" },
  shareAvailability: { en: "Availability only", te: "అందుబాటు మాత్రమే" },
  shareExact: { en: "Exact reported quantity", te: "ఖచ్చిత నివేదిత పరిమాణం" },
  savingShare: { en: "Saving…", te: "సేవ్ చేస్తోంది…" },
  cancelOrder: { en: "Cancel order", te: "ఆర్డర్ రద్దు" },
  cancelling: { en: "Cancelling…", te: "రద్దు చేస్తోంది…" },
  cancelConfirm: { en: "Cancel this order? Any app stock reservation will be released.", te: "ఈ ఆర్డర్‌ను రద్దు చేయాలా? యాప్ స్టాక్ కేటాయింపు విడుదల అవుతుంది." },
  updated: { en: "Setting updated", te: "సెట్టింగ్ నవీకరించబడింది" },
  manualOrderNote: { en: "Requests remain requests until confirmed; manual lines are not tied to supplier stock.", te: "నిర్ధారించే వరకు అభ్యర్థనలు అభ్యర్థనలుగానే ఉంటాయి; చేతి వరుసలు సరఫరాదారు స్టాక్‌కు కట్టుబడవు." },
  auditTitle: { en: "Recent stock and order activity", te: "ఇటీవలి స్టాక్ మరియు ఆర్డర్ కార్యకలాపాలు" },
  auditHint: { en: "Limited audit view: time, category and action only; private event details are not shown.", te: "పరిమిత ఆడిట్ వీక్షణ: సమయం, వర్గం, చర్య మాత్రమే; ప్రైవేట్ వివరాలు చూపించబడవు." },
  auditNoEvents: { en: "No recent events.", te: "ఇటీవలి ఈవెంట్లు లేవు." },
  auditSettingChanged: { en: "Stock-sharing setting changed", te: "స్టాక్ పంచుకునే సెట్టింగ్ మార్చబడింది" },
  auditImport: { en: "Stock snapshot imported", te: "స్టాక్ స్నాప్‌షాట్ దిగుమతి అయింది" },
  auditOrderSubmitted: { en: "Order submitted", te: "ఆర్డర్ సమర్పించబడింది" },
  auditOrderResponded: { en: "Order response recorded", te: "ఆర్డర్‌కు ప్రతిస్పందన నమోదు అయింది" },
  auditOrderCancelled: { en: "Order cancelled", te: "ఆర్డర్ రద్దు అయింది" },
  auditReceipt: { en: "Chemist receipt recorded", te: "కెమిస్ట్ స్వీకరణ నమోదు అయింది" },
  auditReservationConsumed: { en: "Stock reservation settled at receipt", te: "స్వీకరణ సమయంలో స్టాక్ కేటాయింపు సర్దుబాటు అయింది" },
  auditBillingFieldsSet: { en: "Confirmed bill details set", te: "నిర్ధారించిన బిల్ వివరాలు నమోదు అయ్యాయి" },
  auditBillCreated: { en: "Bill recorded", te: "బిల్ నమోదు అయింది" },
  auditPayment: { en: "Payment recorded", te: "చెల్లింపు నమోదు అయింది" },
  auditUnknownActivity: { en: "Recorded activity", te: "నమోదైన కార్యకలాపం" },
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
  billLater: { en: "Reading details from photos is not connected yet.", te: "ఫోటో నుండి వివరాలు చదవడం ఇంకా కనెక్ట్ కాలేదు." },
} satisfies Record<string, T>;

// ---- Bills and party ledger ----
export const BILL_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const BILL_MAX_BYTES = 10 * 1024 * 1024;
export function checkBillFile(f: { type: string; size: number }): "type" | "size" | null {
  if (!BILL_TYPES.includes(f.type)) return "type";
  if (f.size <= 0 || f.size > BILL_MAX_BYTES) return "size";
  return null;
}
/** Storage path: <distributor>/<order>/<id>.<ext> — storage rules check both folders. */
export function billPath(distributorId: string, orderId: string, type: string, id: string): string {
  const ext = type === "application/pdf" ? "pdf" : type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `${distributorId}/${orderId}/${id}.${ext}`;
}
const money = (s: string) => { const v = s.trim(); if (!/^\d+(\.\d{1,2})?$/.test(v)) return null; const n = Number(v); return n <= 100_000_000 ? n : null; };
export function validateBill(f: { bill_number: string; subtotal: string; tax: string }):
  | { ok: true; bill_number: string; subtotal: number; tax: number; total: number } | { ok: false; field: "bill_number" | "subtotal" | "tax" } {
  const bn = f.bill_number.trim();
  if (!bn || bn.length > 60) return { ok: false, field: "bill_number" };
  const s = money(f.subtotal); if (s === null) return { ok: false, field: "subtotal" };
  const t = money(f.tax || "0"); if (t === null) return { ok: false, field: "tax" };
  return { ok: true, bill_number: bn, subtotal: s, tax: t, total: Math.round((s + t) * 100) / 100 };
}
export const PAY_METHODS = ["cash", "upi", "bank", "cheque", "other"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];
export function validatePayment(f: { amount: string; paid_on: string; method: string; reference: string; note: string }, today: string):
  | { ok: true; amount: number } | { ok: false; field: "amount" | "paid_on" | "method" | "reference" | "note" } {
  const a = money(f.amount); if (a === null || a <= 0) return { ok: false, field: "amount" };
  const d = f.paid_on;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)) || Date.parse(d) > Date.parse(today) + 86_400_000 || Date.parse(d) < Date.parse(today) - 3650 * 86_400_000) return { ok: false, field: "paid_on" };
  if (!(PAY_METHODS as readonly string[]).includes(f.method)) return { ok: false, field: "method" };
  if (f.reference.trim().length > 60) return { ok: false, field: "reference" };
  if (f.note.trim().length > 300) return { ok: false, field: "note" };
  return { ok: true, amount: a };
}
export type LedgerRow = { kind: "bill" | "payment" | "credit"; date: string; amount: number; label: string };
/** Balance the chemist owes = bills − payments − accepted return credits; rows oldest first with running balance. */
export function ledger(
  bills: { issued_at: string; grand_total: number; bill_number: string }[],
  pays: { paid_on: string; amount: number; method: string }[],
  credits: { decided_at: string; credit_amount: number; product_name: string }[] = [],
) {
  const order = { bill: 0, payment: 1, credit: 2 } as const;
  const rows: LedgerRow[] = [
    ...bills.map((b) => ({ kind: "bill" as const, date: b.issued_at.slice(0, 10), amount: Number(b.grand_total), label: b.bill_number })),
    ...pays.map((p) => ({ kind: "payment" as const, date: p.paid_on, amount: Number(p.amount), label: p.method })),
    ...credits.map((c) => ({ kind: "credit" as const, date: c.decided_at.slice(0, 10), amount: Number(c.credit_amount), label: c.product_name })),
  ].sort((a, b) => a.date.localeCompare(b.date) || order[a.kind] - order[b.kind]);
  let bal = 0;
  const withBal = rows.map((r) => { bal = Math.round((bal + (r.kind === "bill" ? r.amount : -r.amount)) * 100) / 100; return { ...r, balance: bal }; });
  const sum = (xs: number[]) => Math.round(xs.reduce((s, n) => s + n, 0) * 100) / 100;
  const billed = sum(bills.map((b) => Number(b.grand_total)));
  const paid = sum(pays.map((p) => Number(p.amount)));
  const credited = sum(credits.map((c) => Number(c.credit_amount)));
  return { rows: withBal, billed, paid, credited, balance: Math.round((billed - paid - credited) * 100) / 100 };
}
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const methodText: Record<PayMethod, T> = {
  cash: { en: "Cash", te: "నగదు" }, upi: { en: "UPI", te: "UPI" }, bank: { en: "Bank transfer", te: "బ్యాంక్ బదిలీ" },
  cheque: { en: "Cheque", te: "చెక్" }, other: { en: "Other", te: "ఇతర" },
};
Object.assign(rpcErrText, {
  already_billed: { en: "This order already has a bill.", te: "ఈ ఆర్డర్‌కు ఇప్పటికే బిల్ ఉంది." },
  duplicate_bill_number: { en: "This bill number is already used.", te: "ఈ బిల్ నంబర్ ఇప్పటికే వాడారు." },
  bad_file: { en: "Bill file did not upload. Try again.", te: "బిల్ ఫైల్ అప్‌లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
  bad_date: { en: "Check the date.", te: "తేదీ తనిఖీ చేయండి." },
});
export const blUi = {
  bill: { en: "Bill", te: "బిల్" },
  addBill: { en: "Attach bill", te: "బిల్ జత చేయండి" },
  billFile: { en: "Bill file (PDF or photo, under 10 MB)", te: "బిల్ ఫైల్ (PDF లేదా ఫోటో, 10 MB లోపు)" },
  billNumber: { en: "Bill number", te: "బిల్ నంబర్" },
  subtotal: { en: "Amount before tax (₹)", te: "పన్ను ముందు మొత్తం (₹)" },
  tax: { en: "GST amount (₹)", te: "GST మొత్తం (₹)" },
  total: { en: "Total", te: "మొత్తం" },
  saveBill: { en: "Save bill", te: "బిల్ సేవ్ చేయండి" },
  openBill: { en: "Open bill file", te: "బిల్ ఫైల్ తెరవండి" },
  fileType: { en: "Use a PDF, JPG, PNG or WEBP file", te: "PDF, JPG, PNG లేదా WEBP ఫైల్ వాడండి" },
  fileSize: { en: "File must be under 10 MB", te: "ఫైల్ 10 MB లోపు ఉండాలి" },
  needFile: { en: "Choose the bill file", te: "బిల్ ఫైల్ ఎంచుకోండి" },
  badField: { en: "Check this field", te: "ఈ వివరం తనిఖీ చేయండి" },
  ledger: { en: "Party ledger", te: "పార్టీ లెడ్జర్" },
  billed: { en: "Billed", te: "బిల్ చేసినది" },
  paid: { en: "Paid", te: "చెల్లించినది" },
  balance: { en: "Balance due", te: "బాకీ" },
  noEntries: { en: "No bills or payments yet.", te: "ఇంకా బిల్లులు లేదా చెల్లింపులు లేవు." },
  addPayment: { en: "Record payment received", te: "వచ్చిన చెల్లింపు నమోదు" },
  amount: { en: "Amount (₹)", te: "మొత్తం (₹)" },
  paidOn: { en: "Date", te: "తేదీ" },
  method: { en: "Method", te: "విధానం" },
  reference: { en: "Reference / UTR (optional)", te: "రిఫరెన్స్ / UTR (ఐచ్ఛికం)" },
  savePayment: { en: "Save payment", te: "చెల్లింపు సేవ్ చేయండి" },
  paymentSaved: { en: "Payment saved", te: "చెల్లింపు సేవ్ అయింది" },
  pickParty: { en: "Party", te: "పార్టీ" },
  readOnly: { en: "Your distributor records bills and payments. Payments cannot be changed after saving.", te: "బిల్లులు, చెల్లింపులు మీ డిస్ట్రిబ్యూటర్ నమోదు చేస్తారు. సేవ్ తర్వాత మార్చలేరు." },
  permanent: { en: "Saved payments cannot be edited or deleted.", te: "సేవ్ చేసిన చెల్లింపులు మార్చలేరు, తొలగించలేరు." },
} satisfies Record<string, T>;
