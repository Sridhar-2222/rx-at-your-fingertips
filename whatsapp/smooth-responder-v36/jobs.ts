// v20 (owner, 27 Nov 2026): jobs pages and Bharose AI Store through the bot. "They will get into the bot number first,
// then they'll finish the job. Both of them are provided a vault."
// JOBS / JOB / ఉద్యోగం → the active pages (numbered words). A page word → that page: open jobs, two links
// (want a job / hiring) that open the page's Join card, and the Vault note. VAULT → what Bharose AI Store is + link.
// Pull only: the bot answers people who wrote first. No medicines (Rule 00): jobs and the person's own papers only.
import type { Inbound, Lang } from "./bot.ts";

export type JobPage = { word: string; name: string; name_te: string | null; area: string | null; open_posts: number };
export type JobsOps = {
  page(word: string): Promise<JobPage | null>;
  pages(): Promise<JobPage[]>;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const JOBS = /^(jobs?|ఉద్యోగం|ఉద్యోగాలు|ఉద్యోగాలు కావాలి|naukri|नौकरी)$/i;
// v34: the Vault is now called Bharose AI Store; the old words still work. (Bare STORE stays the front desk "business".)
const VAULT = /^(vault|వాల్ట్|ఫైల్ బ్యాంక్|ఫైల్ బ్యాంకు|నా ఫైల్ బ్యాంక్|file bank|filebank|my file bank|my vault|my[ _]store|bharose store|bharose ai store|నా స్టోర్|నా భరోసే స్టోర్|భరోసే స్టోర్|భరోసే AI స్టోర్)$/i;
/** A message that could be a page word: one word, 3–12 letters/digits, not only digits. */
export const maybePageWord = (s: string) => /^[A-Za-z0-9]{3,12}$/.test(s.trim()) && !/^\d+$/.test(s.trim());
const nameOf = (p: JobPage, l: Lang) => (l === "te" && p.name_te) || p.name;

export function pageText(p: JobPage, l: Lang, appUrl: string): string {
  void appUrl; // v36: jobs pages are not shown; the chat does the work (JOBS, POST JOB)
  const head = `💼 *${nameOf(p, l)}*${p.area ? ` · ${p.area}` : ""}`;
  return [
    head,
    T(l, `తెరిచిన ఉద్యోగాలు: ${p.open_posts}`, `Open jobs: ${p.open_posts}`),
    "",
    T(l, "🙋 ఉద్యోగం కావాలి: JOBS పంపండి", "🙋 I want a job: send JOBS"),
    T(l, "🏢 ఉద్యోగం ఇస్తాను: POST JOB పంపండి", "🏢 I am hiring: send POST JOB"),
    "",
    T(l, `🔐 చేరగానే మీకు ఉచిత *భరోసే స్టోర్* కూడా వస్తుంది — మీ రెజ్యూమ్, సర్టిఫికెట్లు, పత్రాలు ఒకే చోట.`,
      `🔐 Joining also gives you a free *Bharose Store* — your resume, certificates and papers in one place.`),
    T(l, `ఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`, `Forward this message to friends.`),
  ].join("\n");
}

export function listText(ps: JobPage[], l: Lang, appUrl: string): string {
  if (ps.length === 0) return T(l, "ఇప్పుడు ఉద్యోగ పేజీలు లేవు. త్వరలో వస్తాయి.", "No jobs pages yet. Coming soon.");
  if (ps.length === 1) return pageText(ps[0]!, l, appUrl);
  const lines = ps.map((p) => `• *${p.word}* — ${nameOf(p, l)}${p.area ? ` · ${p.area}` : ""} (${p.open_posts})`);
  return [T(l, "💼 ఉద్యోగ పేజీలు — పదం పంపండి:", "💼 Jobs pages — send the word:"), ...lines].join("\n");
}

export function vaultText(l: Lang, appUrl: string): string {
  void appUrl; // v36: everything in this chat
  return T(l,
    `🔐 *భరోసే స్టోర్ · Bharose Store* — మీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి.\nమీ పత్రాలు, బిల్లులు, లింకులు ఒకే చోట, మీకు మాత్రమే. ఉచితం.\nఫోటో లేదా PDF ఇక్కడే పంపండి; లింక్ ఫార్వర్డ్ చేయండి. చూడడానికి MY PAPERS.\nఈ సందేశాన్ని స్నేహితులకు ఫార్వర్డ్ చేయండి.`,
    `🔐 *Bharose Store* — keep your papers safe, get them when you need them.\nYour papers, bills and links in one place, private to you. Free.\nSend a photo or PDF right here; forward a link. MY PAPERS to see them.\nForward this message to friends.`);
}

/** undefined = not a jobs/vault message (the next handler looks at it). */
export async function handleJobs(m: Inbound, lang: Lang, appUrl: string, ops: JobsOps): Promise<string | undefined> {
  if (m.kind !== "text") return undefined;
  const text = (m.text || "").trim();
  if (JOBS.test(text)) return listText(await ops.pages(), lang, appUrl);
  if (VAULT.test(text)) return vaultText(lang, appUrl);
  if (!maybePageWord(text)) return undefined;
  const p = await ops.page(text.toUpperCase());
  return p ? pageText(p, lang, appUrl) : undefined;
}
