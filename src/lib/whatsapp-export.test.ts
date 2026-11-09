import { describe, expect, test } from "bun:test";
import { zipSync, strToU8 } from "fflate";
import { chatNameFrom, looksLikeChat, mediaCounts, mimeFromName, parseChat, planImport, readWhatsAppExport, unzipExport, ZIP_LIMITS } from "./whatsapp-export";
import { isBlockedFile, playType, kindOf } from "./phone-papers";

// Synthetic chats only (no real people or numbers).
const ANDROID = [
  "09/11/2026, 20:15 - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.",
  "09/11/2026, 20:16 - Ravi: Sugar tips https://www.youtube.com/watch?v=abc123 watch this",
  "09/11/2026, 20:17 - Ravi: IMG-20261109-WA0001.jpg (file attached)",
  "Bill from the shop",
  "09/11/2026, 20:18 - Ravi changed the group description",
  "09/11/2026, 20:19 - Asha: two links:",
  "https://maps.app.goo.gl/xyz and https://www.instagram.com/reel/r1/.",
  "09/11/2026, 20:20 - Asha: <Media omitted>",
].join("\n");
const IOS = [
  "\u200e[09/11/26, 8:15:33\u202fPM] Family: \u200eMessages and calls are end-to-end encrypted.",
  "[09/11/26, 8:16:02\u202fPM] Ravi Kumar: \u200e<attached: 00000012-PHOTO-2026-11-09-20-16-02.jpg>",
  "[09/11/26, 8:17:10\u202fPM] Asha: See https://youtu.be/q9",
  "second line",
].join("\r\n");

describe("WhatsApp chat text", () => {
  test("Android: messages with senders, multi-line kept, system lines left out", () => {
    const m = parseChat(ANDROID);
    expect(m.map((x) => x.sender)).toEqual(["Ravi", "Ravi", "Asha", "Asha"]);
    expect(m[1]!.text).toBe("IMG-20261109-WA0001.jpg (file attached)\nBill from the shop");
    expect(m[2]!.text).toContain("https://www.instagram.com/reel/r1/.");
    expect(m[0]!.date).toBe("09/11/2026");
    expect(m[0]!.time).toBe("20:16");
  });
  test("iPhone: brackets, seconds, PM with a narrow space, hidden marks", () => {
    const m = parseChat(IOS);
    expect(m.map((x) => x.sender)).toEqual(["Family", "Ravi Kumar", "Asha"]);
    expect(m[2]!.time).toBe("8:17:10 PM");
    expect(m[2]!.text).toBe("See https://youtu.be/q9\nsecond line");
  });
  test("12-hour Android times", () => {
    const m = parseChat("9/11/26, 8:15\u202fpm - Ravi: hi");
    expect(m[0]).toMatchObject({ sender: "Ravi", time: "8:15 pm", text: "hi" });
  });
  test("recognises a chat and ignores other text", () => {
    expect(looksLikeChat(ANDROID)).toBe(true);
    expect(looksLikeChat(IOS)).toBe(true);
    expect(looksLikeChat("Dear sir,\nPlease find the bill.\n")).toBe(false);
  });
  test("chat names from the export file", () => {
    expect(chatNameFrom("WhatsApp Chat with Ravi.zip")).toBe("Ravi");
    expect(chatNameFrom("WhatsApp Chat - Family Group.zip")).toBe("Family Group");
    expect(chatNameFrom("_chat.txt")).toBe("WhatsApp chat");
  });
});

describe("what gets imported", () => {
  const media = [new File(["x"], "IMG-20261109-WA0001.jpg", { type: "image/jpeg" }), new File(["v"], "VID-1.mp4", { type: "video/mp4" })];
  const exp = { chatName: "Ravi", messages: parseChat(ANDROID), media };
  test("each link once, with sender, time and chat; title from the words; source from the site", () => {
    const plan = planImport(exp, "Health");
    expect(plan.links.map((l) => l.url)).toEqual(["https://www.youtube.com/watch?v=abc123", "https://maps.app.goo.gl/xyz", "https://www.instagram.com/reel/r1/"]);
    expect(plan.links[0]).toMatchObject({ title: "Sugar tips watch this", source: "YouTube", category: "Health", note: "Ravi · 09/11/2026 20:16 · WhatsApp: Ravi" });
    expect(plan.links[1]!.source).toBe("Google Maps");
  });
  test("links already in the Vault are skipped and counted", () => {
    const plan = planImport(exp, "Other", ["https://maps.app.goo.gl/xyz"]);
    expect(plan.links).toHaveLength(2);
    expect(plan.duplicates).toBe(1);
  });
  test("a photo keeps its message (sender, time, caption); unreferenced files still come in", () => {
    const plan = planImport(exp, "Other");
    expect(plan.media[0]!.note).toBe("Ravi · 09/11/2026 20:17 · Bill from the shop");
    expect(plan.media[1]!.note).toBe("WhatsApp: Ravi");
  });
  test("counts for the preview", () => {
    expect(mediaCounts([...media, new File(["p"], "a.pdf", { type: "application/pdf" })])).toEqual({ photos: 1, videos: 1, others: 1 });
  });
});

