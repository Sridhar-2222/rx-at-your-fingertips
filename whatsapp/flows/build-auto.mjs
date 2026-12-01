// Builds whatsapp/flows/auto_book.json: the full-screen auto booking page (WhatsApp Flow) for the Bharose AI bot.
// Owner, 1 Dec 2026: "It should be a completely different experience … A full screen option."
// Run: node whatsapp/flows/build-auto.mjs   (poster: whatsapp/flows/auto-poster.jpg, JPEG ≤ 300 KB, 4:5)
import { readFileSync, writeFileSync } from "node:fs";
const here = new URL(".", import.meta.url);
const poster = readFileSync(new URL("auto-poster.jpg", here));
if (poster.length > 300_000) throw new Error("poster over 300 KB");
const flow = {
  version: "7.1",
  screens: [{
    id: "BOOK",
    title: "Fingertip ఆటో",
    terminal: true,
    success: true,
    data: { note: { type: "string", __example__: "మీ నంబర్ మీ డ్రైవర్‌కి మాత్రమే." } },
    layout: {
      type: "SingleColumnLayout",
      children: [
        { type: "Image", src: poster.toString("base64"), height: 450, "aspect-ratio": 0.8, "scale-type": "cover", "alt-text": "Fingertip ఆటో" },
        { type: "TextInput", name: "to", label: "ఎక్కడికి వెళ్ళాలి?", "input-type": "text", required: true, "max-chars": 60, "helper-text": "ఉదా: బస్ స్టాండ్, కమాన్" },
        { type: "TextCaption", text: "${data.note}" },
        { type: "Footer", label: "ఆటో బుక్ చేయండి", "on-click-action": { name: "complete", payload: { to: "${form.to}" } } },
      ],
    },
  }],
};
writeFileSync(new URL("auto_book.json", here), JSON.stringify(flow));
console.log("auto_book.json", JSON.stringify(flow).length, "chars; label length", [..."ఎక్కడికి వెళ్ళాలి?"].length);
