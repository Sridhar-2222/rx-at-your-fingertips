// Distributor invitations and chemist returns: pure helpers and bilingual text.
import { rpcErrText } from "@/lib/orders";

type T = { en: string; te: string };

/** Invite codes use the same 32-letter alphabet as patient join codes; shown as ABCD-EFGH. */
export const inviteCodeOk = (s: string) =>
  /^[A-HJ-NP-Z2-9]{8}$/.test(s.toUpperCase().replace(/[^A-Z0-9]/g, ""));
export const showCode = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`;

export const RETURN_REASONS = ["expired", "near_expiry", "damaged", "wrong_item", "other"] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

/** Whole or 3-decimal quantity, more than 0 and not more than the shop holds. */
export function returnQtyOk(v: string, inStock: number): boolean {
  const s = v.trim();
  return /^\d{1,7}(\.\d{1,3})?$/.test(s) && Number(s) > 0 && Number(s) <= inStock;
}
export const creditOk = (v: string) => /^\d{1,8}(\.\d{1,2})?$/.test(v.trim());

Object.assign(rpcErrText, {
  bad_invite: {
    en: "This invite code is wrong, used or expired. Ask the distributor for a new one.",
    te: "ఈ ఆహ్వాన కోడ్ తప్పు, వాడబడింది లేదా గడువు ముగిసింది. డిస్ట్రిబ్యూటర్‌ను కొత్తది అడగండి.",
  },
  already_linked: {
    en: "You are already linked to this distributor.",
    te: "మీరు ఇప్పటికే ఈ డిస్ట్రిబ్యూటర్‌తో లింక్ అయ్యారు.",
  },
  too_many_invites: {
    en: "Too many unused invites. Wait for some to be used or expire.",
    te: "వాడని ఆహ్వానాలు చాలా ఉన్నాయి. కొన్ని వాడబడే వరకు లేదా గడువు ముగిసే వరకు ఆగండి.",
  },
  not_enough_stock: { en: "The shop does not hold that many.", te: "షాప్‌లో అంత స్టాక్ లేదు." },
  not_rejected: {
    en: "Only a rejected return can be taken back.",
    te: "తిరస్కరించిన రిటర్న్ మాత్రమే తిరిగి తీసుకోవచ్చు.",
  },
  bad_amount: { en: "Check the amount.", te: "మొత్తం తనిఖీ చేయండి." },
} satisfies Record<string, T>);

export const reasonText: Record<ReturnReason, T> = {
  expired: { en: "Expired", te: "గడువు ముగిసింది" },
  near_expiry: { en: "Near expiry", te: "గడువు దగ్గర" },
  damaged: { en: "Damaged", te: "పాడైంది" },
  wrong_item: { en: "Wrong item", te: "తప్పు వస్తువు" },
  other: { en: "Other", te: "ఇతర" },
};
export const returnStatusText: Record<string, T> = {
  sent: { en: "Sent — waiting", te: "పంపారు — వేచి ఉంది" },
  accepted: { en: "Accepted", te: "అంగీకరించారు" },
  rejected: { en: "Rejected", te: "తిరస్కరించారు" },
  taken_back: { en: "Taken back into stock", te: "తిరిగి స్టాక్‌లోకి తీసుకున్నారు" },
};

export const rtUi = {
  inviteTitle: { en: "Invite a chemist", te: "కెమిస్ట్‌ను ఆహ్వానించండి" },
  inviteHelp: {
    en: "Make a code and give it to the chemist. When they enter it, they are linked at once. One use, valid 14 days.",
    te: "కోడ్ తయారు చేసి కెమిస్ట్‌కు ఇవ్వండి. వారు నమోదు చేయగానే లింక్ అవుతారు. ఒక్కసారి మాత్రమే, 14 రోజులు చెల్లుతుంది.",
  },
  makeCode: { en: "Make invite code", te: "ఆహ్వాన కోడ్ తయారు చేయండి" },
  validTill: { en: "valid till", te: "చెల్లుబాటు" },
  usedBy: { en: "used by", te: "వాడినవారు" },
  expired: { en: "expired", te: "గడువు ముగిసింది" },
  haveCode: {
    en: "Have an invite code from a distributor?",
    te: "డిస్ట్రిబ్యూటర్ నుండి ఆహ్వాన కోడ్ ఉందా?",
  },
  enterCode: { en: "Invite code (8 letters)", te: "ఆహ్వాన కోడ్ (8 అక్షరాలు)" },
  useCode: { en: "Link with this code", te: "ఈ కోడ్‌తో లింక్ అవ్వండి" },
  linked: {
    en: "Linked. You can order from this distributor now.",
    te: "లింక్ అయింది. ఇప్పుడు ఈ డిస్ట్రిబ్యూటర్ నుండి ఆర్డర్ చేయవచ్చు.",
  },
  badCode: {
    en: "An invite code has 8 letters, like ABCD-EFGH.",
    te: "ఆహ్వాన కోడ్‌లో 8 అక్షరాలు ఉంటాయి, ఉదా ABCD-EFGH.",
  },
  ownerOnly: {
    en: "Only the shop owner or admin can do this.",
    te: "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే ఇది చేయగలరు.",
  },
  returnsTitle: { en: "Returns", te: "రిటర్న్‌లు" },
  sendReturn: {
    en: "Send stock back to a distributor",
    te: "స్టాక్‌ను డిస్ట్రిబ్యూటర్‌కు తిరిగి పంపండి",
  },
  returnHelp: {
    en: "Stock goes down as soon as you send. If the distributor rejects it, you can take it back into stock.",
    te: "పంపగానే స్టాక్ తగ్గుతుంది. డిస్ట్రిబ్యూటర్ తిరస్కరిస్తే, తిరిగి స్టాక్‌లోకి తీసుకోవచ్చు.",
  },
  distributor: { en: "Distributor", te: "డిస్ట్రిబ్యూటర్" },
  item: { en: "Stock item", te: "స్టాక్ వస్తువు" },
  pickItem: { en: "Pick an item", te: "వస్తువు ఎంచుకోండి" },
  qty: { en: "Quantity", te: "పరిమాణం" },
  reason: { en: "Reason", te: "కారణం" },
  note: { en: "Note (optional)", te: "గమనిక (ఐచ్ఛికం)" },
  send: { en: "Send return", te: "రిటర్న్ పంపండి" },
  sent: { en: "Return sent.", te: "రిటర్న్ పంపారు." },
  badQty: {
    en: "Quantity must be more than 0 and not more than in stock.",
    te: "పరిమాణం 0 కంటే ఎక్కువ, స్టాక్ కంటే ఎక్కువ కాకుండా ఉండాలి.",
  },
  none: { en: "No returns yet.", te: "ఇంకా రిటర్న్‌లు లేవు." },
  credit: { en: "Credit ₹", te: "క్రెడిట్ ₹" },
  accept: { en: "Accept with credit", te: "క్రెడిట్‌తో అంగీకరించండి" },
  reject: { en: "Reject", te: "తిరస్కరించండి" },
  takeBack: { en: "Take back into stock", te: "తిరిగి స్టాక్‌లోకి తీసుకోండి" },
  creditRow: { en: "Return credit", te: "రిటర్న్ క్రెడిట్" },
  credited: { en: "Credited", te: "క్రెడిట్" },
  failed: { en: "Not saved. Try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
} satisfies Record<string, T>;