describe("export files", () => {
  test("a zip (Android) is read on the phone: chat, media, name", async () => {
    const zip = zipSync({ "WhatsApp Chat with Ravi.txt": strToU8(ANDROID), "IMG-20261109-WA0001.jpg": new Uint8Array([1, 2, 3]), "VID-1.mp4": new Uint8Array([4]) });
    const exp = await readWhatsAppExport([new File([zip], "WhatsApp Chat with Ravi.zip", { type: "application/zip" })]);
    expect(exp?.chatName).toBe("Ravi");
    expect(exp?.messages).toHaveLength(4);
    expect(exp?.media.map((f) => [f.name, f.type]).sort()).toEqual([["IMG-20261109-WA0001.jpg", "image/jpeg"], ["VID-1.mp4", "video/mp4"]]);
  });
  test("an iPhone zip with _chat.txt takes the name from the zip", async () => {
    const zip = zipSync({ "_chat.txt": strToU8(IOS), "00000012-PHOTO-2026-11-09-20-16-02.jpg": new Uint8Array([1]) });
    const exp = await readWhatsAppExport([new File([zip], "WhatsApp Chat - Family.zip")]);
    expect(exp?.chatName).toBe("Family");
    expect(planImport(exp!, "Other").media[0]!.note).toContain("Ravi Kumar · 09/11/26 8:16:02 PM");
  });
  test("the chat .txt shared with separate files (no zip)", async () => {
    const exp = await readWhatsAppExport([
      new File([ANDROID], "WhatsApp Chat with Asha.txt", { type: "text/plain" }),
      new File(["x"], "IMG-20261109-WA0001.jpg", { type: "image/jpeg" }),
    ]);
    expect(exp?.chatName).toBe("Asha");
    expect(exp?.media.map((f) => f.name)).toEqual(["IMG-20261109-WA0001.jpg"]);
  });
  test("a chat file with an unusual name is still found by its content", async () => {
    const exp = await readWhatsAppExport([new File([ANDROID], "export (1).txt", { type: "text/plain" })]);
    expect(exp?.messages).toHaveLength(4);
  });
  test("not a chat: ordinary files and zips return nothing", async () => {
    expect(await readWhatsAppExport([new File(["hello"], "notes.txt", { type: "text/plain" })])).toBeNull();
    expect(await readWhatsAppExport([new File([zipSync({ "a.jpg": new Uint8Array([1]) })], "photos.zip")])).toBeNull();
    expect(await readWhatsAppExport([new File(["not a zip"], "bad.zip")])).toBeNull();
  });
  test("zip safety: folders and ../ dropped from names; programs inside are refused when kept", () => {
    const { files } = unzipExport(zipSync({ "../../evil/x.apk": new Uint8Array([1]), "media/IMG-1.jpg": new Uint8Array([1]), "__MACOSX/._IMG-1.jpg": new Uint8Array([1]) }));
    expect(files.map((f) => f.name).sort()).toEqual(["IMG-1.jpg", "x.apk"]);
    expect(isBlockedFile(files.find((f) => f.name === "x.apk")!)).toBe(true);
  });
  test("zip safety: too many entries are left out and counted", () => {
    const many: Record<string, Uint8Array> = {};
    for (let i = 0; i < ZIP_LIMITS.entries + 5; i++) many[`f${i}.jpg`] = new Uint8Array([1]);
    const { files, dropped } = unzipExport(zipSync(many, { level: 0 }));
    expect(files).toHaveLength(ZIP_LIMITS.entries);
    expect(dropped).toBe(5);
  });
  test("file types from names", () => {
    expect(mimeFromName("PTT-20261109-WA0003.opus")).toBe("audio/ogg");
    expect(mimeFromName("VID.3gp")).toBe("video/3gpp");
    expect(mimeFromName("x.unknown")).toBe("application/octet-stream");
  });
});

describe("playing clips on the phone", () => {
  test("videos and voice notes play inside the app; pages and programs never do", () => {
    expect(playType({ name: "VID-1.mp4", type: "video/mp4" })).toEqual({ type: "video/mp4", media: "video" });
    expect(playType({ name: "clip.3gp", type: "" })).toEqual({ type: "video/3gpp", media: "video" });
    expect(playType({ name: "PTT-1.opus", type: "" })).toEqual({ type: "audio/ogg", media: "audio" });
    expect(playType({ name: "song.m4a", type: "audio/mp4" })).toEqual({ type: "audio/mp4", media: "audio" });
    expect(playType({ name: "page.html", type: "video/mp4" })).toBeNull();
    expect(playType({ name: "a.pdf", type: "application/pdf" })).toBeNull();
    expect(kindOf({ name: "VID-1.mp4", type: "" })).toBe("video");
  });
});
