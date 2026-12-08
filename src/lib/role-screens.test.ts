import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ROLES, THEMES, matchTile } from "./role-shell";
import { pageStays } from "./bot-only";
import { addPlace, addTrip, monthPay, paidInMonth, rupees, totals } from "./phone-books";
import { LOCAL_QUIZ, TELUGU_QUIZ, memoryDeck, parkedOk, quizRound, tttWinner } from "./games";
import { bookText, cleanPlace, journeyText } from "./passenger-screen";
import { draftProblem } from "./job-post";
import { jobMatches } from "./jobzone-screen";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const NEW_PAGES = ["/driver/location", "/driver/earnings", "/driver/trips", "/driver/family", "/driver/games", "/driver/help",
  "/passenger/share", "/passenger/places", "/passenger/location", "/passenger/help",
  "/jobzone/seeker", "/jobzone/jobs", "/jobzone/skills", "/jobzone/earnings", "/jobzone/games",
  "/jobzone/employer", "/jobzone/post", "/jobzone/staff", "/jobzone/attendance", "/jobzone/salary", "/circle/games", "/family/play"];

describe("role screens", () => {
  test("every role home and every new page exists and stays open in bot-only mode", () => {
    for (const r of ROLES) { const p = r.home.split("?")[0]!; expect(tree.includes(`'${p}'`)).toBe(true); expect(pageStays(p)).toBe(true); expect(THEMES[r.id]).toBeTruthy(); }
    for (const p of NEW_PAGES) { expect(tree.includes(`'${p}'`)).toBe(true); expect(pageStays(p)).toBe(true); }
  });
  test("a spoken name opens exactly one tile", () => {
    const tiles = [{ te: "నా సంపాదన", en: "My earnings" }, { te: "నా ట్రిప్పులు", en: "My trips" }, { te: "డ్రైవర్ సహాయం", en: "Driver help" }];
    expect(matchTile("నా సంపాదన", tiles)?.en).toBe("My earnings");
    expect(matchTile("open my trips", tiles)?.en).toBe("My trips");
    expect(matchTile("help", tiles)?.en).toBe("Driver help");
    expect(matchTile("నా", tiles)).toBeNull(); // ties → no guess
    expect(matchTile("biryani", tiles)).toBeNull();
  });
  test("tiles never point at a page that does not exist", () => {
    for (const f of ["components/driver/driver-screen.tsx", "routes/passenger.tsx", "routes/jobzone_.seeker.tsx", "routes/jobzone_.employer.tsx"]) {
      const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
      for (const m of src.matchAll(/href: "(\/[^"]+)"/g)) expect(tree.includes(`'${m[1]!.split("?")[0]}'`)).toBe(true);
    }
  });
});

describe("phone notebooks", () => {
  test("rupees", () => { expect(rupees("₹ 1,200")).toBe(1200); expect(rupees("350.6")).toBe(351); expect(rupees("abc")).toBeNull(); expect(rupees("0")).toBeNull(); expect(rupees("99999999")).toBeNull(); });
  test("totals by today / 7 days / month", () => {
    const t = totals([{ day: "2026-12-02", amount: 300 }, { day: "2026-11-29", amount: 200 }, { day: "2026-11-20", amount: 100 }, { day: "2026-12-05", amount: 999 }], "2026-12-02");
    expect(t).toEqual({ today: 300, week: 500, month: 300 });
  });
  test("trips newest first; places unique and capped", () => {
    const l = addTrip(addTrip([], "Bus stand"), "Hospital");
    expect(l[0]!.place).toBe("Hospital");
    let p: string[] = []; for (const x of ["a1", "B2", "b2", "c3"]) p = addPlace(p, x);
    expect(p).toEqual(["c3", "b2", "a1"]);
  });
  test("salary from attendance (half day = 0.5) minus what was paid", () => {
    const s = { id: "s1", name: "R", work: "", daily: 500 };
    const att = { "2026-12-01": { s1: "P" as const }, "2026-12-02": { s1: "H" as const }, "2026-11-30": { s1: "P" as const } };
    expect(monthPay(att, s, "2026-12")).toEqual({ days: 1.5, due: 750 });
    expect(paidInMonth([{ id: "x", staffId: "s1", day: "2026-12-02", amount: 300, note: "" }], "s1", "2026-12")).toBe(300);
  });
});

