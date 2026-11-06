// "Business" (వ్యాపారం) area for chemist shops: front-page button -> /biz sub-feature grid -> /biz/<id> detail.
// Layout only: every detail page reuses the existing accounts / attendance / summary / reminder screens and tables.
import { ACCOUNT_COLUMNS, columnExample, columnLabel, type AccountColumn } from "./shop-accounts";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type BizIcon = "wallet" | "truck" | "users" | "receipt" | "building" | "clipboard" | "calculator" | "globe" | "bar-chart" | "megaphone" | "file-text" | "boxes";
export type BizScreen = { kind: "column"; column: AccountColumn } | { kind: "attendance" } | { kind: "summary" } | { kind: "reminder" } | { kind: "monthly" };
export type BizItem = { id: string; icon: BizIcon; title: T; hint: T; about: T; example?: T; screen: BizScreen };

const col = (column: AccountColumn, icon: BizIcon, hint: T, about: T): BizItem => ({
  id: column, icon, title: columnLabel[column], hint, about, example: columnExample[column], screen: { kind: "column", column },
});

export const BIZ_ITEMS: BizItem[] = [
  col("sales", "wallet", p("Money taken at the counter", "కౌంటర్‌లో వచ్చిన డబ్బు"), p("Record the shop's sales for a day, with the bill if you have one.", "రోజు అమ్మకాలు నమోదు చేయండి, బిల్లు ఉంటే జత చేయండి.")),
  col("purchases", "truck", p("Stock bought, with the bill", "కొన్న స్టాక్, బిల్లుతో"), p("Every purchase needs its bill: upload a photo or PDF, or tick that the paper bill is kept in the shop.", "ప్రతి కొనుగోలుకు బిల్లు అవసరం: ఫోటో లేదా PDF అప్‌లోడ్ చేయండి, లేదా పేపర్ బిల్లు షాప్‌లో ఉందని టిక్ చేయండి.")),
  col("salaries", "users", p("Staff pay for the month", "నెల సిబ్బంది జీతాలు"), p("Salaries paid to staff.", "సిబ్బందికి చెల్లించిన జీతాలు.")),
  col("advances", "receipt", p("Money given ahead, and paid back", "ముందుగా ఇచ్చిన డబ్బు, తిరిగి వచ్చినది"), p("Give an advance to a staff member and record what comes back. Each person's balance is shown.", "సిబ్బందికి అడ్వాన్స్ ఇవ్వండి, తిరిగి వచ్చినది నమోదు చేయండి. ప్రతి ఒక్కరి బాకీ చూపిస్తుంది.")),
  col("fixed", "building", p("Rent and other fixed bills", "అద్దె, ఇతర స్థిర బిల్లులు"), p("Costs that stay the same every month.", "ప్రతి నెలా ఒకేలా ఉండే ఖర్చులు.")),
  col("maintenance", "boxes", p("Repairs in the shop", "షాప్‌లో రిపేర్లు"), p("Repairs and upkeep of the shop and equipment.", "షాప్, పరికరాల రిపేర్లు, నిర్వహణ.")),
  col("variable", "bar-chart", p("Power, transport and the like", "కరెంట్, రవాణా వంటివి"), p("Costs that change month to month.", "నెల నెలా మారే ఖర్చులు.")),
  col("misc", "file-text", p("Unplanned spending", "అనుకోని ఖర్చులు"), p("Sudden or one-off spending.", "అకస్మాత్తు లేదా ఒక్కసారి ఖర్చులు.")),
  { id: "attendance", icon: "clipboard", title: p("Attendance", "హాజరు"), hint: p("Staff present each day", "రోజూ హాజరైన సిబ్బంది"), about: p("Shown from bills each person entered, plus owner marks.", "ప్రతి ఒక్కరు నమోదు చేసిన బిల్లుల నుండి, యజమాని గుర్తింపులతో."), screen: { kind: "attendance" } },
  { id: "summary", icon: "calculator", title: p("Daily summary", "రోజువారీ సారాంశం"), hint: p("Today's numbers, share on WhatsApp", "ఈ రోజు లెక్కలు, వాట్సాప్‌లో పంచుకోండి"), about: p("The day's sales, purchases, expenses and staff in one view.", "రోజు అమ్మకాలు, కొనుగోళ్లు, ఖర్చులు, సిబ్బంది ఒకే చోట."), screen: { kind: "summary" } },
  { id: "reminder", icon: "megaphone", title: p("Bulk reminder", "బల్క్ రిమైండర్"), hint: p("Offers or videos to customers", "కస్టమర్లకు ఆఫర్లు లేదా వీడియోలు"), about: p("Send an offer or video on WhatsApp, one customer at a time.", "వాట్సాప్‌లో ఆఫర్ లేదా వీడియో, ఒక్కో కస్టమర్‌కు పంపండి."), screen: { kind: "reminder" } },
  { id: "monthly", icon: "globe", title: p("Monthly accounts", "నెల ఖాతాలు"), hint: p("All totals and profit", "అన్ని మొత్తాలు, లాభం"), about: p("Every column's total for the month and the profit.", "నెలలో ప్రతి కాలమ్ మొత్తం, లాభం."), screen: { kind: "monthly" } },
];

export const bizItem = (id: string | null | undefined): BizItem | null => BIZ_ITEMS.find((i) => i.id === id) ?? null;

/** Old URLs keep working: each redirects to its matching /biz page. */
export const LEGACY_BIZ: Record<"/accounts" | "/attendance" | "/daily-summary" | "/bulk-reminder", string> = {
  "/accounts": "monthly", "/attendance": "attendance", "/daily-summary": "summary", "/bulk-reminder": "reminder",
};

export const bizColumns = (): AccountColumn[] => [...ACCOUNT_COLUMNS];

export const bizUi = {
  business: p("Business", "వ్యాపారం"),
  businessHint: p("Accounts, bills, staff and reminders", "ఖాతాలు, బిల్లులు, సిబ్బంది, రిమైండర్లు"),
  intro: p("Pick what you want to do.", "మీరు ఏమి చేయాలనుకుంటున్నారో ఎంచుకోండి."),
  backHome: p("Back to home", "హోమ్‌కు తిరిగి"),
  backBiz: p("Back to Business", "వ్యాపారానికి తిరిగి"),
  example: p("Example", "ఉదాహరణ"),
  uploadDay: p("Upload bill for the day", "ఈ రోజు బిల్లు అప్‌లోడ్"),
  unknown: p("This page does not exist.", "ఈ పేజీ లేదు."),
};
