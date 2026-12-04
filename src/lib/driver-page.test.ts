import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { allWords, cleanPin, dt, errorText, mapUrl, reasonText, secondsLeft, telUrl, validPin, viewOf, type Me } from "./driver-page";
import { KEPT_SECTIONS, pageStays } from "./bot-only";

const base: Me = { ok: true, name: "రాజు", status: "ONLINE", online: false, offer: null, ride: null };
const t0 = Date.parse("2026-12-01T05:00:00Z");
const offer = (sec: number) => ({ ride_id: "r1", distance_km: 1.2, destination_name: "బస్టాండ్", expires_at: new Date(t0 + sec * 1000).toISOString() });
const ride = (o: Partial<NonNullable<Me["ride"]>> = {}) => ({ ride_id: "r1", passenger_phone: "919000000001", destination_name: "బస్టాండ్", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null, ...o });

describe("driver page: which screen", () => {
  test("offline / online", () => {
    expect(viewOf(null)).toBe("offline");
    expect(viewOf(base, t0)).toBe("offline");
    expect(viewOf({ ...base, online: true }, t0)).toBe("online");
  });
  test("a live offer shows; an expired one does not", () => {
    expect(viewOf({ ...base, online: true, offer: offer(20) }, t0)).toBe("offer");
    expect(viewOf({ ...base, online: true, offer: offer(-1) }, t0)).toBe("online");
  });
  test("a ride beats an offer, and moves going → arrived → started", () => {
    expect(viewOf({ ...base, offer: offer(20), ride: ride() }, t0)).toBe("going");
    expect(viewOf({ ...base, ride: ride({ arrived: true }) }, t0)).toBe("arrived");
    expect(viewOf({ ...base, ride: ride({ arrived: true, started: true }) }, t0)).toBe("started");
  });
  test("countdown never goes below zero", () => {
    expect(secondsLeft(offer(20).expires_at, t0)).toBe(20);
    expect(secondsLeft(offer(-5).expires_at, t0)).toBe(0);
  });
});

describe("driver page: small helpers", () => {
  test("PIN is exactly 4 digits", () => {
    expect(validPin("1234")).toBe(true);
    expect(validPin("12 34")).toBe(true);
    expect(validPin("123")).toBe(false);
    expect(validPin("12345")).toBe(false);
    expect(cleanPin("12a3-45")).toBe("1234");
  });
  test("map and call links", () => {
    expect(mapUrl(18.4, 79.1)).toBe("https://maps.google.com/?q=18.40000,79.10000");
    expect(mapUrl(null, 79.1)).toBeNull();
    expect(telUrl("919000000001")).toBe("tel:+919000000001");
    expect(telUrl("abc")).toBeNull();
  });
  test("refusals and errors are Telugu lines", () => {
    expect(reasonText("taken")).toBe(dt.taken);
    expect(reasonText("wrong", 2)).toContain("2");
    expect(reasonText("anything-else")).toBe(dt.failed);
    expect(errorText("not_signed_in")).toBe(dt.signedOut);
    expect(errorText("TypeError: Failed to fetch")).toBe(dt.offline2);
    expect(errorText("boom")).toBe(dt.failed);
  });
});

describe("driver page: owner rules", () => {
  test("every word is Telugu: no emoji, no English letters (only the word PIN)", () => {
    for (const w of allWords()) {
      expect(/\p{Extended_Pictographic}/u.test(w)).toBe(false);
      expect(w.replace(/PIN|WhatsApp/g, "")).not.toMatch(/[A-Za-z]/);
    }
  });
  test("nothing medicine-related, no fares", () => {
    const all = allWords().join(" ");
    expect(all).not.toMatch(/మందు|ఔషధ|టాబ్లెట్|ప్రిస్క్రిప్షన్|medicine|tablet|prescription/i);
    expect(all).not.toMatch(/ఛార్జ్|ఫేర్|ధర|రూపాయ|₹|fare|price/i);
  });
  test("the page and its manifest are kept open in bot-only mode", () => {
    expect((KEPT_SECTIONS as readonly string[]).includes("/driver")).toBe(true);
    expect(pageStays("/driver")).toBe(true);
    const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
    expect(tree.includes("'/driver'")).toBe(true);
    const m = JSON.parse(readFileSync(new URL("../../public/apps/driver.webmanifest", import.meta.url), "utf8"));
    expect(m.start_url.startsWith("/driver")).toBe(true);
    expect(m.lang).toBe("te");
  });
  test("the page has no site header or footer and never keeps the one-time code in the address", () => {
    const src = readFileSync(new URL("../components/driver/driver-screen.tsx", import.meta.url), "utf8");
    expect(src).not.toContain("SiteShell");
    expect(src).toContain("replaceState");
  });
  test("the database allows only the chat's own functions and three fixed messages", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/20261201123000_driver_page.sql", import.meta.url), "utf8");
    for (const f of ["me", "loc", "off", "accept", "skip", "arrived", "start", "done"]) expect(sql).toContain(`auto_wa_driver_${f}_svc`);
    expect(sql).toContain("auto_wa_driver_say_svc");
    expect(sql).toContain("^[1-3]$");
    expect(sql).toMatch(/grant execute on function public\.drv_web_link_svc\(text\) to service_role;/);
    // the Telugu quick messages must equal the chat's DRIVER_QUICK (te · en)
    const bot = readFileSync(new URL("../../whatsapp/smooth-responder-v36/drivers.ts", import.meta.url), "utf8");
    for (const m of bot.matchAll(/\["([^"]+)", "([^"]+)"\],?\n/g)) {
      if (!/^[ఀ-౿]/.test(m[1]!)) continue;
      expect(sql).toContain(`${m[1]} · ${m[2]!.replace(/'/g, "''")}`);
    }
  });
});
