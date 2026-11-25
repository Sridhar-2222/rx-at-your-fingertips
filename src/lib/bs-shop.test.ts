import { expect, test } from "bun:test";
import { cleanWord, looksLikeMedicine, rupees, rupeesToPaise, template, TEMPLATES, validWord, errorText } from "./bs-shop";

test("bs-shop templates and helpers", () => {
  expect(template("matching").sections[0]!.en).toBe("Blouse pieces");
  expect(template("nope").kind).toBe("other");
  for (const t of TEMPLATES) expect(t.sections.length > 0 && t.name.te.length > 0).toBe(true);
  expect(looksLikeMedicine("Dolo 650 tablet")).toBe(true);
  expect(looksLikeMedicine("జ్వరం మాత్ర")).toBe(true);
  expect(looksLikeMedicine("Red silk blouse piece", "Silk")).toBe(false);
  expect(cleanWord(" lak-shmi 1 ")).toBe("LAKSHMI1");
  expect(validWord("AB")).toBe(false);
  expect(validWord("LAKSHMI")).toBe(true);
  expect(rupeesToPaise("4,800")).toBe(480000);
  expect(rupeesToPaise("₹ 99.5")).toBe(9950);
  expect(rupeesToPaise("")).toBeNull();
  expect(Number.isNaN(rupeesToPaise("abc"))).toBe(true);
  expect(rupees(480000)).toBe("₹4,800");
  expect(errorText("ERROR: medicine_not_allowed", false)).toContain("Medicines");
});

import { parseCustomerSpeech, parseProductSpeech } from "./bs-shop";
test("bs-shop voice parsing", () => {
  expect(parseProductSpeech("red silk blouse piece 350 rupees")).toEqual({ name: "red silk blouse piece", price: "350" });
  expect(parseProductSpeech("Pochampally silk 4,800")).toEqual({ name: "Pochampally silk", price: "4800" });
  expect(parseProductSpeech("cotton fall")).toEqual({ name: "cotton fall", price: "" });
  expect(parseCustomerSpeech("Sridhar 55 Karimnagar 98765 43210")).toEqual({ name: "Sridhar", age: "55", place: "Karimnagar", phone: "9876543210" });
  expect(parseCustomerSpeech("Rajitha Reddy, 42 years, Huzurabad, phone 9123456789")).toEqual({ name: "Rajitha Reddy", age: "42", place: "Huzurabad", phone: "9123456789" });
  expect(parseCustomerSpeech("Lakshmi").name).toBe("Lakshmi");
});
