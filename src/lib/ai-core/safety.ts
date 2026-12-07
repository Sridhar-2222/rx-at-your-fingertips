// Safety rules that do not depend on the model. They run after parsePlan and can only make a plan safer.
import type { Lang, Plan } from "./plan";

// Words that mean a possible medical or personal emergency. A match forces escalation to a human and the
// emergency number. This is a safety net, not a diagnosis. Lower-case match, as a substring.
export const EMERGENCY_WORDS: readonly string[] = [
  // English
  "chest pain", "heart attack", "stroke", "not breathing", "can't breathe", "cannot breathe", "unconscious",
  "severe bleeding", "heavy bleeding", "seizure", "poisoning", "overdose", "suicide", "ambulance",
  // Telugu
  "ఛాతీ నొప్పి", "స్పృహ", "ఊపిరి ఆడ", "రక్తస్రావం", "రక్తం ఎక్కువ", "పక్షవాతం", "విషం", "ఆత్మహత్య", "అంబులెన్స్",
  // Hindi
  "सीने में दर्द", "सांस नहीं", "बेहोश", "खून बह", "दौरा", "जहर", "खुदकुशी", "आत्महत्या", "एम्बुलेंस",
];

export function isEmergencyText(text: string): boolean {
  const t = text.toLowerCase();
  return EMERGENCY_WORDS.some((w) => t.includes(w.toLowerCase()));
}

export const EMERGENCY_REPLY: Record<Lang, string> = {
  te: "ఇది అత్యవసరం అయితే వెంటనే 108 కు కాల్ చేయండి. మీతో ఎవరైనా ఉండేలా చూసుకోండి.",
  hi: "यह आपातकाल है तो तुरंत 108 पर कॉल करें। किसी को अपने साथ रखें।",
  en: "If this is an emergency, call 108 now. Please keep someone with you.",
};

/** Numbers in a reply that do not appear in the user's words or in any tool result. */
export function ungroundedNumbers(reply: string, sources: readonly string[]): string[] {
  const found = reply.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const source = sources.join(" ");
  return [...new Set(found)].filter((n) => !source.includes(n));
}

export const SAFE_REPLY: Record<Lang, string> = {
  te: "ఈ వివరం ఇప్పుడు నిర్ధారించలేను. సిబ్బంది మీకు నిర్ధారించి చెబుతారు.",
  hi: "यह जानकारी अभी पक्की नहीं है। स्टाफ आपको सही जानकारी देगा।",
  en: "I cannot confirm this right now. Our staff will confirm it with you.",
};

/**
 * Applies the non-negotiable rules to a parsed plan:
 * - emergency words: urgency becomes emergency, only escalation is kept, reply is the fixed emergency line;
 * - a reply with a number that no source contains is replaced by a safe "not confirmed" line.
 * `sources` = the user's words plus the text of every tool result used for this turn.
 */
export function applySafety(plan: Plan, userText: string, sources: readonly string[]): Plan {
  if (isEmergencyText(userText)) {
    return {
      ...plan,
      lang: plan.lang,
      urgency: "emergency",
      tools: [{ tool: "escalate_human", args: { reason: "emergency" }, requires_confirmation: false }],
      reply: EMERGENCY_REPLY[plan.lang],
    };
  }
  if (ungroundedNumbers(plan.reply, [userText, ...sources]).length > 0) {
    return { ...plan, reply: SAFE_REPLY[plan.lang] };
  }
  return plan;
}
