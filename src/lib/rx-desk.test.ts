import { describe, expect, test } from "bun:test";
import {
  GOALS, TASK_KINDS, KIND_IDS, checkEvidence, evidenceFrom, parseTaskSpeech, canDo, boardGroups, benefitTotals,
  estimatedMinutesSaved, paiseFrom, buildBriefing, spokenBriefing, goalFromSpeech, problemText,
  type StaffMember, type TaskRow, type BenefitRow,
} from "./rx-desk";
import type { Item } from "./morning-list";
import { readFileSync } from "node:fs";

const staff: StaffMember[] = [
  { user_id: "u1", name: "Ravi Kumar", role: "staff", pharmacist: false },
  { user_id: "u2", name: "Lakshmi", role: "staff", pharmacist: true },
  { user_id: "u0", name: "Owner", role: "owner", pharmacist: false },
];
// 4 Dec 2026, 10:00 India time.
const NOW = new Date("2026-12-04T04:30:00Z");

describe("goals", () => {
  test("six goals in the owner's order with Telugu names", () => {
    expect(GOALS.map((g) => g.id)).toEqual(["sales", "save", "losses", "delegate", "health", "time"]);
    expect(GOALS.map((g) => g.title.te)).toEqual(["అమ్మకాలు పెంచాలి", "డబ్బు ఆదా చేయాలి", "నష్టాలు తగ్గాలి", "పని అప్పగించాలి", "నా షాప్ పరిస్థితి", "నాకు సమయం కావాలి"]);
  });
  test("every tool link opens a screen that exists", () => {
    const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
    const known = (to: string) => {
      const path = to.split("?")[0]!;
      if (tree.includes(`fullPath: '${path}'`)) return true;
      const [, a, b] = path.split("/");
      return tree.includes(`fullPath: '/${a}/$id'`) && !!b; // /biz/<section>
    };
    for (const g of GOALS) for (const t of g.tools) if ("to" in t) expect([t.to, known(t.to)]).toEqual([t.to, true]);
  });
  test("each goal can hand work to staff with known task kinds", () => {
    for (const g of GOALS) { expect(g.delegate.length).toBeGreaterThan(0); for (const k of g.delegate) expect(KIND_IDS).toContain(k); }
  });
  test("only the register check is a regulated duty", () => {
    expect(KIND_IDS.filter((k) => TASK_KINDS[k].regulated)).toEqual(["special_register"]);
  });
  test("goal from speech", () => {
    expect(goalFromSpeech("అమ్మకాలు పెంచాలి")).toBe("sales");
    expect(goalFromSpeech("show me expiry losses")).toBe("losses");
    expect(goalFromSpeech("నాకు సమయం కావాలి")).toBe("time");
    expect(goalFromSpeech("hello")).toBeNull();
  });
});

describe("evidence checks (same cases as supabase/tests/99zzb_rx_desk.sql)", () => {
  test("complete availability passes", () => expect(checkEvidence("availability_check", { checked: 10, available: 8, missing: 2 }, 0).ok).toBe(true));
  test("counts that do not add up are flagged", () => expect(checkEvidence("availability_check", { checked: 10, available: 8, missing: 1 }, 0).problems).toContain("counts_dont_add_up"));
  test("missing required number", () => expect(checkEvidence("invoice_photo", {}, 1).problems).toContain("missing:invoices"));
  test("photo task without photo", () => expect(checkEvidence("shortage_photo", {}, 0).problems).toContain("photo_missing"));
  test("near-expiry found needs a photo", () => expect(checkEvidence("expiry_check", { checked: 20, near_expiry: 3 }, 0).problems).toContain("photo_missing"));
  test("closing without cash or UPI", () => expect(checkEvidence("daily_closing", { expenses: 200 }, 0).problems).toContain("cash_missing"));
  test("staff not sure", () => expect(checkEvidence("daily_closing", { cash: 5000, unsure: true }, 0).problems).toContain("staff_unsure"));
  test("negative number", () => expect(checkEvidence("daily_closing", { cash: -5 }, 0).problems).toContain("negative:cash"));
  test("custom task needs a note", () => expect(checkEvidence("custom", { note: " " }, 1).problems).toContain("note_missing"));
  test("every problem has words in both languages", () => {
    for (const c of ["missing:checked", "negative:cash", "photo_missing", "note_missing", "items_missing", "counts_dont_add_up", "cash_missing", "staff_unsure"]) {
      const t = problemText(c); expect(t.en).not.toBe(c); expect(t.te.length).toBeGreaterThan(2);
    }
  });
  test("typed form → evidence; empty is left out, not zero", () => {
    expect(evidenceFrom("daily_closing", { cash: "12,500", upi: "", expenses: "300.50" }, {})).toEqual({ cash: 12500, expenses: 300.5 });
    expect(evidenceFrom("stock_count", { counted: "1.5" }, {})).toEqual({ error: "counted" });
    expect(evidenceFrom("unavailable_record", { asked: "3" }, { items_text: " Dolo 650 ", unsure: true })).toEqual({ asked: 3, items_text: "Dolo 650", unsure: true });
  });
});

