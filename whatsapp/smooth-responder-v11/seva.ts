// v11 (owner, 23 Nov 2026: "Everything through WhatsApp"; "build it ready on the test number"): Fingertip Seva in chat.
// Anyone (linked to the app or not) sends SEVA / JOIN / 8 → find people, join and list yourself, free today, my listings.
// Pure logic: every database call goes through SevaOps (handler.ts wires it to the seva_* functions with a key made
// from the WhatsApp number and the SEVA_WA_SECRET secret). Rule 00: Seva never carries medicines; the database refuses
// medicine words in own items, and nothing here mentions medicines.
import type { Inbound, Lang } from "./bot.ts";

export type SevaItem = { id: string; icon: string; en: string; te: string };
export type SevaKind = { id: string; icon: string; en: string; te: string; a_en: string; a_te: string; b_en: string; b_te: string; items: SevaItem[] };
export type Side = "a" | "b";
export type Person = { code: string; name: string; area: string | null; phone: string | null; free_today: boolean };
export type Listing = { kind: string; item: string; side: Side };
export type Me = { code: string; name: string; area: string | null; free_today: boolean };
export type Mode = "find" | "list";

/** Where the person is in the Seva chat (wa_pending action 'seva', 15 minutes). */
export type SevaState =
  | { step: "home" }
  | { step: "kind"; mode: Mode }
  | { step: "side"; mode: Mode; kind: string }
  | { step: "item"; mode: Mode; kind: string; side: Side }
  | { step: "name" }
  | { step: "area"; name: string }
  | { step: "mine"; tags: string[] };

