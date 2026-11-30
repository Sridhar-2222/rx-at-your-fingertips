// Kids' Corner on the screen: same games as the WhatsApp bot, tap-only answers, daily limit, safe words, YouTube links.
import { expect, test } from "bun:test";
import * as bot from "../../whatsapp/smooth-responder-v36/kids";
import {
  DAILY_LIMIT, DARES, DRAW, FRIENDS, kidsUi, mathChoices, mathOf, playedOne, playsLeft, RIDDLES, riddleChoices, THINGS,
  thingOf, WEEK, youtubeEmbed, youtubeId,
} from "./kids-corner";

test("riddles, drawing ideas and maths puzzles are the same as the WhatsApp bot's", () => {
  expect(RIDDLES).toEqual(bot.RIDDLES);
  expect(DRAW).toEqual(bot.DRAW);
  for (let k = 0; k < 40; k++) {
    const a = mathOf(k), b = bot.mathOf(k);
    expect({ te: a.te, en: a.en, ans: a.ans }).toEqual(b);
  }
  expect(DAILY_LIMIT).toBe(bot.DAILY_LIMIT);
});

test("every maths puzzle offers three different numbers, one of them right, none below 0", () => {
  for (let k = 0; k < 80; k++) {
    const m = mathOf(k), c = mathChoices(m.ans, k);
    expect(c.length).toBe(3);
    expect(new Set(c).size).toBe(3);
    expect(c).toContain(m.ans);
    expect(Math.min(...c)).toBeGreaterThanOrEqual(0);
    expect(m.add ? m.a + m.b : m.a - m.b).toBe(m.ans);
  }
});

test("every riddle offers its own answer and two others", () => {
  for (let i = 0; i < RIDDLES.length * 2; i++) {
    const { right, options } = riddleChoices(i);
    expect(options.length).toBe(3);
    expect(new Set(options.map((o) => o.en)).size).toBe(3);
    expect(options[right]!.en).toBe(RIDDLES[i % RIDDLES.length]!.say_en);
  }
});

test("10 games a day; a new day starts again", () => {
  expect(playsLeft(null, "2026-11-30")).toBe(10);
  let s: string | null = null;
  for (let n = 0; n < 10; n++) s = playedOne(s, "2026-11-30");
  expect(s).toBe("2026-11-30:10");
  expect(playsLeft(s, "2026-11-30")).toBe(0);
  expect(playsLeft(s, "2026-12-01")).toBe(10);
  expect(playsLeft("rubbish", "2026-11-30")).toBe(10);
});

test("today's thing changes each day and repeats after the list", () => {
  expect(thingOf(0)).not.toEqual(thingOf(1));
  expect(thingOf(THINGS.length)).toEqual(thingOf(0));
  expect(thingOf(-1)).toEqual(THINGS.at(-1));
  expect(WEEK.length).toBe(7);
});

test("YouTube links: watch, youtu.be, live, shorts; anything else refused", () => {
  for (const l of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtu.be/dQw4w9WgXcQ?si=x", "https://youtube.com/live/dQw4w9WgXcQ?feature=share", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"])
    expect([l, youtubeId(l)]).toEqual([l, "dQw4w9WgXcQ"]);
  for (const l of ["https://evil.example/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "", "hello"])
    expect([l, youtubeId(l)]).toEqual([l, null]);
  expect(youtubeEmbed("dQw4w9WgXcQ")).toStartWith("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?");
});

test("every word is in both languages, never says app, never names medicines, never preaches", () => {
  const all = [Object.values(kidsUi), THINGS, WEEK.flatMap((w) => [w.theme, w.part]), FRIENDS.map((f) => f.name), DARES.map((d) => d.text)].flat();
  for (const x of all) { expect(x.en.length).toBeGreaterThan(0); expect(x.te.length).toBeGreaterThan(0); }
  const text = JSON.stringify(all);
  expect(text).not.toMatch(/\bapps?\b|యాప్|medicin|tablet|మందు/i);
  expect(text).not.toMatch(/\b(you should|you must|it is important|always remember|good children)\b/i);
});
