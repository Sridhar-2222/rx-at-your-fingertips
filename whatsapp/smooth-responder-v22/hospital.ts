// Hospital step 1 (docs/PLAN-HOSPITAL-WA.md): "REG Sridhar 55 Karimnagar 9876543210" from linked hospital staff.
// Pure parsing + reply text here; handler calls wa_reg_patient. Never any medicine words (rule 00).
export type Reg = { name: string; age: number | null; place: string; phone: string };

export function parseReg(text: string): Reg | null {
  const m = text.trim().match(/^reg\b[\s:,-]*(.*)$/i);
  if (!m) return null;
  let rest = m[1].replace(/\s+/g, " ").trim();
  let phone = "";
  const ph = rest.replace(/[\s-]/g, "").match(/(?:\+?91)?([6-9]\d{9})/);
  if (ph) {
    phone = ph[1];
    const digits = phone.split("").join("[\\s-]*");
    rest = rest.replace(new RegExp(`(?:\\+?91[\\s-]*)?${digits}`), " ").replace(/\s+/g, " ").trim();
  }
  let age: number | null = null;
  const a = rest.match(/\b(\d{1,3})\b/);
  if (a && +a[1] >= 1 && +a[1] <= 120) { age = +a[1]; rest = rest.replace(a[0], " ").replace(/\s+/g, " ").trim(); }
  const words = rest.split(" ").filter(Boolean);
  const place = words.length > 1 ? words.pop()! : "";
  const name = words.join(" ");
  return { name, age, place, phone };
}

export function regHelp(): string {
  return "Register a patient in one line:\nREG Name Age Place Phone\nExample: REG Sridhar 55 Karimnagar 9876543210";
}

// Owner rule: one "opening page" box — from, to, code, what is needed.
export function regReply(r: Reg, code: string, hospital: string): string {
  return [
    "━━━━━━━━━━━━━━",
    `🏥 From: ${hospital}`,
    `👤 To: ${r.name}${r.age ? `, ${r.age}` : ""}${r.place ? ` · ${r.place}` : ""}${r.phone ? ` · ${r.phone}` : ""}`,
    `🔖 Patient code: ${code}`,
    "📂 Next: the patient's health vault opens when they reply YES.",
    "━━━━━━━━━━━━━━",
  ].join("\n");
}