describe("spoken task", () => {
  test("English: kind, staff and time", () => {
    const d = parseTaskSpeech("Ravi check expiry by 5 pm", staff, NOW);
    expect(d.kind).toBe("expiry_check");
    expect(d.assignee?.user_id).toBe("u1");
    expect(d.due).toBe("2026-12-04T11:30:00.000Z"); // 17:00 IST
    expect(d.problems).toEqual([]);
  });
  test("Telugu: tomorrow and shortage book", () => {
    const d = parseTaskSpeech("లక్ష్మి రేపు కొరత పుస్తకం ఫోటో", [...staff, { user_id: "u3", name: "లక్ష్మి", role: "staff", pharmacist: false }], NOW);
    expect(d.kind).toBe("shortage_photo");
    expect(d.assignee?.user_id).toBe("u3");
    expect(d.due).toBe("2026-12-05T06:30:00.000Z"); // tomorrow 12:00 IST
  });
  test("'not available' wins over 'available'", () => expect(parseTaskSpeech("Ravi note medicines not available today", staff, NOW).kind).toBe("unavailable_record"));
  test("unclear work and person are asked, not guessed", () => {
    const d = parseTaskSpeech("do something", staff, NOW);
    expect(d.kind).toBeNull(); expect(d.assignee).toBeNull(); expect(d.problems.length).toBe(2);
  });
  test("regulated work for a non-pharmacist is flagged", () => {
    const d = parseTaskSpeech("Ravi check the schedule H1 register", staff, NOW);
    expect(d.kind).toBe("special_register");
    expect(d.problems.some((x) => x.en.includes("qualified pharmacist"))).toBe(true);
    expect(canDo("special_register", staff[1]!)).toBe(true);
    expect(canDo("special_register", staff[0]!)).toBe(false);
  });
  test("default time: today 8 pm; after 6 pm it moves to tomorrow noon", () => {
    expect(parseTaskSpeech("Ravi stock count", staff, NOW).due).toBe("2026-12-04T14:30:00.000Z");
    expect(parseTaskSpeech("Ravi stock count", staff, new Date("2026-12-04T13:00:00Z")).due).toBe("2026-12-05T06:30:00.000Z");
  });
  test("a time already past today moves to the same time tomorrow", () =>
    expect(parseTaskSpeech("Ravi check expiry by 9 am", staff, NOW).due).toBe("2026-12-05T03:30:00.000Z"));
  test("in 2 hours", () => expect(parseTaskSpeech("Ravi pending supply in 2 hours", staff, NOW).due).toBe("2026-12-04T06:30:00.000Z"));
});

const task = (o: Partial<TaskRow>): TaskRow => ({
  id: "t", business_id: "b", kind: "stock_count", title: "x", note: null, assigned_to: "u1", created_by: "u0",
  due_at: "2026-12-04T14:30:00Z", status: "assigned", evidence: null, photos: [], check_result: null,
  submitted_at: null, reviewed_at: null, review_note: null, sent_back: 0, completed_at: null, ...o,
});

