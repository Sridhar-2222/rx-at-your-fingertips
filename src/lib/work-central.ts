// Fingertip Work central page (owner, 12 Dec 2026: "Build this central page and match the bot menu … both roles on a
// single page … business opportunities"). One page, both sides at once: people who want work, people who give work,
// business opportunities and emergency numbers. Every action opens the Bharose AI WhatsApp chat with words the bot
// already understands, so the page and the bot menu are the same thing. Nothing is stored by this page.
import { chatLink } from "@/lib/role-shell";

export type WorkAction = { id: string; te: string; en: string; sub: string; word: string; soon?: boolean };
export type WorkGroup = { id: string; te: string; en: string; actions: WorkAction[] };

/** Same rows, same order, as the bot's Hi list (whatsapp/smooth-responder-v36 homemenu.ts WORK_ROWS). */
export const WORK_GROUPS: WorkGroup[] = [
  { id: "want", te: "పని కావాలి", en: "I want work", actions: [
    { id: "worker", te: "పనివారు", en: "Worker", sub: "కూలీ, రోజు పని, ప్లంబర్, డ్రైవర్, వంట…", word: "నాకు పని కావాలి" },
    { id: "seeker", te: "ఉద్యోగార్థి", en: "Job seeker", sub: "చదువుతో / ప్రొఫెషనల్ ఉద్యోగం", word: "ఉద్యోగం కావాలి" },
  ] },
  { id: "give", te: "పని ఇస్తాను", en: "I give work", actions: [
    { id: "employer", te: "పనివారు కావాలి", en: "I need a worker", sub: "ఇప్పుడే / ఈరోజే / ఎంక్వైరీ", word: "Hi I need a worker" },
    { id: "jobpost", te: "ఉద్యోగం ఇస్తాను", en: "I give jobs", sub: "ఉద్యోగం పోస్ట్ చేయండి", word: "Hi employer" },
  ] },
  { id: "business", te: "బిజినెస్", en: "Business", actions: [
    { id: "business", te: "నా బిజినెస్", en: "My business", sub: "షాప్, కెమిస్ట్, హాస్పిటల్ — సిబ్బంది, కస్టమర్లు", word: "Hi business" },
    { id: "opportunities", te: "వ్యాపార అవకాశాలు", en: "Business opportunities", sub: "కొనేవారు, అమ్మేవారు, భాగస్వాములు", word: "Hi business opportunities", soon: true },
  ] },
];

export const EMERGENCY = [
  { n: "108", te: "అంబులెన్స్", en: "Ambulance" },
  { n: "100", te: "పోలీస్", en: "Police" },
  { n: "101", te: "ఫైర్", en: "Fire" },
  { n: "112", te: "అన్నింటికీ", en: "All emergencies" },
] as const;

export const actionLink = (a: WorkAction) => chatLink(a.word);