describe("games", () => {
  test("tic-tac-toe", () => {
    expect(tttWinner(["X", "X", "X", null, "O", "O", null, null, null])).toBe("X");
    expect(tttWinner(["X", "O", "X", "X", "O", "O", "O", "X", "X"])).toBe("draw");
    expect(tttWinner(Array(9).fill(null))).toBeNull();
  });
  test("memory deck has every symbol twice; quiz rounds have no repeats; answers are valid", () => {
    const d = memoryDeck(["a", "b", "c"]); expect(d.sort()).toEqual(["a", "a", "b", "b", "c", "c"]);
    const r = quizRound(TELUGU_QUIZ, 5); expect(new Set(r.map((q) => q.q)).size).toBe(5);
    for (const q of [...TELUGU_QUIZ, ...LOCAL_QUIZ]) { expect(q.options.length).toBe(3); expect([0, 1, 2]).toContain(q.answer); }
  });
  test("driver games only when parked, offline, not on a ride and not moving", () => {
    expect(parkedOk({ saidParked: true, online: false, onRide: false, speedMs: null })).toBe(true);
    expect(parkedOk({ saidParked: false, online: false, onRide: false, speedMs: 0 })).toBe(false);
    expect(parkedOk({ saidParked: true, online: true, onRide: false, speedMs: 0 })).toBe(false);
    expect(parkedOk({ saidParked: true, online: false, onRide: true, speedMs: 0 })).toBe(false);
    expect(parkedOk({ saidParked: true, online: false, onRide: false, speedMs: 5 })).toBe(false);
  });
});

describe("passenger and jobs", () => {
  test("booking text is the bot's own one-line shape", () => {
    const bot = readFileSync(new URL("../../whatsapp/smooth-responder-v36/autos.ts", import.meta.url), "utf8");
    expect(bot).toContain("(?:to|for|till)");
    expect(bookText("Bus stand")).toBe("auto to Bus stand");
    expect(cleanPlace("  call 98480 12345 https://x.y  ")).toBe("call");
    expect(cleanPlace("a")).toBeNull();
    expect(journeyText("Hospital", null)).toContain("Hospital");
    expect(journeyText(null, null)).not.toContain("Going to");
  });
  test("job post checks follow the chat's rules", () => {
    const ok = { role: "Helper", place: "Karimnagar", pay: "12000", details: "" };
    expect(draftProblem(ok)).toBeNull();
    expect(draftProblem({ ...ok, role: "" })).not.toBeNull();
    expect(draftProblem({ ...ok, details: "call 98480 12345" })).toContain("phone");
    expect(draftProblem({ ...ok, details: "registration fee 500" })).toContain("money");
    expect(draftProblem({ ...ok, details: "see www.x.com" })).toContain("links");
  });
  test("job filter", () => {
    const j = { code: "JB-1", title: "Delivery boy", place: "Karimnagar", pay: "", note: null };
    expect(jobMatches(j, [])).toBe(true); expect(jobMatches(j, ["delivery"])).toBe(true); expect(jobMatches(j, ["nurse"])).toBe(false);
  });
});

import { HALLS, LIFE_INSIDE, hallOf } from "./life";
describe("Life — Family Halls", () => {
  test("five halls; every tile opens an existing page; FingerTrips is inside Life", () => {
    expect(HALLS.map((h) => h.id)).toEqual(["children", "youngsters", "couples", "parents", "grandparents"]);
    for (const h of HALLS) for (const t of h.tiles) { if (!t.href.startsWith("tel:")) expect(tree.includes(`'${t.href.split("?")[0]}'`)).toBe(true); }
    expect(HALLS.some((h) => h.tiles.some((t) => t.en.includes("FingerTrips")))).toBe(true);
    expect(tree.includes("'/life'")).toBe(true); expect(pageStays("/life/couples")).toBe(true);
    expect(hallOf("temple")).toBeNull(); expect(LIFE_INSIDE).toContain("kids");
  });
});
