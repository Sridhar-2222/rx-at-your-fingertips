// Synthetic OCR results used by tests and the fixture adapter. Invented text only: no real patient,
// prescriber, shop or invoice. Confidence values are chosen to exercise the unreadable paths.
import type { OcrAdapter, OcrResult } from "@/lib/rx-reading";

export const FIXTURE_PRESCRIPTION: OcrResult = {
  provider: "fixture",
  lines: [
    {
      text: "1. Tab Dolo 650mg 1-0-1 x 5 days",
      confidence: 0.96,
      page: 1,
      words: [
        { text: "Tab", confidence: 0.99 },
        { text: "Dolo", confidence: 0.97 },
        { text: "650mg", confidence: 0.95 },
        { text: "1-0-1", confidence: 0.96 },
        { text: "x", confidence: 0.9 },
        { text: "5", confidence: 0.95 },
        { text: "days", confidence: 0.95 },
      ],
    },
    // Strength smudged: must come out empty and flagged, never guessed.
    {
      text: "2. Cap Amoxyclav 625 mg BD 7d",
      confidence: 0.9,
      page: 1,
      words: [
        { text: "Cap", confidence: 0.98 },
        { text: "Amoxyclav", confidence: 0.93 },
        { text: "625", confidence: 0.41 },
        { text: "mg", confidence: 0.5 },
        { text: "BD", confidence: 0.92 },
        { text: "7d", confidence: 0.9 },
      ],
    },
    // Whole line unclear (handwriting): only raw text survives.
    { text: "3. Syp ?scor?l 5ml TDS", confidence: 0.52, page: 1 },
  ],
};

export const FIXTURE_INVOICE: OcrResult = {
  provider: "fixture",
  lines: [
    { text: "10 2 TEST DOLO 650 TAB 1x15 DL4521 02/28 33.60 24.10", confidence: 0.94, page: 1 },
    { text: "5 TEST AZEE 500 TAB 1x5 AZ77B 11/2027 120.00 88.50", confidence: 0.92, page: 1 },
    { text: "3 T?ST P?N 40 ?? 0?/2? ??.?0", confidence: 0.48, page: 1 },
  ],
};

/** Adapter for tests and demos only. It never sends anything anywhere. */
export function fixtureOcr(result: OcrResult): OcrAdapter {
  return {
    id: "fixture",
    enabled: true,
    reason: "",
    async read() {
      return result;
    },
  };
}
