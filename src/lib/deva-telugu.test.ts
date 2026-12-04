import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { devaToTelugu } from "./deva-telugu";

describe("devaToTelugu", () => {
  test("Gita 1.1 reads the same in Telugu letters", () => {
    expect(devaToTelugu("धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः।").text).toBe(
      "ధర్మక్షేత్రే కురుక్షేత్రే సమవేతా యుయుత్సవః।",
    );
    expect(devaToTelugu("मामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय").text).toBe(
      "మామకాః పాణ్డవాశ్చైవ కిమకుర్వత సఞ్జయ",
    );
  });
  test("Gita 2.47, vowels, conjuncts and avagraha", () => {
    expect(devaToTelugu("कर्मण्येवाधिकारस्ते मा फलेषु कदाचन").text).toBe(
      "కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన",
    );
    expect(devaToTelugu("सङ्गोऽस्त्वकर्मणि").text).toBe("సఙ్గోఽస్త్వకర్మణి");
  });
  test("om, digits, other text", () => {
    expect(devaToTelugu("ॐ तत्सत् १८ abc 2.47").text).toBe("ఓం తత్సత్ ౧౮ abc 2.47");
  });
  test("letters with no Telugu twin are kept and named, never guessed", () => {
    const r = devaToTelugu("\u0929");
    expect(r.unmapped).toEqual(["\u0929"]);
    expect(r.text).toBe("\u0929");
  });
  test("all 701 pilot verses convert with nothing left in Devanagari except dandas", () => {
    const verses = JSON.parse(readFileSync("supabase/library/gita/verses.json", "utf8")) as [
      string,
      string,
    ][];
    expect(verses.length).toBe(701);
    let dropped = 0;
    for (const [ref, t] of verses) {
      const r = devaToTelugu(t);
      dropped += r.dropped;
      if (r.unmapped.length) throw new Error(`${ref}: ${r.unmapped.join(" ")}`);
      expect(/[ऀ-ॣ०-ॿ]/.test(r.text)).toBe(false);
    }
    expect(dropped).toBeLessThan(10);
  });
});