export type SevaOps = {
  /** false until SEVA_WA_SECRET is set: finding still works, joining does not. */
  ready: boolean;
  /** This number's Seva step, and whether some other bot step (e.g. a Vault category) is waiting. */
  state(n: string): Promise<{ seva: SevaState | null; other: boolean }>;
  setState(n: string, s: SevaState): Promise<void>;
  clearState(n: string): Promise<void>;
  catalog(): Promise<SevaKind[]>;
  me(n: string): Promise<Me | null>;
  myListings(n: string): Promise<Listing[]>;
  join(n: string, name: string, area: string): Promise<string>;
  list(n: string, kind: string, item: string, side: Side, on: boolean): Promise<void>;
  addItem(n: string, kind: string, label: string, side: Side): Promise<string>;
  people(kind: string, item: string, side: Side): Promise<Person[]>;
  freeToday(n: string, on: boolean): Promise<void>;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const nm = (x: { en: string; te: string }, lang: Lang) => (lang === "te" ? x.te : x.en);
const sideName = (k: SevaKind, s: Side, lang: Lang) => (s === "a" ? (lang === "te" ? k.a_te : k.a_en) : (lang === "te" ? k.b_te : k.b_en));
const other = (s: Side): Side => (s === "a" ? "b" : "a");

/** Words that open Seva from anywhere. "8" only when nothing else is waiting (it is also a Vault category number). */
export function isSevaWord(text: string): boolean {
  return /^(seva|సేవ|सेवा|join|join seva|fingertip seva|🤝)$/i.test(text.trim());
}
const isFree = (s: string) => /^(free|free today|ఫ్రీ|ఖాళీ)$/i.test(s);
const isBusy = (s: string) => /^(busy|not free|బిజీ)$/i.test(s);
const isBack = (s: string) => /^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i.test(s);

export function cleanName(s: string): string | null {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length < 2 || t.length > 40 || /^\d+$/.test(t) || /https?:\/\//i.test(t)) return null;
  return t;
}
export function cleanArea(s: string): string | null {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length < 2 || t.length > 60 || /^\d+$/.test(t) || /https?:\/\//i.test(t)) return null;
  return t;
}
/** WhatsApp sends numbers without "+": 919876543210 → +919876543210 (the phone people call). */
export const phoneOf = (n: string) => `+${n}`;

export function homeText(lang: Lang, me: Me | null, ready: boolean): string {
  const head = T(lang, "🤝 ఫింగర్‌టిప్ సేవ – పని, సేవలు, అద్దె, రవాణా, సరుకులు", "🤝 Fingertip Seva – work, services, rent, transport, supplies");
  const who = me ? `\n${T(lang, "మీ కోడ్", "Your code")}: ${me.code}${me.free_today ? T(lang, " · 🟢 ఈరోజు ఫ్రీ", " · 🟢 free today") : ""}` : "";
  const lines = [
    T(lang, "1 – 🔎 ఎవరినైనా వెతకండి", "1 – 🔎 Find someone"),
    T(lang, "2 – ➕ నన్ను చేర్చండి (నేను చేస్తాను / నాకు కావాలి)", "2 – ➕ List me (I offer / I need)"),
  ];
  if (me) lines.push(
    T(lang, `3 – 🟢 ఈరోజు ఫ్రీ ${me.free_today ? "ఆపు" : "చేయి"}`, `3 – 🟢 Free today ${me.free_today ? "off" : "on"}`),
    T(lang, "4 – 👤 నా జాబితాలు", "4 – 👤 My listings"),
  );
  lines.push(T(lang, "0 – ప్రధాన మెనూ", "0 – Main menu"));
  const note = !ready ? `\n${T(lang, "(వాట్సాప్‌లో చేరడం త్వరలో.)", "(Joining on WhatsApp opens soon.)")}` : "";
  return `${head}${who}\n${lines.join("\n")}${note}`;
}

function kindsText(lang: Lang, kinds: SevaKind[], mode: Mode): string {
  const q = mode === "find" ? T(lang, "ఏది వెతుకుతున్నారు? సంఖ్య పంపండి:", "What are you looking for? Reply a number:") : T(lang, "దేనిలో చేరుతున్నారు? సంఖ్య పంపండి:", "Where do you want to be listed? Reply a number:");
  return `${q}\n${kinds.map((k, i) => `${i + 1} – ${k.icon} ${nm(k, lang)}`).join("\n")}\n${T(lang, "0 – ప్రధాన మెనూ", "0 – Main menu")}`;
}
function sideText(lang: Lang, k: SevaKind): string {
  return `${k.icon} ${nm(k, lang)} – ${T(lang, "మీరు ఎవరు?", "Which are you?")}\n1 – ${sideName(k, "a", lang)}\n2 – ${sideName(k, "b", lang)}`;
}
function itemsText(lang: Lang, k: SevaKind, mode: Mode): string {
  const own = mode === "list" ? `\n${T(lang, "లేదా జాబితాలో లేకపోతే పేరు టైప్ చేయండి (ఉదా: పెళ్లి వంట).", "Or type a name if it is not in the list (e.g. Wedding cook).")}` : "";
  return `${k.icon} ${nm(k, lang)} – ${T(lang, "సంఖ్య పంపండి:", "reply a number:")}\n${k.items.map((it, i) => `${i + 1} – ${it.icon} ${nm(it, lang)}`).join("\n")}${own}`;
}
const footer = (lang: Lang) => T(lang, "1 – మళ్ళీ వెతకండి · 2 – నన్ను చేర్చండి · 0 – మెనూ", "1 – Find again · 2 – List me · 0 – Menu");

export function peopleText(lang: Lang, k: SevaKind, it: SevaItem, showSide: Side, people: Person[], appUrl: string): string {
  const head = `${it.icon} ${nm(it, lang)} – ${sideName(k, showSide, lang)}`;
  if (!people.length) {
    return `${head}\n${T(lang, "ఇంకా ఎవరూ లేరు. తెలిసినవారికి ఈ నంబర్‌కు SEVA పంపమని చెప్పండి.", "Nobody yet. Tell people you know to send SEVA to this number.")}\n${footer(lang)}`;
  }
  const rows = people.map((p, i) => `${i + 1}. ${p.free_today ? "🟢 " : ""}${p.name}${p.area ? ` · ${p.area}` : ""} · ${p.code}${p.phone ? `\n   📞 ${p.phone}` : ""}`);
  const legend = people.some((p) => p.free_today) ? `\n${T(lang, "🟢 = ఈరోజు ఫ్రీ", "🟢 = free today")}` : "";
  return `${head}\n${rows.join("\n")}${legend}\n${T(lang, "అందరినీ చూడండి", "See everyone")}: ${appUrl}/seva\n${footer(lang)}`;
}

/** Replies to one message, or undefined when this is not for Seva (the other bot parts answer it). */
export async function handleSeva(m: Inbound, lang: Lang, appUrl: string, sv: SevaOps): Promise<string | undefined> {
  if (m.media) return undefined;
  const text = m.text.trim();
  const base = appUrl.replace(/\/$/, "");
  const { seva, other: otherWaiting } = await sv.state(m.from);

  const home = async () => {
    await sv.setState(m.from, { step: "home" });
    return homeText(lang, sv.ready ? await sv.me(m.from) : null, sv.ready);
  };
  const notReady = () => T(lang, `వాట్సాప్‌లో చేరడం త్వరలో. ఇప్పటికి ఇక్కడ చేరండి: ${base}/seva`, `Joining on WhatsApp opens soon. For now join here: ${base}/seva`);

  if (isSevaWord(text) || (text === "8" && !seva && !otherWaiting)) return home();
  if (sv.ready && (isFree(text) || isBusy(text))) return freeToday(isFree(text));
  if (!seva) return undefined;
  // Back to the main bot: menu words, links or forwarded messages (forward-to-save still works mid-Seva).
  if (isBack(text) || m.forwarded || /https?:\/\//i.test(text)) { await sv.clearState(m.from); return undefined; }

  const n = /^\d{1,2}$/.test(text) ? Number(text) : null;

  async function freeToday(on: boolean): Promise<string> {
    const me = await sv.me(m.from);
    if (!me) return T(lang, "ముందు చేరండి: SEVA పంపి 2 ఎంచుకోండి.", "Join first: send SEVA and choose 2.");
    try { await sv.freeToday(m.from, on); } catch (e) {
      if (String((e as Error).message).includes("no_listing")) return T(lang, "ముందు ఒక జాబితాలో చేరండి (2).", "List yourself for something first (2).");
      throw e;
    }
    await sv.setState(m.from, { step: "home" });
    return on
      ? T(lang, "🟢 ఈరోజు ఫ్రీగా చూపిస్తాం – అర్ధరాత్రి వరకు. వెతికేవారికి మీరు ముందు కనిపిస్తారు.", "🟢 You show as free today until midnight. People searching see you first.")
      : T(lang, "సరే, ఈరోజు ఫ్రీ ఆపాం.", "OK, free today is off.");
  }

  async function startList(): Promise<string> {
    if (!sv.ready) return notReady();
    const me = await sv.me(m.from);
    if (!me) {
      await sv.setState(m.from, { step: "name" });
      return T(lang,
        "చేరడం ఉచితం ✅\nమీ పేరు పంపండి (అందరికీ కనిపిస్తుంది).\nమీరు చేరిన దాన్ని వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది, వారు మీకు కాల్ చేయగలరు. వద్దంటే 0 పంపండి.",
        "Joining is free ✅\nSend your name (everyone will see it).\nPeople who search for what you list will see this WhatsApp number and can call you. Send 0 to stop.");
    }
    await sv.setState(m.from, { step: "kind", mode: "list" });
    return kindsText(lang, await sv.catalog(), "list");
  }

  switch (seva.step) {
    case "home": {
      if (n === null) { await sv.clearState(m.from); return undefined; }
      if (n === 1) { await sv.setState(m.from, { step: "kind", mode: "find" }); return kindsText(lang, await sv.catalog(), "find"); }
      if (n === 2) return startList();
      if (n === 3 && sv.ready) { const me = await sv.me(m.from); if (me) return freeToday(!me.free_today); }
      if (n === 4 && sv.ready) {
        const me = await sv.me(m.from);
        if (me) {
          const mine = await sv.myListings(m.from);
          const kinds = await sv.catalog();
          if (!mine.length) return T(lang, `మీ కోడ్ ${me.code}. ఇంకా ఏ జాబితాలోనూ లేరు. 2 పంపండి.`, `Your code ${me.code}. You are not listed anywhere yet. Send 2.`);
          const label = (l: Listing) => {
            const k = kinds.find((x) => x.id === l.kind); const it = k?.items.find((x) => x.id === l.item);
            return k ? `${it?.icon ?? k.icon} ${it ? nm(it, lang) : l.item} – ${sideName(k, l.side, lang)}` : l.item;
          };
          await sv.setState(m.from, { step: "mine", tags: mine.map((l) => `${l.kind}:${l.item}:${l.side}`) });
          return `👤 ${me.name}${me.area ? ` · ${me.area}` : ""} · ${me.code}\n${mine.map((l, i) => `${i + 1}. ${label(l)}`).join("\n")}\n${T(lang, "తీసివేయడానికి ఆ సంఖ్య పంపండి. 0 – మెనూ", "Send a number to remove that listing. 0 – Menu")}`;
        }
      }
      return home();
    }
    case "kind": {
      const kinds = await sv.catalog();
      const k = n ? kinds[n - 1] : undefined;
      if (!k) return kindsText(lang, kinds, seva.mode);
      await sv.setState(m.from, { step: "side", mode: seva.mode, kind: k.id });
      return sideText(lang, k);
    }
    case "side": {
      const k = (await sv.catalog()).find((x) => x.id === seva.kind);
      if (!k) return home();
      if (n !== 1 && n !== 2) return sideText(lang, k);
      const side: Side = n === 1 ? "a" : "b";
      await sv.setState(m.from, { step: "item", mode: seva.mode, kind: k.id, side });
      return itemsText(lang, k, seva.mode);
    }
    case "item": {
      const k = (await sv.catalog()).find((x) => x.id === seva.kind);
      if (!k) return home();
      const it = n ? k.items[n - 1] : undefined;
      if (seva.mode === "find") {
        if (!it) return itemsText(lang, k, "find");
        const show = other(seva.side);
        await sv.setState(m.from, { step: "home" });
        return peopleText(lang, k, it, show, await sv.people(k.id, it.id, show), base);
      }
      // List me: a number from the list, or a typed name for an own item.
            let label = it ? `${it.icon} ${nm(it, lang)}` : "";
      try {
        if (it) await sv.list(m.from, k.id, it.id, seva.side, true);
        else {
          if (n !== null || text.length < 2) return itemsText(lang, k, "list");
          await sv.addItem(m.from, k.id, text, seva.side);
          label = `✍️ ${text.replace(/\s+/g, " ").slice(0, 40)}`;
        }
      } catch (e) {
        const msg = String((e as Error).message);
        if (msg.includes("not_allowed")) return T(lang, "ఇది సేవలో చేర్చలేము (మందులు ఇక్కడ కాదు). వేరే పేరు పంపండి.", "That can't be listed on Seva (no medicines here). Send another name.");
        if (msg.includes("bad_label")) return T(lang, "పేరు 2 నుండి 40 అక్షరాలు ఉండాలి.", "The name must be 2 to 40 letters.");
        if (msg.includes("too_many")) { await sv.setState(m.from, { step: "home" }); return T(lang, "మీకు గరిష్ఠ జాబితాలు ఉన్నాయి. 4 పంపి పాతవి తీసివేయండి.", "You have the most listings allowed. Send 4 and remove old ones."); }
        throw e;
      }
      await sv.setState(m.from, { step: "home" });
      const me = await sv.me(m.from);
      return T(lang,
        `✅ చేర్చాం: ${label} – ${sideName(k, seva.side, lang)}\nమీ కోడ్ ${me?.code ?? ""}. వెతికేవారికి మీ వాట్సాప్ నంబర్ కనిపిస్తుంది.\n1 – వెతకండి · 2 – ఇంకా చేర్చండి · 3 – ఈరోజు ఫ్రీ · 0 – మెనూ`,
        `✅ Listed: ${label} – ${sideName(k, seva.side, lang)}\nYour code ${me?.code ?? ""}. People who search see your WhatsApp number.\n1 – Find · 2 – List more · 3 – Free today · 0 – Menu`);
    }
    case "name": {
      const name = cleanName(text);
      if (!name) return T(lang, "పేరు 2 నుండి 40 అక్షరాలు పంపండి. ఆపడానికి 0.", "Send a name of 2 to 40 letters. 0 to stop.");
      await sv.setState(m.from, { step: "area", name });
      return T(lang, `ధన్యవాదాలు ${name} 🙏\nమీ ఏరియా / ఊరు పేరు పంపండి (ఉదా: కోతిరాంపూర్).`, `Thanks ${name} 🙏\nSend your area / village (e.g. Kothirampur).`);
    }
    case "area": {
      const area = cleanArea(text);
      if (!area) return T(lang, "ఏరియా పేరు పంపండి (2 నుండి 60 అక్షరాలు).", "Send your area name (2 to 60 letters).");
      let code: string;
      try { code = await sv.join(m.from, seva.name, area); } catch (e) {
        if (String((e as Error).message).includes("busy")) return T(lang, "ఇప్పుడు చాలామంది చేరుతున్నారు. ఒక నిమిషం తర్వాత మళ్ళీ పంపండి.", "Many people are joining right now. Send it again in a minute.");
        throw e;
      }
      await sv.setState(m.from, { step: "kind", mode: "list" });
      return T(lang, `🎉 మీ సేవ కోడ్: ${code}\nఇప్పుడు మీరు ఏమి చేస్తారో / ఏమి కావాలో చేర్చండి.\n`, `🎉 Your Seva code: ${code}\nNow list what you offer or need.\n`) + kindsText(lang, await sv.catalog(), "list");
    }
    case "mine": {
      const tag = n ? seva.tags[n - 1] : undefined;
      if (!tag) return T(lang, "తీసివేయడానికి సంఖ్య పంపండి, లేదా 0.", "Send a number to remove, or 0.");
      const [kind, item, side] = tag.split(":") as [string, string, Side];
      await sv.list(m.from, kind, item, side, false);
      await sv.setState(m.from, { step: "home" });
      return T(lang, "తీసివేశాం ✅\n", "Removed ✅\n") + homeText(lang, await sv.me(m.from), sv.ready);
    }
  }
}
