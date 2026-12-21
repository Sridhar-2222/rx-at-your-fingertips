// v130 (owner, 13 Dec 2026: "keep one role for each prompt to chatbot by user"): ONE table that says which role owns a
// typed or spoken word. Before v130 the same word was claimed by several modules (e.g. "jobs" by entry, jobs, jobzone,
// wajobs and the work menu), so the reply depended on the order of a long chain and every message walked that chain.
//
// Rules:
// - A word in this table goes to exactly one role row id; the handler's fast path for that row answers and nothing else runs.
// - Words are whole-message matches only (after trimming end punctuation). A sentence that merely contains the word is
//   NOT taken here, so a person inside a waiting step (name, place, item photo …) is never pulled out by a long reply.
// - Words not in the table keep the old behaviour (the existing chain), so nothing working is removed.
// - Every row id here already exists in homemenu.ts and is answered by a fast path in handler.ts.

export type RoleRoute = {
  /** The role row id (homemenu.ts) that owns these words. */
  id: string;
  /** Plain name, for the register and tests. */
  role: string;
  words: RegExp;
};

export const ROLE_ROUTES: readonly RoleRoute[] = [
  // Daily-wage work (pani): the person wants work. "work" was also the old Fingertip Work card word; the work menu wins.
  { id: "hm.r.worker", role: "worker (daily work)", words: /^(work|పని|pani|kaam|काम)$/iu },
  // Qualified / professional jobs: the jobs list. Before v130 five modules answered these words.
  { id: "hm.r.job", role: "job seeker (jobs list)", words: /^(jobs?|ఉద్యోగాలు|ఉద్యోగం|జాబ్స్|జాబ్|naukri|udyogam|नौकरी|जॉब|जॉब्स)$/iu },
  // Someone who wants a worker for a task (need.ts) — not a job post.
  { id: "hm.r.needworker", role: "needs a worker", words: /^(need (a )?worker|worker (kavali|kaavali)|పనివాడు కావాలి|పనివాళ్ళు కావాలి|मज़दूर चाहिए|मजदूर चाहिए)$/iu },
  // Employer posting a job. "i am hiring" used to be claimed by need.ts and wajobs.ts at once.
  { id: "hm.r.employer", role: "employer (post a job)", words: /^(i am hiring|i'm hiring|hiring|employer|post (a )?job|job post|ఉద్యోగం ఇస్తాను)$/iu },
  // Emergency numbers: a fixed reply, no database. 108 / ambulance used to reach the old front desk and care.ts.
  { id: "hm.sos", role: "emergency", words: /^(108|sos|emergency|ambulance|అంబులెన్స్|ఎమర్జెన్సీ|अत्यावश्यक|एम्बुलेंस)$/iu },
  // Business owner door. "business" used to be front-desk option 6 as well.
  { id: "hm.r.business", role: "business", words: /^(business|బిజినెస్|వ్యాపారం|बिज़नेस|व्यापार)$/iu },
  // Business opportunities board.
  { id: "hm.r.bizopp", role: "business opportunities", words: /^(business opportunities|biz opp|అవకాశాలు|వ్యాపార అవకాశాలు)$/iu },
];

/** The one role row id that owns this whole message, or null (then the old chain answers as before). */
export function routeOf(text: string | undefined | null): string | null {
  const t = (text ?? "").trim().replace(/[.!?।]+$/u, "").replace(/\s+/g, " ");
  if (!t || t.length > 40) return null;
  for (const r of ROLE_ROUTES) if (r.words.test(t)) return r.id;
  return null;
}

/** For tests and the register: every word pattern must belong to one role only. Returns the clashing pairs. */
export function routeClashes(samples: readonly string[]): { word: string; ids: string[] }[] {
  const out: { word: string; ids: string[] }[] = [];
  for (const w of samples) {
    const ids = ROLE_ROUTES.filter((r) => r.words.test(w)).map((r) => r.id);
    if (ids.length > 1) out.push({ word: w, ids });
  }
  return out;
}
