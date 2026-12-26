// Browser form checks ("Please fill in this field") are shown by Chrome in the phone's language, often English.
// This swaps them for app text in the language the user picked. One document-level listener covers every form.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const validityUi = {
  required: p("Please fill in this field.", "దయచేసి ఈ భాగం నింపండి."),
  requiredChoice: p("Please choose an option.", "దయచేసి ఒకటి ఎంచుకోండి."),
  requiredFile: p("Please choose a file.", "దయచేసి ఒక ఫైల్ ఎంచుకోండి."),
  requiredCheck: p("Please tick this box to continue.", "కొనసాగడానికి ఈ బాక్స్ టిక్ చేయండి."),
  email: p(
    "Enter a valid email, like name@gmail.com.",
    "సరైన ఈమెయిల్ ఇవ్వండి, ఉదా: name@gmail.com.",
  ),
  number: p("Enter a number.", "సంఖ్య ఇవ్వండి."),
  date: p("Enter a valid date.", "సరైన తేదీ ఇవ్వండి."),
  tooShort: p(
    "Too short: use at least {n} characters.",
    "చాలా చిన్నది: కనీసం {n} అక్షరాలు ఉండాలి.",
  ),
  tooLong: p("Too long: use at most {n} characters.", "చాలా పొడవు: గరిష్ఠంగా {n} అక్షరాలు."),
  min: p("Must be {n} or more.", "{n} లేదా అంతకంటే ఎక్కువ ఉండాలి."),
  max: p("Must be {n} or less.", "{n} లేదా అంతకంటే తక్కువ ఉండాలి."),
  step: p("Enter a valid value.", "సరైన విలువ ఇవ్వండి."),
  pattern: p("Please check the format.", "దయచేసి రూపం సరిచూడండి."),
  generic: p("Please check this field.", "దయచేసి ఈ భాగం సరిచూడండి."),
} satisfies Record<string, T>;

export type Lang = "en" | "te";

/** The parts of a form control the message depends on (a plain object so it can be unit-tested). */
export type FieldInfo = {
  validity: Pick<
    ValidityState,
    | "valueMissing"
    | "typeMismatch"
    | "badInput"
    | "tooShort"
    | "tooLong"
    | "rangeUnderflow"
    | "rangeOverflow"
    | "stepMismatch"
    | "patternMismatch"
  >;
  tag: string; // INPUT, SELECT, TEXTAREA
  type: string; // input type, lower case
  minLength: number;
  maxLength: number;
  min: string;
  max: string;
};

const fill = (s: string, n: string | number) => s.replace("{n}", String(n));

/** The message to show for an invalid field, in the chosen language. */
export function validityMessage(f: FieldInfo, lang: Lang, pick?: (x: T) => string): string {
  const v = f.validity;
  const t = pick ?? ((x: T) => x[lang]);
  if (v.valueMissing) {
    if (f.tag === "SELECT" || f.type === "radio") return t(validityUi.requiredChoice);
    if (f.type === "checkbox") return t(validityUi.requiredCheck);
    if (f.type === "file") return t(validityUi.requiredFile);
    return t(validityUi.required);
  }
  if (v.typeMismatch && f.type === "email") return t(validityUi.email);
  if (v.badInput) return t(f.type === "date" ? validityUi.date : validityUi.number);
  if (v.tooShort) return fill(t(validityUi.tooShort), f.minLength);
  if (v.tooLong) return fill(t(validityUi.tooLong), f.maxLength);
  if (v.rangeUnderflow) return fill(t(validityUi.min), f.min);
  if (v.rangeOverflow) return fill(t(validityUi.max), f.max);
  if (v.stepMismatch) return t(validityUi.step);
  if (v.patternMismatch) return t(validityUi.pattern);
  return t(validityUi.generic);
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (el: EventTarget | null): el is Field =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLSelectElement ||
  el instanceof HTMLTextAreaElement;

/** Install document listeners; returns a cleanup function. getLang is read at the moment a field fails. */
export function installValidityMessages(getLang: () => Lang, pick?: (x: T) => string): () => void {
  const onInvalid = (e: Event) => {
    const el = e.target;
    if (!isField(el)) return;
    // Clear our own earlier text first so the browser re-checks the real rules.
    el.setCustomValidity("");
    if (el.validity.valid) return;
    const input = el instanceof HTMLInputElement ? el : null;
    el.setCustomValidity(
      validityMessage(
        {
          validity: el.validity,
          tag: el.tagName,
          type: (input?.type ?? "").toLowerCase(),
          minLength: input?.minLength ?? (el instanceof HTMLTextAreaElement ? el.minLength : -1),
          maxLength: input?.maxLength ?? (el instanceof HTMLTextAreaElement ? el.maxLength : -1),
          min: input?.min ?? "",
          max: input?.max ?? "",
        },
        getLang(),
        pick,
      ),
    );
  };
  // Typing or choosing again clears the message so the field can pass on the next try.
  const onChange = (e: Event) => {
    if (isField(e.target)) e.target.setCustomValidity("");
  };
  document.addEventListener("invalid", onInvalid, true);
  document.addEventListener("input", onChange, true);
  document.addEventListener("change", onChange, true);
  return () => {
    document.removeEventListener("invalid", onInvalid, true);
    document.removeEventListener("input", onChange, true);
    document.removeEventListener("change", onChange, true);
  };
}
