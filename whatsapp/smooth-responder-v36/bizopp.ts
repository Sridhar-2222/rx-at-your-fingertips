// v127 — వ్యాపార అవకాశాలు / Business opportunities (owner, 12 Dec 2026: "build business opportunities next").
// A trade board inside WhatsApp, the same loop as jobs: post what you OFFER (sell / supply / service) or what you NEED
// (buy / supplier / partner) in one message → others see the latest posts → "✋ Interested" → the poster is told →
// numbers are swapped only after the poster taps "📞 Share numbers". Posts last 30 days; 3 open per number.
// No medicines (rule 00), no phone numbers or links inside a post, "never pay in advance" on every view.
import type { Inbound, Lang, Out } from "./bot.ts";

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
export type BoKind = "offer" | "need";
export type BoPost = { id: string; kind: BoKind; text: string; village?: string | null; name?: string | null };
export interface BoOps {
  start(phone: string, kind: BoKind, name: string | null): Promise<{ ok: boolean; reason?: string }>;
  draft(phone: string): Promise<{ kind?: BoKind | null }>;
  publish(phone: string, text: string, village: string | null): Promise<{ ok: boolean; reason?: string }>;
  list(phone: string): Promise<BoPost[]>;
  mine(phone: string): Promise<BoPost[]>;
  view(id: string): Promise<{ ok: boolean } & Partial<BoPost>>;
  interest(id: string, phone: string, name: string | null): Promise<{ ok: boolean; reason?: string; interest?: string; owner?: string; text?: string; name?: string | null }>;
  share(interest: string, owner: string): Promise<{ ok: boolean; other?: string; owner?: string; text?: string; name?: string | null }>;
  close(id: string, phone: string): Promise<{ ok: boolean }>;
}

export const BO = { start: "BO_START", see: "BO_SEE", mine: "BO_MINE" } as const;
const KIND_TAP = /^BO_K:(offer|need)$/;
const VIEW_TAP = /^BO_V:([0-9a-f-]{36})$/;
const INT_TAP = /^BO_I:([0-9a-f-]{36})$/;
const SHARE_TAP = /^BO_G:([0-9a-f-]{36})$/;
const CLOSE_TAP = /^BO_X:([0-9a-f-]{36})$/;
export const BO_WORDS = /^(business opportunit(y|ies)|వ్యాపార అవకాశాలు|వ్యాపార అవకాశం|vyapara avakasalu)$/iu;
const ICON: Record<BoKind, string> = { offer: "📢", need: "🔎" };
const KIND_NAME: Record<BoKind, [string, string]> = { offer: ["ఇస్తాను / అమ్ముతాను", "Offer / sell"], need: ["కావాలి / కొంటాను", "Need / buy"] };
const SAFE = "⚠️ ముందుగా డబ్బు పంపకండి. కలిసి, చూసి, తర్వాతే.";
const SAFE_EN = "⚠️ Never pay in advance. Meet and check first.";

/** Why a post text is refused, or null. Same rules as the database (bo_text_problem). */
export function postProblem(t: string): "short" | "long" | "phone" | "link" | "medicine" | null {
  const s = t.trim();
  if (s.length < 4) return "short";
  if (s.length > 200) return "long";
  if (/(\d[\s-]?){7,}/.test(s)) return "phone";
  if (/https?:|www\.|\.com\b|wa\.me/i.test(s)) return "link";
  if (/medicine|tablet|capsule|syrup|injection|pharma|drug|మందు|మాత్ర|ఔషధ|టాబ్లెట్|ఇంజెక్షన్/iu.test(s)) return "medicine";
  return null;
}
/** The place = the last comma part when short ("పత్తి విత్తనాలు 10 క్వింటాళ్లు, కరీంనగర్"). */
export function placeOf(t: string): string | null {
  const parts = t.split(/[,،]/).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const p = parts.at(-1)!;
  return p.length >= 2 && p.length <= 40 && !/\d/.test(p) ? p : null;
}

