// The registered business that operates Rx Fingertip, exactly as on its GST registration certificate.
// Shown on /contact and in the footer so Meta business verification (and visitors) can match the
// website to the registered business. Keep it identical to the certificate; change it here only.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const BUSINESS = {
  tradeName: "Sri Vasudeva Medical Agencies",
  proprietor: "Renukunta Preetham",
  constitution: "Proprietorship",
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
  email: p("Email", "ఇమెయిల్"),
  footer: p(
    `Operated by ${BUSINESS.tradeName}, Karimnagar, Telangana · GSTIN ${BUSINESS.gstin}`,
    `నిర్వహణ: ${BUSINESS.tradeName}, కరీంనగర్, తెలంగాణ · GSTIN ${BUSINESS.gstin}`,
  ),
};
