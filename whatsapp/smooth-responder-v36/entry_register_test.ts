// Owner MASTER INSTRUCTION (14 Dec 2026, item 8): every application has clearly defined, non-conflicting bot keywords.
// Each sample word below must be claimed by exactly ONE application entry. Register: docs/launch/BOT-APP-ENTRY-REGISTER.md.
import { assertEquals } from "jsr:@std/assert@1";
import { routeOf } from "./router.ts";
import { pharmaWord } from "./pharma.ts";
import { isRxDeskWord } from "./chemai.ts";
import { APP_WORDS } from "./healthjobs.ts";
import { AUTO_WORDS, CHEMIST_DESK_WORD, CHEMIST_MENU_WORD } from "./homemenu.ts";
import { JOB_WORDS } from "./pani.ts";
import { ENTRY as TEMPLE_ENTRY } from "./temple.ts";

const ENTRIES: Record<string, (w: string) => boolean> = {
  "Bharose Pharma": (w) => CHEMIST_MENU_WORD.test(w) || pharmaWord(w) !== null,
  "Rx Desk": (w) => CHEMIST_DESK_WORD.test(w) || isRxDeskWord(w),
  "Bharose Health Jobs": (w) => APP_WORDS.test(w),
  "Auto": (w) => AUTO_WORDS.test(w),
  "Daily work": (w) => JOB_WORDS.test(w),
  "Role route": (w) => routeOf(w) !== null,
  "Temple": (w) => TEMPLE_ENTRY.test(w),
};

const SAMPLES: Record<string, string[]> = {
  "Bharose Pharma": ["CHEMIST", "chemist", "pharmacy", "medical shop", "కెమిస్ట్", "మెడికల్ షాప్", "STOCK", "స్టాక్", "BILLING", "బిల్లింగ్"],
  "Rx Desk": ["RX", "rx desk", "RXDESK"],
  "Bharose Health Jobs": ["BHAROSE HEALTH JOBS", "bharose jobs", "భరోసే హెల్త్ జాబ్స్", "hcjobs"],
  "Auto": ["AUTO", "ఆటో"],
  "Daily work": ["పని కావాలి"],
  "Role route": ["jobs", "hiring", "108", "business"],
  "Temple": ["TEMPLE", "గుడి", "darshan"],
};

Deno.test("every app entry word belongs to exactly one application", () => {
  const clashes: string[] = [];
  for (const [owner, words] of Object.entries(SAMPLES)) {
    for (const w of words) {
      const claimed = Object.entries(ENTRIES).filter(([, f]) => f(w)).map(([n]) => n);
      if (claimed.length !== 1 || claimed[0] !== owner) clashes.push(`${w}: expected ${owner}, got ${claimed.join(" + ") || "none"}`);
    }
  }
  assertEquals(clashes, []);
});