describe("task board", () => {
  test("exceptions, verify, overdue, open, close", () => {
    const g = boardGroups([
      task({ id: "a", status: "submitted", check_result: { ok: false, problems: ["photo_missing"] } }),
      task({ id: "b", status: "submitted", check_result: { ok: true, problems: [] } }),
      task({ id: "c", status: "in_progress", due_at: "2026-12-04T01:00:00Z" }),
      task({ id: "d", status: "assigned" }),
      task({ id: "e", status: "verified" }),
      task({ id: "f", status: "completed" }),
    ], NOW.getTime());
    expect([g.exceptions, g.toVerify, g.overdue, g.open, g.toClose, g.done].map((x) => x.map((t) => t.id))).toEqual([["a"], ["b"], ["c"], ["d"], ["e"], ["f"]]);
  });
  test("time saved counts only verified/completed tasks and is an estimate", () => {
    expect(estimatedMinutesSaved([task({ status: "completed" }), task({ status: "verified", kind: "expiry_check" }), task({ status: "submitted" })])).toBe(40 + 30);
  });
});

describe("benefits", () => {
  const row = (o: Partial<BenefitRow>): BenefitRow => ({ id: "r", kind: "saving", basis: "estimated", amount_paise: 100, minutes: null, task_id: null, note: "n", created_at: "", ...o });
  test("realised and estimated are separate and a task is never counted twice", () => {
    const t = benefitTotals([
      row({ id: "1", kind: "gp_recovered", basis: "estimated", amount_paise: 120000, task_id: "t1" }),
      row({ id: "2", kind: "gp_recovered", basis: "realised", amount_paise: 95000, task_id: "t1" }),
      row({ id: "3", kind: "gp_recovered", basis: "estimated", amount_paise: 5000 }),
      row({ id: "4", kind: "time_saved", basis: "estimated", amount_paise: null, minutes: 30 }),
    ]);
    expect(t.gp_recovered).toEqual({ realised: 95000, estimated: 5000 });
    expect(t.time_saved).toEqual({ realised: 0, estimated: 30 });
    expect(t.saving).toEqual({ realised: 0, estimated: 0 });
  });
  test("rupees typed → paise", () => {
    expect(paiseFrom("1,250.50")).toBe(125050);
    expect(paiseFrom("abc")).toBeNull();
    expect(paiseFrom("")).toBeNull();
  });
});

describe("briefing", () => {
  const item = (kind: string, level: Item["level"], en: string, to = "/today"): Item => ({ id: kind, kind, area: "accounts", level, text: { en, te: en }, why: { en: "", te: "" }, action: { to, label: { en: "", te: "" } } });
  test("built only from what loaded; failures are named", () => {
    const b = buildBriefing({
      shop: "Shop 33",
      morning: { items: [item("expiring", "should", "3 batches expire in 90 days"), item("you_owe", "must", "You owe ₹5,000", "/orders?task=dues"), item("out_of_stock", "must", "2 selling items out of stock")], unread: [] },
      tasks: [task({ status: "submitted", check_result: { ok: false, problems: ["photo_missing"] } })],
      shortagesOpen: 4, returnsPending: null, benefits: null, now: NOW.getTime(),
    });
    const sec = Object.fromEntries(b.sections.map((s) => [s.id, s.lines.map((l) => l.text.en)]));
    expect(sec.money).toEqual(["3 batches expire in 90 days"]);
    expect(sec.distributors).toEqual(["You owe ₹5,000"]);
    expect(sec.sales).toEqual(["2 selling items out of stock", "4 items open in the shortage book"]);
    expect(sec.staff![0]).toContain("need your attention");
    expect(sec.next![0]).toContain("need your attention");
    expect(b.unread.map((u) => u.en)).toEqual(["returns"]);
  });
  test("delegation not switched on is said, not hidden", () => {
    const b = buildBriefing({ shop: "Mega", morning: { items: [], unread: [] }, tasks: null, shortagesOpen: 0, returnsPending: { n: 0, credit: 0 }, benefits: null });
    expect(b.unread[0]!.en).toContain("not switched on");
    expect(spokenBriefing(b.sections, "en", "Mega")).toContain("Nothing urgent today");
  });
});