export const boMenu = (l: Lang): Out => ({
  text: T(l, "💡 వ్యాపార అవకాశాలు\nఅమ్మేవారు, కొనేవారు, భాగస్వాములు ఇక్కడ కలుస్తారు. ఏం చేయాలి?",
    "💡 Business opportunities\nSellers, buyers and partners meet here. What do you want to do?"),
  buttons: [
    { id: "BO_K:offer", title: T(l, "📢 నేను ఇస్తాను", "📢 I offer") },
    { id: "BO_K:need", title: T(l, "🔎 నాకు కావాలి", "🔎 I need") },
    { id: BO.see, title: T(l, "👀 అవకాశాలు చూడు", "👀 See posts") },
  ],
});
const askText = (l: Lang, k: BoKind): Out => ({ text: k === "offer"
  ? T(l, "📢 ఏం ఇస్తారు / అమ్ముతారు? ఒక్క message లో: ఏమిటి, ఎంత, ఏ ఊరు.\n(ఉదా: పత్తి విత్తనాలు 10 క్వింటాళ్లు, కరీంనగర్)\n\nVoice లో లేదా రాసి పంపండి. నంబర్ రాయకండి, మేమే పంపుతాం.",
    "📢 What do you offer or sell? In one message: what, how much, which place.\n(e.g. Cotton seeds 10 quintals, Karimnagar)\n\nSend by voice or text. Don't write your number; we share it safely.")
  : T(l, "🔎 మీకు ఏం కావాలి? ఒక్క message లో: ఏమిటి, ఎంత, ఏ ఊరు.\n(ఉదా: హోటల్ కి రోజూ 50 లీటర్ల పాలు, కరీంనగర్)\n\nVoice లో లేదా రాసి పంపండి. నంబర్ రాయకండి, మేమే పంపుతాం.",
    "🔎 What do you need? In one message: what, how much, which place.\n(e.g. 50 litres of milk daily for a hotel, Karimnagar)\n\nSend by voice or text. Don't write your number; we share it safely.") });
const refused = (l: Lang, why: string): Out => ({ text: why === "medicine"
  ? T(l, "🙏 మందుల వ్యాపారం WhatsApp లో చేయలేము. వేరే ఏదైనా రాయండి.", "🙏 Medicine trade can't be done on WhatsApp. Please write something else.")
  : why === "phone" || why === "link"
  ? T(l, "🙏 నంబర్ / link రాయకండి. ఆసక్తి ఉన్నవారికి మేమే నంబర్ పంపుతాం. మళ్ళీ రాయండి.", "🙏 Please don't write a number or link. We share numbers safely. Write it again.")
  : T(l, "🙏 ఒక్క చిన్న వాక్యంలో రాయండి (4 నుండి 200 అక్షరాలు).", "🙏 Write it in one short line (4 to 200 letters).") });

export function boardOut(l: Lang, rows: BoPost[]): Out {
  if (!rows.length) return { text: T(l, "💡 ఇంకా అవకాశాలు ఏవీ లేవు. మొదటిది మీదే కావచ్చు!", "💡 No posts yet. Yours could be the first!"), buttons: boMenu(l).buttons!.slice(0, 2) };
  return { text: T(l, `💡 తాజా అవకాశాలు (${rows.length})\n📢 = ఇస్తున్నారు · 🔎 = కావాలి`, `💡 Latest posts (${rows.length})\n📢 = offering · 🔎 = needed`),
    list: { button: T(l, "చూడండి", "See"), rows: [
      ...rows.slice(0, 9).map((r) => ({ id: `BO_V:${r.id}`, title: `${ICON[r.kind]} ${r.text}`.slice(0, 24),
        description: [r.text.length > 21 ? r.text.slice(21, 60) : null, r.village].filter(Boolean).join(" · ").slice(0, 72) || " " })),
      { id: BO.mine, title: T(l, "📋 నా పోస్టులు", "📋 My posts") }] } };
}

