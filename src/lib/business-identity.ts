// The registered business that operates Rx Fingertip, exactly as on its GST registration certificate.
// Shown on /contact and in the footer so Meta business verification (and visitors) can match the
// website to the registered business. Keep it identical to the certificate; change it here only.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const BUSINESS = {
  tradeName: "Sri Vasudeva Medical Agencies",
  proprietor: "Renukunta Preetham",
  constitution: "Proprietorship",
  // Business contact line (calls). Separate from the WhatsApp bot number.
  phone: "+91 83748 15773",
  phoneTel: "+918374815773",
  // Contact for Meta / WhatsApp account administration.
  adminPhone: "+91 90595 49808",
  adminPhoneTel: "+919059549808",
  gstin: "36DZRPP6199E1ZI",
  addressLines: [
    "First Floor, 8-7-344/1, Opp Modi Ford Show Room",
    "Kaman Road, Kothirampur",
    "Karimnagar, Telangana 505001",
    "India",
  ],
} as const;

export const businessUi = {
  operatedBy: p("Rx Fingertip is operated by", "Rx Fingertip నిర్వహణ"),
  proprietor: p("Proprietor", "యజమాని"),
  address: p("Registered address", "నమోదిత చిరునామా"),
  gstin: p("GSTIN", "GSTIN"),
  phone: p("Business phone", "వ్యాపార ఫోన్"),
  adminPhone: p("Meta account administration contact", "Meta ఖాతా నిర్వహణ సంప్రదింపు"),
  email: p("Email", "ఇమెయిల్"),
  operatedLine: p(
    `Rx Fingertip is operated by ${BUSINESS.tradeName}, Karimnagar, Telangana.`,
    `Rx Fingertip ను ${BUSINESS.tradeName}, కరీంనగర్, తెలంగాణ నిర్వహిస్తోంది.`,
  ),
  footer: p(
    `Operated by ${BUSINESS.tradeName}, Karimnagar, Telangana · GSTIN ${BUSINESS.gstin}`,
    `నిర్వహణ: ${BUSINESS.tradeName}, కరీంనగర్, తెలంగాణ · GSTIN ${BUSINESS.gstin}`,
  ),
};
