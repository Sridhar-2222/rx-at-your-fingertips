// Text for the Vault screens inside Rx Fingertip (GST books and GST invoice), {en, te}, read via useLang().
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const vaultUi = {
  booksTitle: p("Profit & GST", "లాభం & GST"),
  invoiceTitle: p("GST invoice", "GST ఇన్వాయిస్"),
  thisMonth: p("This month", "ఈ నెల"),
  lastMonth: p("Last month", "గత నెల"),
  thisYear: p("This year", "ఈ సంవత్సరం"),
  sales: p("Sales", "అమ్మకాలు"),
  purchases: p("Purchases", "కొనుగోళ్లు"),
  profit: p("Profit", "లాభం"),
  loss: p("Loss", "నష్టం"),
  gstToPay: p("GST to pay", "చెల్లించాల్సిన GST"),
  gstCredit: p("GST credit", "GST క్రెడిట్"),
  income: p("Income", "ఆదాయం"),
  expenses: p("Expenses", "ఖర్చులు"),
  balanceSheet: p("Balance sheet", "బ్యాలెన్స్ షీట్"),
  assets: p("Assets", "ఆస్తులు"),
  liabilities: p("Liabilities", "అప్పులు"),
  capital: p("Capital & profit", "మూలధనం & లాభం"),
  nothingYet: p("Nothing posted in this period yet.", "ఈ కాలంలో ఇంకా ఏదీ నమోదు కాలేదు."),
  shopGstin: p("Shop GSTIN", "షాప్ GSTIN"),
  saveGstin: p("Save GSTIN", "GSTIN సేవ్ చేయండి"),
  gstinSaved: p("GSTIN saved.", "GSTIN సేవ్ అయింది."),
  noGstin: p(
    "Add your shop's GSTIN so tax checks know your state.",
    "పన్ను తనిఖీలకు మీ రాష్ట్రం తెలియడానికి షాప్ GSTIN చేర్చండి.",
  ),
  ownerFirst: p(
    "The shop owner or an admin must open Profit & GST once before staff can use it.",
    "సిబ్బంది వాడే ముందు షాప్ యజమాని లేదా అడ్మిన్ ఒకసారి లాభం & GST తెరవాలి.",
  ),
  noShop: p("You are not in a shop yet.", "మీరు ఇంకా ఏ షాప్‌లోనూ లేరు."),
  customer: p("Customer name", "కస్టమర్ పేరు"),
  gstinOptional: p("Customer GSTIN (optional)", "కస్టమర్ GSTIN (ఐచ్ఛికం)"),
  number: p("Invoice number", "ఇన్వాయిస్ నంబర్"),
  date: p("Date", "తేదీ"),
  item: p("Item", "వస్తువు"),
  qty: p("Qty", "పరిమాణం"),
  rate: p("Rate ₹", "ధర ₹"),
  gstRate: p("GST %", "GST %"),
  addItem: p("+ Add item", "+ వస్తువు చేర్చండి"),
  remove: p("Remove", "తీసివేయండి"),
  fillTax: p("Fill GST from rates", "రేట్ల నుండి GST నింపండి"),
  cgst: p("CGST ₹", "CGST ₹"),
  sgst: p("SGST ₹", "SGST ₹"),
  igst: p("IGST ₹", "IGST ₹"),
  total: p("Grand total ₹", "మొత్తం ₹"),
  allGood: p("All checks pass.", "అన్ని తనిఖీలు సరిగ్గా ఉన్నాయి."),
  save: p("Save", "సేవ్ చేయండి"),
  saved: p(
    "Saved as a draft. It reaches the books when posted.",
    "డ్రాఫ్ట్‌గా సేవ్ అయింది. పోస్ట్ చేసినప్పుడు పుస్తకాల్లోకి వెళ్తుంది.",
  ),
  post: p("Post to books", "పుస్తకాల్లో పోస్ట్ చేయండి"),
  posted: p("Posted to the books.", "పుస్తకాల్లో పోస్ట్ అయింది."),
  staffCannotPost: p(
    "Saved. The owner or an admin will post it.",
    "సేవ్ అయింది. యజమాని లేదా అడ్మిన్ పోస్ట్ చేస్తారు.",
  ),
  newInvoice: p("New invoice", "కొత్త ఇన్వాయిస్"),
  recent: p("Recent invoices", "ఇటీవలి ఇన్వాయిస్‌లు"),
  draft: p("draft", "డ్రాఫ్ట్"),
  postedTag: p("posted", "పోస్ట్ అయింది"),
  failed: p(
    "Could not save. Check the internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  badGstin: p("That GSTIN is not valid.", "ఆ GSTIN సరైనది కాదు."),
  notAllowed: p(
    "Only the shop owner or an admin can do this.",
    "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే ఇది చేయగలరు.",
  ),
  hasIssues: p("Fix the problems shown first.", "చూపిన సమస్యలను ముందు సరిచేయండి."),
};

/** Invoice check messages (the Vault's rules), in both languages. */
const ISSUES: Record<string, T> = {
  no_items: p("Add at least one item.", "కనీసం ఒక వస్తువు చేర్చండి."),
  items_total_mismatch: p(
    "Items + GST do not add up to the total (more than ₹1 apart).",
    "వస్తువులు + GST మొత్తానికి సరిపోలడం లేదు (₹1 కంటే ఎక్కువ తేడా).",
  ),
  cgst_sgst_differ: p("CGST and SGST must be equal.", "CGST, SGST సమానంగా ఉండాలి."),
  igst_with_cgst: p(
    "Use IGST, or CGST + SGST, not both.",
    "IGST లేదా CGST + SGST వాడండి, రెండూ కాదు.",
  ),
  tax_rate_mismatch: p(
    "GST does not match the items' rates.",
    "GST వస్తువుల రేట్లకు సరిపోలడం లేదు.",
  ),
  wrong_tax_type: p(
    "Same state needs CGST + SGST; another state needs IGST.",
    "అదే రాష్ట్రమైతే CGST + SGST; వేరే రాష్ట్రమైతే IGST.",
  ),
  bad_gstin: p("The GSTIN is not valid (check every letter and digit).", "GSTIN సరైనది కాదు (ప్రతి అక్షరం, అంకె సరిచూడండి)."),
  duplicate_number: p(
    "An invoice with this number is already posted.",
    "ఈ నంబర్‌తో ఇన్వాయిస్ ఇప్పటికే పోస్ట్ అయింది.",
  ),
  no_party: p("Enter the customer name.", "కస్టమర్ పేరు రాయండి."),
  no_number: p("Enter the invoice number.", "ఇన్వాయిస్ నంబర్ రాయండి."),
  bad_date: p("Enter a valid date.", "సరైన తేదీ రాయండి."),
  bad_amount: p("Check quantities, rates and the total.", "పరిమాణాలు, ధరలు, మొత్తం చూడండి."),
};

const OTHER = p("Check quantities, rates and the total.", "పరిమాణాలు, ధరలు, మొత్తం చూడండి.");
/** The message for one invoice check (unknown codes get the general one). */
export const issueText = (code: string): T => ISSUES[code] ?? OTHER;
