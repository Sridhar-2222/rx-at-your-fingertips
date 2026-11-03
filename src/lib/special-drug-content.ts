const p = (en: string, te: string) => ({ en, te });
export const specialUi = {
  title: p("Special-drug records", "ప్రత్యేక వర్గ మందుల రికార్డులు"),
  subtitle: p("Reconcile purchases with bills", "కొనుగోళ్లను బిల్లులతో సరిపోల్చండి"),
  manual: p("Billing software is not connected. Enter or confirm the quantities yourself.", "బిల్లింగ్ సాఫ్ట్‌వేర్‌తో అనుసంధానం లేదు. పరిమాణాలను మీరే నమోదు చేయండి లేదా నిర్ధారించండి."),
  disclaimer: p("Reminder tool only. Check the record-keeping rules for each schedule with your pharmacist/regulator.", "ఇది గుర్తుచేసే సాధనం మాత్రమే. ప్రతి షెడ్యూల్‌కు రికార్డులు ఉంచే నియమాలను మీ ఫార్మసిస్ట్/నియంత్రణ అధికారితో తెలుసుకోండి."),
  noShop: p("This tool is for chemist shops. Open your chemist home to continue.", "ఈ సాధనం కెమిస్ట్ షాప్‌ల కోసం. కొనసాగడానికి మీ కెమిస్ట్ హోమ్ తెరవండి."),
  shop: p("Shop", "షాప్"), watch: p("Watch list", "పర్యవేక్షణ జాబితా"), product: p("Product name", "ఉత్పత్తి పేరు"),
  category: p("Category", "వర్గం"), add: p("Add product", "ఉత్పత్తి చేర్చండి"), remove: p("Remove from watch list", "పర్యవేక్షణ జాబితా నుంచి తొలగించండి"),
  removeBlocked: p("Reconcile open purchases before removing this product.", "ఈ ఉత్పత్తిని తొలగించే ముందు అసంపూర్ణ కొనుగోళ్లను సరిపోల్చండి."),
  purchase: p("Add a purchase", "కొనుగోలు చేర్చండి"), invoice: p("Invoice number", "ఇన్వాయిస్ నంబర్"), supplier: p("Supplier", "సరఫరాదారు"), date: p("Purchase date", "కొనుగోలు తేదీ"), qty: p("Quantity bought", "కొన్న పరిమాణం"), save: p("Save purchase", "కొనుగోలు సేవ్ చేయండి"),
  attachment: p("Invoice attachment (optional)", "ఇన్వాయిస్ పత్రం (ఐచ్ఛికం)"), noAttachment: p("No attachment", "పత్రం లేదు"), upload: p("Upload in Purchase invoice", "కొనుగోలు ఇన్వాయిస్‌లో అప్‌లోడ్ చేయండి"),
  attachNote: p("Choose an invoice already saved in Purchase invoice. New uploads use that same private document flow.", "కొనుగోలు ఇన్వాయిస్‌లో ఇప్పటికే సేవ్ చేసిన పత్రాన్ని ఎంచుకోండి. కొత్త అప్‌లోడ్‌లు అదే ప్రైవేట్ పత్ర విధానంలో చేయాలి."),
  open: p("Open purchases", "ఇంకా సరిపోల్చాల్సిన కొనుగోళ్లు"), history: p("Accounted purchases", "సరిపోల్చిన కొనుగోళ్లు"), empty: p("No open purchases.", "సరిపోల్చాల్సిన కొనుగోళ్లు లేవు."),
  bought: p("Bought", "కొన్నవి"), billed: p("Billed", "బిల్లు చేసినవి"), returned: p("Returned", "తిరిగి ఇచ్చినవి"), unaccounted: p("Still unaccounted", "ఇంకా సరిపోలనివి"),
  markBilled: p("Mark billed (enter qty)", "బిల్లు చేసినవి (పరిమాణం నమోదు)"), markReturned: p("Mark returned (enter qty)", "తిరిగి ఇచ్చినవి (పరిమాణం నమోదు)"), all: p("All accounted", "అన్నీ సరిపోల్చాను"),
  allConfirm: p("Confirm that the remaining quantity was billed. Returned quantities must be entered separately.", "మిగిలిన పరిమాణానికి బిల్లు చేసినట్లు నిర్ధారించండి. తిరిగి ఇచ్చిన పరిమాణాలను విడిగా నమోదు చేయాలి."),
  confirm: p("Confirm quantity", "పరిమాణం నిర్ధారించండి"), cancel: p("Cancel", "రద్దు"), enter: p("Quantity to add", "చేర్చే పరిమాణం"),
  over: p("Enter a positive quantity no greater than the still-unaccounted quantity (up to three decimal places).", "ఇంకా సరిపోలని పరిమాణానికి మించకుండా సున్నా కంటే ఎక్కువ పరిమాణం నమోదు చేయండి (మూడు దశాంశ స్థానాల వరకు)."),
  invalid: p("Check product, category, invoice, supplier, date and quantity. Future dates are not allowed.", "ఉత్పత్తి, వర్గం, ఇన్వాయిస్, సరఫరాదారు, తేదీ, పరిమాణం సరిచూడండి. భవిష్యత్తు తేదీలు వద్దు."),
  failed: p("Could not save. Retry after checking the records.", "సేవ్ కాలేదు. రికార్డులు సరిచూసి మళ్లీ ప్రయత్నించండి."), changed: p("This record changed on another phone. Reload and enter the quantity again.", "ఈ రికార్డు మరో ఫోన్‌లో మారింది. మళ్లీ లోడ్ చేసి పరిమాణం నమోదు చేయండి."),
  saved: p("Saved. Quantities are your confirmed entries.", "సేవ్ అయింది. పరిమాణాలు మీరు నిర్ధారించి నమోదు చేసినవి."),
  saving: p("Saving…", "సేవ్ చేస్తోంది…"), share: p("Share list on WhatsApp", "జాబితాను WhatsAppలో పంచుకోండి"), view: p("Open invoice attachment", "ఇన్వాయిస్ పత్రం తెరవండి"), reminderFailed: p("Reminder shown, but its date could not be saved.", "గుర్తుచేత చూపించాం, కానీ దాని తేదీ సేవ్ కాలేదు."),
};
export const specialCategoryLabels = {
  schedule_h: p("Schedule H", "Schedule H"), schedule_h1: p("Schedule H1", "Schedule H1"), schedule_x: p("Schedule X", "Schedule X"), narcotic: p("Narcotic", "నార్కోటిక్"), other: p("Other", "ఇతర"),
};
export function specialReminderText(count: number) { return p(`${count} special-drug purchases not yet matched with bills`, `${count} ప్రత్యేక వర్గ మందుల కొనుగోళ్లు ఇంకా బిల్లులతో సరిపోలలేదు`); }