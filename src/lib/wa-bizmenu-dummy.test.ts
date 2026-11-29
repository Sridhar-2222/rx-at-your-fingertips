import { describe, expect, test } from "bun:test";
import { handleMessage, startState, type State } from "./wa-bizmenu-session";
import { DUMMY_BUSINESSES, DUMMY_APP_BASE } from "./wa-bizmenu-dummy";

function run(messages: string[]) {
  let state: State = startState();
  const transcript: { in: string; out: string[] }[] = [];
  for (const m of messages) {
    const turn = handleMessage(state, m, DUMMY_BUSINESSES, DUMMY_APP_BASE);
    state = turn.state;
    transcript.push({ in: m, out: turn.replies });
  }
  return { state, transcript };
}

describe("owner menu with dummy data", () => {
  test("owner logs in and sees the 8-item menu", () => {
    const { transcript, state } = run(["Test Pharmacy Alpha 1111"]);
    expect(state.stage).toBe("menu");
    const text = transcript[0].out.join("\n");
    expect(text).toContain("Owner");
    expect(text).toContain("8 Customer vault and live data");
  });

  test("worker gets the same menu but owner-only items are denied", () => {
    const { transcript } = run(["Test Pharmacy Alpha 1112", "3"]);
    expect(transcript[1].out.join("\n")).toContain("Only the owner can use this");
  });

  test("app item returns a link on the app base", () => {
    const { transcript } = run(["Test Pharmacy Alpha 1111", "1"]);
    expect(transcript[1].out.join("\n")).toContain("https://app.example/purchase-invoice");
  });

  test("wrong code does not log in", () => {
    const { state } = run(["Test Pharmacy Alpha 9999"]);
    expect(state.stage).toBe("login");
  });

  test("a second business with its own owner stays separate", () => {
    const { transcript } = run(["Test Auto Stand Beta 2222", "2"]);
    expect(transcript[1].out.join("\n")).toContain("https://app.example/sales-bill");
  });
});
