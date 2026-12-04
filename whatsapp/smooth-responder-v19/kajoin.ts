// v19 (owner, 27 Nov 2026): JOIN DRIVER [name] / JOIN AUTO / JOIN PATIENT → a Karimnagar Auto member code (ka_join)
// for this WhatsApp number, plus a link that opens the app already joined (phone key in the #fragment).
// Every welcome is one "opening page" box (sender, receiver, role, code, sign-in, link, needs); admins get a copy without the link.
import type { Inbound, Lang, Out } from "./bot.ts";

export type KaJoinOps = { admins: string[]; join(n: string, role: string, name: string, letters: string): Promise<{ code: string; key: string }> };
export const KA_APP = "https://karimnagar-auto.lovable.app";

const ROLES: [RegExp, string][] = [
  [/^(driver|dr|డ్రైవర్|డ్రైవరు)$/i, "driver"],
  [/^(auto|traveler|traveller|passenger|tr|ప్రయాణికుడు|ఆటో)$/i, "traveler"],
  [/^(patient|pa|రోగి)$/i, "patient"],
];
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);

export function parseJoin(text: string): { role: string; name: string } | null {
  const m = text.trim().match(/^(join|చేరండి|చేరు)\s+(\S+)\s*(.*)$/i);
  if (!m) return null;
  const r = ROLES.find(([re]) => re.test(m[2]));
  return r ? { role: r[1], name: m[3].trim() } : null;
}

export async function handleKaJoin(m: Inbound, lang: Lang, ops: KaJoinOps): Promise<Out[] | undefined> {
  if (m.kind !== "text") return undefined;
  const j = parseJoin(m.text || "");
  if (!j) return undefined;
  const name = (j.name || m.name || "").replace(/\s+/g, " ").slice(0, 40);
  const letters = name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
  const word = j.role === "driver" ? "DRIVER" : j.role === "patient" ? "PATIENT" : "AUTO";
  if (name.length < 2 || letters.length < 2)
    return [{ text: T(lang, `మీ పేరు ఇంగ్లీష్ అక్షరాలలో పంపండి, ఇలా:\nJOIN ${word} Raju`, `Please send your name in English letters, like:\nJOIN ${word} Raju`) }];
  const r = await ops.join(m.from, j.role, name, letters);
  const link = `${KA_APP}/${j.role === "driver" ? "d" : ""}#k=${r.key}`;
  const roleTe = j.role === "driver" ? "డ్రైవర్" : j.role === "patient" ? "రోగి" : "ప్రయాణికుడు";
  const roleEn = j.role === "driver" ? "Driver" : j.role === "patient" ? "Patient" : "Traveler";
  const line = "━━━━━━━━━━━━━━";
  const admin: Out[] = ops.admins.filter((a) => a !== m.from).map((to) => ({ to, text:
    `📖 *Karimnagar Auto – new member*\n${line}\n📤 Sender: Rx Fingertip bot\n📥 Receiver: ${name} · +${m.from}\n👤 Role: ${roleEn}\n🔑 Code: *${r.code}*\n🔓 Sign-in: WhatsApp link (sent to member only)\n🧾 Needs: internet, location on\n${line}` }));
  return [...admin, { text: T(lang,
    `📖 *కరీంనగర్ ఆటో*\n${line}\n📤 పంపినవారు: Rx Fingertip బాట్\n📥 అందుకునేవారు: ${name}\n👤 పాత్ర: ${roleTe}\n🔑 కోడ్: *${r.code}*\n📱 వాట్సాప్: +${m.from}\n🔓 సైన్ ఇన్: అవసరం లేదు – లింక్ నొక్కండి\n🔗 లింక్: ${link}\n🧾 కావాల్సినవి: ఫోన్ ఇంటర్నెట్, లొకేషన్ ఆన్\n${line}\n⚠️ ఈ లింక్ మీ ఫోన్ కోసం మాత్రమే, ఎవరికీ పంపకండి.`,
    `📖 *Karimnagar Auto*\n${line}\n📤 From: Rx Fingertip bot\n📥 To: ${name}\n👤 Role: ${roleEn}\n🔑 Code: *${r.code}*\n📱 WhatsApp: +${m.from}\n🔓 Sign-in: not needed – just tap the link\n🔗 Link: ${link}\n🧾 Needs: internet, location on\n${line}\n⚠️ This link is for your phone only – don't forward it.`) }];
}
