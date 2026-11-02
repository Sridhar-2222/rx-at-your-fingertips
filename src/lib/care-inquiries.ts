const p = (en: string, te: string) => ({ en, te });

export const INQUIRY_TOPICS = ["appointment", "timings", "cost", "insurance", "emergency", "service", "other"] as const;
export type InquiryTopic = (typeof INQUIRY_TOPICS)[number];
export type InquiryKind = "question" | "feedback";
export type InquiryForm = { kind: InquiryKind; topic: InquiryTopic; message: string; contact: string; rating: number | null };
export type InquiryErr = "message" | "contact" | "rating";

/** Mirrors send_care_inquiry checks so people see the problem before sending. */
export function validateInquiry(f: InquiryForm): InquiryErr | null {
  const m = f.message.trim();
  if (m.length < 3 || m.length > 1000) return "message";
  const c = f.contact.trim();
  if (c && !/^[0-9+ ()-]{6,20}$/.test(c)) return "contact";
  if (f.kind === "feedback" && !(f.rating && f.rating >= 1 && f.rating <= 5)) return "rating";
  return null;
}
export function inquiryPayload(f: InquiryForm) {
  return {
    p_kind: f.kind,
    p_topic: f.topic,
    p_message: f.message.trim(),
    p_contact: f.contact.trim() || null,
    p_rating: f.kind === "feedback" ? f.rating : null,
  };
}

export const ciUi = {
  ask: p("Ask a question or give feedback", "ప్రశ్న అడగండి లేదా అభిప్రాయం ఇవ్వండి"),
  signIn: p("Sign in to ask a question", "ప్రశ్న అడగడానికి సైన్ ఇన్ చేయండి"),
  question: p("Question", "ప్రశ్న"),
  feedback: p("Feedback", "అభిప్రాయం"),
  topic: p("Topic", "విషయం"),
  message: p("Your message", "మీ సందేశం"),
  contact: p("Phone for reply (optional)", "సమాధానం కోసం ఫోన్ (ఐచ్ఛికం)"),
  contactNote: p("Share a phone only if you want a call back. Do not write medical details.", "తిరిగి కాల్ కావాలంటేనే ఫోన్ ఇవ్వండి. వైద్య వివరాలు రాయవద్దు."),
  rating: p("Rating", "రేటింగ్"),
  send: p("Send", "పంపండి"),
  sending: p("Sending…", "పంపుతోంది…"),
  sent: p("Sent. The reply appears under My questions on this page.", "పంపబడింది. సమాధానం ఈ పేజీలో నా ప్రశ్నలు కింద కనిపిస్తుంది."),
  cancel: p("Cancel", "రద్దు"),
  mine: p("My questions and feedback", "నా ప్రశ్నలు, అభిప్రాయాలు"),
  inbox: p("Questions from patients", "రోగుల నుండి ప్రశ్నలు"),
  inboxEmpty: p("No questions yet.", "ఇంకా ప్రశ్నలు లేవు."),
  reply: p("Reply", "సమాధానం"),
  sendReply: p("Send reply", "సమాధానం పంపండి"),
  replied: p("Reply", "సమాధానం"),
  waiting: p("Waiting for a reply", "సమాధానం కోసం వేచి ఉంది"),
  close: p("Mark as done", "పూర్తయింది"),
  closed: p("Done", "పూర్తయింది"),
  to: p("To", "కు"),
  callBack: p("Call back", "తిరిగి కాల్"),
  stars: p("out of 5", "5 లో"),
  average: p("Patient rating", "రోగుల రేటింగ్"),
  ratingsCount: p("ratings", "రేటింగ్‌లు"),
  privacy: p("Only you and this profile's owner can read this message.", "ఈ సందేశాన్ని మీరు, ఈ ప్రొఫైల్ యజమాని మాత్రమే చదవగలరు."),
  failed: p("Could not send. Check your connection and try again.", "పంపలేకపోయాం. నెట్ కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి."),
  tooMany: p("You have sent 10 messages today. Please try tomorrow or call.", "ఈరోజు 10 సందేశాలు పంపారు. రేపు ప్రయత్నించండి లేదా కాల్ చేయండి."),
  ownProfile: p("You cannot message your own profile.", "మీ స్వంత ప్రొఫైల్‌కు సందేశం పంపలేరు."),
  errMessage: p("Write 3 to 1000 characters.", "3 నుండి 1000 అక్షరాలు రాయండి."),
  errContact: p("Enter a phone number with digits only.", "అంకెలతో మాత్రమే ఫోన్ నంబర్ ఇవ్వండి."),
  errRating: p("Choose a rating from 1 to 5.", "1 నుండి 5 వరకు రేటింగ్ ఎంచుకోండి."),
};
export const topicText: Record<InquiryTopic, { en: string; te: string }> = {
  appointment: p("Appointment", "అపాయింట్‌మెంట్"),
  timings: p("Timings", "సమయాలు"),
  cost: p("Cost", "ఖర్చు"),
  insurance: p("Insurance", "బీమా"),
  emergency: p("Emergency / ambulance", "అత్యవసరం / అంబులెన్స్"),
  service: p("Service quality", "సేవ నాణ్యత"),
  other: p("Other", "ఇతర"),
};
export const inquiryErrText: Record<InquiryErr, { en: string; te: string }> = {
  message: ciUi.errMessage,
  contact: ciUi.errContact,
  rating: ciUi.errRating,
};
export function inquiryServerErr(message: string) {
  if (message.includes("too_many")) return ciUi.tooMany;
  if (message.includes("own_profile")) return ciUi.ownProfile;
  if (message.includes("bad_contact")) return ciUi.errContact;
  if (message.includes("bad_rating")) return ciUi.errRating;
  if (message.includes("bad_message")) return ciUi.errMessage;
  return ciUi.failed;
}
