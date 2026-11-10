import { describe, expect, test } from "bun:test";
import { bestAction, matchShop, spokenQty, understand } from "./say-it";

const SHOPS = [
  { business_id: "a", shop_name: "Sai Medicals" },
  { business_id: "b", shop_name: "Sri Venkateswara Pharmacy" },
];

describe("say it: patients", () => {
  test("send prescription to a named shop", () => {
    expect(understand("Send my prescription to Sai Medicals", "patient", SHOPS)).toEqual({
      t: "send_rx",
      shop: SHOPS[0]!,
    });
    expect(understand("prescription venkateswara ki pampu", "patient", SHOPS)).toEqual({
      t: "send_rx",
      shop: SHOPS[1]!,
    });
    expect(understand("నా ప్రిస్క్రిప్షన్ పంపు", "patient", SHOPS)).toEqual({
      t: "send_rx",
      shop: null,
    });
  });
  test("one shop joined: it is used even when not named", () => {
    expect(understand("share prescription", "patient", [SHOPS[0]!])).toEqual({
      t: "send_rx",
      shop: SHOPS[0]!,
    });
  });
  test("order with quantities and shop", () => {
    expect(
      understand("Order Dolo 650 two strips and Pan 40 from Sai Medicals", "patient", SHOPS),
    ).toEqual({
      t: "order",
      shop: SHOPS[0]!,
      items: [
        { name: "dolo 650", qty: 2 },
        { name: "pan 40", qty: 1 },
      ],
    });
  });
  test("emergency, near me and join code", () => {
    expect(understand("ambulance please", "patient")).toEqual({ t: "emergency" });
    expect(understand("lab near me", "patient")).toEqual({ t: "near", place: "lab" });
    expect(understand("దగ్గరలో ఆసుపత్రి", "patient")).toEqual({ t: "near", place: "hospital" });
    expect(understand("join UETJ 9F6X", "patient")).toEqual({ t: "join", code: "UETJ9F6X" });
  });
  test("anything else is looked up", () => {
    expect(understand("what is the use of metformin", "patient")).toEqual({
      t: "ask",
      text: "what is the use of metformin",
      to: "gemini",
    });
  });
});

describe("say it: businesses open their own pages", () => {
  test("chemist says a job name", () => {
    expect(bestAction("gst invoice", "chemist")?.to).toBe("/gst-invoice");
    expect(bestAction("shortage list", "chemist")?.to).toBe("/shortages");
    expect(understand("open profit and gst", "chemist")).toMatchObject({
      t: "open",
      to: "/gst-books",
    });
  });
  test("businesses never get patient actions", () => {
    expect(understand("order dolo 650 2", "chemist").t).not.toBe("order");
  });
});

describe("helpers", () => {
  test("spoken quantities", () => {
    expect(spokenQty("dolo 650 2 strips")).toBe("dolo 650 x2");
    expect(spokenQty("crocin మూడు")).toBe("crocin x3");
    expect(spokenQty("pan 40")).toBe("pan 40");
  });
  test("shop matching ignores common words and ties", () => {
    expect(matchShop("the medical shop", SHOPS)).toBeNull();
    expect(matchShop("sai", SHOPS)).toEqual(SHOPS[0]!);
  });
});

import { justdialUrl } from "./say-it";
test("Justdial links use the town and the search words", () => {
  expect(justdialUrl("hospitals", "Karimnagar")).toBe(
    "https://www.justdial.com/Karimnagar/Hospitals",
  );
  expect(justdialUrl("blood bank", "warangal")).toBe(
    "https://www.justdial.com/Warangal/Blood-Bank",
  );
  expect(justdialUrl("", "")).toBe("https://www.justdial.com/Karimnagar");
});