/** undefined = not ours. */
export async function handleBizOpp(m: Inbound, l: Lang, ops: BoOps): Promise<Out[] | undefined> {
  const t = (m.text ?? "").trim().replace(/[.!।]+$/u, "");
  const n = m.from;
  let o: RegExpExecArray | null;
  if (t === BO.start || BO_WORDS.test(t)) return [boMenu(l)];
  if ((o = KIND_TAP.exec(t))) {
    const r = await ops.start(n, o[1] as BoKind, m.name ?? null);
    if (!r.ok) return [{ text: T(l, "🙏 మీవి ఇప్పటికే 3 పోస్టులు ఉన్నాయి. 'నా పోస్టులు' లో ఒకటి మూసి మళ్ళీ రాయండి.", "🙏 You already have 3 open posts. Close one in 'My posts' first.") }];
    return [askText(l, o[1] as BoKind)];
  }
  if (t === BO.see) return [boardOut(l, await ops.list(n))];
  if (t === BO.mine) {
    const mine = await ops.mine(n);
    if (!mine.length) return [{ text: T(l, "📋 మీ పోస్టులు ఏవీ లేవు.", "📋 You have no open posts."), buttons: boMenu(l).buttons!.slice(0, 2) }];
    return [{ text: T(l, "📋 మీ పోస్టులు (30 రోజులు ఉంటాయి). మూసేయాలంటే నొక్కండి.", "📋 Your posts (they stay 30 days). Tap one to close it."),
      list: { button: T(l, "మూసేయి", "Close"), rows: mine.slice(0, 10).map((r) => ({ id: `BO_X:${r.id}`, title: `✖ ${r.text}`.slice(0, 24), description: ICON[r.kind] + " " + T(l, KIND_NAME[r.kind][0], KIND_NAME[r.kind][1]) })) } }];
  }
  if ((o = CLOSE_TAP.exec(t))) {
    const r = await ops.close(o[1], n);
    return [{ text: r.ok ? T(l, "✅ మూసేశాము.", "✅ Closed.") : T(l, "🙏 ఇది ఇప్పుడు కుదరదు.", "🙏 This can't be done now.") }];
  }
  if ((o = VIEW_TAP.exec(t))) {
    const v = await ops.view(o[1]);
    if (!v.ok || !v.kind) return [{ text: T(l, "🙏 ఈ అవకాశం ఇప్పుడు లేదు.", "🙏 This post is no longer open.") }];
    return [{ text: `${ICON[v.kind]} ${T(l, KIND_NAME[v.kind][0], KIND_NAME[v.kind][1])}\n\n${v.text}\n👤 ${v.name ?? "—"}${v.village ? `\n📍 ${v.village}` : ""}\n\n${T(l, SAFE, SAFE_EN)}`,
      buttons: [{ id: `BO_I:${o[1]}`, title: T(l, "✋ ఆసక్తి ఉంది", "✋ Interested") }] }];
  }
  if ((o = INT_TAP.exec(t))) {
    const r = await ops.interest(o[1], n, m.name ?? null);
    if (!r.ok) return [{ text: r.reason === "own" ? T(l, "ఇది మీ పోస్టే 🙂", "This is your own post 🙂") : T(l, "🙏 ఈ అవకాశం ఇప్పుడు లేదు.", "🙏 This post is no longer open.") }];
    const who = m.name ?? T(l, "ఒకరు", "Someone");
    return [{ text: T(l, "✅ పోస్ట్ చేసినవారికి చెప్పాము. వారు ఒప్పుకుంటే నంబర్ పంపుతాము.", "✅ We told the person who posted. If they agree, we'll send the number.") },
      { to: r.owner!, text: T(l, `✋ ${who} మీ పోస్ట్ మీద ఆసక్తి చూపారు:\n"${r.text}"`, `✋ ${who} is interested in your post:\n"${r.text}"`),
        buttons: [{ id: `BO_G:${r.interest}`, title: T(l, "📞 నంబర్ ఇవ్వండి", "📞 Share numbers") }] }];
  }
  if ((o = SHARE_TAP.exec(t))) {
    const r = await ops.share(o[1], n);
    if (!r.ok) return [{ text: T(l, "🙏 ఇది ఇప్పుడు కుదరదు.", "🙏 This can't be done now.") }];
    return [{ text: T(l, `📞 ${r.name ?? "ఆసక్తి ఉన్నవారు"}: +${r.other}\nనేరుగా మాట్లాడండి. ${SAFE}`, `📞 ${r.name ?? "Interested person"}: +${r.other}\nTalk directly. ${SAFE_EN}`) },
      { to: r.other!, text: T(l, `📞 "${r.text}" పోస్ట్ చేసినవారి నంబర్: +${r.owner}\nనేరుగా మాట్లాడండి. ${SAFE}`, `📞 Number of the person who posted "${r.text}": +${r.owner}\nTalk directly. ${SAFE_EN}`) }];
  }
  // A waiting post: the next message is its text.
  if (!t || /^(hi+|hello|menu|0|నమస్తే|హాయ్|హలో)$/iu.test(t) || /^[A-Z]{2,3}_/.test(t) || t.startsWith("hm.")) return undefined;
  const d = await ops.draft(n);
  if (!d.kind) return undefined;
  const why = postProblem(t);
  if (why) return [refused(l, why)];
  const r = await ops.publish(n, t, placeOf(t));
  if (!r.ok) return [refused(l, r.reason ?? "short")];
  return [{ text: T(l, `✅ మీ ${ICON[d.kind]} పోస్ట్ అందరికీ కనిపిస్తుంది (30 రోజులు). ఎవరైనా ఆసక్తి చూపితే ఇక్కడికే message వస్తుంది.`,
    `✅ Your ${ICON[d.kind]} post is now visible to everyone (30 days). If someone is interested, a message comes here.`),
    buttons: [{ id: BO.see, title: T(l, "👀 అవకాశాలు చూడు", "👀 See posts") }, { id: BO.mine, title: T(l, "📋 నా పోస్టులు", "📋 My posts") }] }];
}
