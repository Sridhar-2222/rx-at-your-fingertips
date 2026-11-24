import { expect, test } from "bun:test";
import { answer, DESKS } from "./talk-desk";

const d = DESKS.hdemo!;
test("talk desk answers from the hospital's own facts, safety first", () => {
  expect(answer(d, "is the bone doctor there on sunday")?.id).toBe("bone");
  expect(answer(d, "ఎముకల డాక్టర్ ఉన్నారా")?.id).toBe("bone");
  expect(answer(d, "chest pain which tablet")?.id).toBe("emergency");
  expect(answer(d, "fever tablet")?.id).toBe("medicine");
  expect(answer(d, "how much is x-ray")?.id).toBe("cost");
  expect(answer(d, "full body checkup")?.id).toBe("package");
  expect(answer(d, "book appointment")?.id).toBe("book");
  expect(answer(d, "where is the hospital")?.id).toBe("address");
  expect(answer(d, "cricket score")).toBeNull();
  expect(answer(d, "  ")).toBeNull();
  for (const t of d.topics) expect(t.say.en.length > 0 && t.say.te.length > 0).toBe(true);
});