describe("master search: each question goes to the right site", () => {
  test("addresses and phone numbers → Justdial", () => {
    expect(understand("Sai Medicals address", "patient")).toMatchObject({
      t: "ask",
      to: "justdial",
    });
    expect(understand("apollo hospital phone number", "patient")).toMatchObject({
      t: "ask",
      to: "justdial",
    });
    expect(understand("సాయి మెడికల్స్ చిరునామా", "patient")).toMatchObject({
      t: "ask",
      to: "justdial",
    });
  });
  test("medicine questions → Gemini", () => {
    expect(understand("Dolo 650 side effects", "patient")).toMatchObject({
      t: "ask",
      to: "gemini",
    });
    expect(understand("pantoprazole 40 mg", "patient")).toMatchObject({ t: "ask", to: "gemini" });
    expect(understand("azithromycin brand names", "chemist")).toMatchObject({
      t: "ask",
      to: "gemini",
    });
    expect(understand("Dolo 650 ఉపయోగాలు", "patient")).toMatchObject({ t: "ask", to: "gemini" });
  });
  test("anything else → Google; a button name still opens its page", () => {
    expect(understand("weather tomorrow", "patient")).toMatchObject({ t: "ask", to: "google" });
    expect(understand("medicines", "patient")).toMatchObject({ t: "open" });
  });
});
test("Gemini link is Google's AI answer page", async () => {
  const { geminiUrl } = await import("./say-it");
  expect(geminiUrl("dolo 650 uses")).toBe(
    "https://www.google.com/search?udm=50&q=dolo%20650%20uses",
  );
});
test("Justdial looks up the name, not the word 'address'", async () => {
  const { addressSubject } = await import("./say-it");
  expect(addressSubject("Sai Medicals address")).toBe("Sai Medicals");
  expect(addressSubject("phone number of Apollo hospital")).toBe("Apollo hospital");
  expect(addressSubject("where is Prathima hospital")).toBe("Prathima hospital");
  expect(addressSubject("సాయి మెడికల్స్ చిరునామా")).toBe("సాయి మెడికల్స్");
});

test("diet questions open the Diet plan with the condition picked", () => {
  expect(understand("diet for diabetes", "patient")).toEqual({ t: "diet", condition: "diabetes" });
  expect(understand("షుగర్ ఉన్నవారికి ఆహారం", "visitor")).toEqual({
    t: "diet",
    condition: "diabetes",
  });
  expect(understand("what to eat in typhoid", "clinic")).toEqual({ t: "diet", condition: "fever" });
  expect(understand("healthy food ideas", "patient")).toEqual({ t: "diet", condition: null });
});

test("spoken slice names retain their page intent instead of becoming a web lookup", () => {
  expect(understand("please open update hospital details", "hospital")).toMatchObject({
    t: "open", to: "/doctors", search: { edit: "hospital" },
  });
  expect(understand("ఆసుపత్రి వివరాలు మార్చండి", "hospital")).toMatchObject({
    t: "open", to: "/doctors", search: { edit: "hospital" },
  });
  expect(understand("open complete a lab test", "hospital")).toMatchObject({
    t: "open", to: "/hospital-desk", search: { tab: "lab" },
  });
  expect(understand("Order my medicines", "patient")).toMatchObject({ t: "open", to: "/my-shops" });
  expect(understand("please open collect my dues", "distributor")).toMatchObject({
    t: "open", to: "/orders", search: { task: "dues" },
  });
});

test("unknown requests remain search proposals; no guessed app destination", () => {
  expect(understand("purple elephant dancing", "hospital")).toEqual({
    t: "ask", text: "purple elephant dancing", to: "google",
  });
});

test("the spoken examples on each business home open that role's real tasks in both languages", async () => {
  const { ROLE_VOICE_EXAMPLES, sayHint } = await import("./say-it");
  for (const [kind, examples] of Object.entries(ROLE_VOICE_EXAMPLES)) {
    for (const example of examples) {
      for (const phrase of [example.en, example.te]) {
        expect(understand(phrase, kind).t).toBe("open");
      }
    }
    expect(sayHint(kind).te).toMatch(/[ఀ-౿]/);
  }
});
