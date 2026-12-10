// Sanatana Dharma: nine independent destinations (owner-approved structure, 10 Dec 2026). Pure data: the subject pages list
// their sections and show each one EMPTY until a reviewed record exists (the 385 staged records are hidden/unverified, so
// nothing is shown yet). No page links to another subject. Tests: sanatana.test.ts.
export type TopicId =
  | "dharma" | "jeevana" | "granthalu" | "yoga" | "astrology" | "palmistry" | "vastu" | "astronomy" | "panchangam";
export type Topic = { id: TopicId; te: string; sections: string[]; note?: string };
const BELIEF = "సంప్రదాయ విశ్వాసం — శాస్త్రీయంగా నిరూపితం కాదు";
export const TOPICS: Topic[] = [
  { id: "dharma", te: "ధర్మం", sections: ["పరిచయం", "కర్మ · ధర్మం", "భక్తి", "పురుషార్థాలు", "ఆశ్రమాలు", "గురువులు · ఋషులు", "మోక్షం"] },
  { id: "jeevana", te: "జీవన విధానం", sections: ["ఆయుర్వేద విద్య", "సంస్కృతం", "మంత్రాలు · స్తోత్రాలు", "పండుగలు · ఆచారాలు", "తత్త్వశాస్త్రం", "పురాణ కథలు", "కళలు"] },
  { id: "granthalu", te: "గ్రంథాలు", sections: ["వేదాలు", "ఉపనిషత్తులు", "రామాయణం", "మహాభారతం", "పురాణాలు", "భగవద్గీత", "పంచతంత్రం", "యోగ సూత్రాలు"] },
  { id: "yoga", te: "యోగం & ధ్యానం", sections: ["ఆసనాలు", "సూర్య నమస్కారం", "ప్రాణాయామం", "ధ్యానం", "రోజువారీ సాధన"] },
  { id: "astrology", te: "జ్యోతిష్య శాస్త్రం", sections: ["రాశులు", "నక్షత్రాలు", "నవగ్రహాలు", "లగ్నాలు", "జాతక పరిచయం"], note: BELIEF },
  { id: "palmistry", te: "హస్త సాముద్రికం", sections: ["రేఖలు", "హస్త ఆకారాలు", "పర్వతాలు"], note: BELIEF },
  { id: "vastu", te: "వాస్తు శాస్త్రం", sections: ["దిక్కులు", "పంచభూతాలు", "ఇల్లు", "వ్యాపారం", "ప్లాన్"], note: BELIEF },
  { id: "astronomy", te: "ఖగోళ శాస్త్రం", sections: ["సౌర కుటుంబం", "నక్షత్రాలు", "చంద్రుడు", "గ్రహణాలు", "విశ్వం"] },
  { id: "panchangam", te: "పంచాంగం", sections: ["తిథి", "వారం", "నక్షత్రం", "యోగం", "కరణం"] },
];
export const topicOf = (id: string) => TOPICS.find((t) => t.id === id);
