import { describe, expect, test } from "bun:test";
import {
  CONFIRMED_FOR_MS,
  gateDecision,
  isTransientAuthError,
  pilotStart,
  recentlyConfirmed,
} from "./session-check";

const net = { name: "AuthRetryableFetchError", status: 0 };
const rejected = { name: "AuthApiError", status: 403 };

test("returning patient with a saved, valid sign-in opens the page after reload", () => {
  expect(gateDecision({ hasSession: true, hasUser: true })).toBe("allow");
  expect(pilotStart("allow", "patient")).toBe("open-page");
});

test("token refresh failing on a bad connection never counts as signed out", () => {
  expect(isTransientAuthError(net)).toBe(true);
  expect(isTransientAuthError({ status: 503 })).toBe(true);
  // supabase-js returns no session (but keeps it stored) when a refresh fails on the network
  expect(gateDecision({ hasSession: false, sessionError: net, hasUser: false })).toBe("offline");
  expect(gateDecision({ hasSession: false, hasUser: false, online: false })).toBe("offline");
  // saved session present, user check failed on the network: keep it
  expect(gateDecision({ hasSession: true, hasUser: false, userError: net })).toBe("allow");
  // and the pilot start page must not make a new empty patient account
  expect(pilotStart("offline", "patient")).toBe("offline");
});

test("only a missing or server-rejected sign-in goes to sign-in", () => {
  expect(gateDecision({ hasSession: false, hasUser: false })).toBe("signin");
  expect(isTransientAuthError(rejected)).toBe(false);
  expect(gateDecision({ hasSession: true, hasUser: false, userError: rejected })).toBe("signin");
});

test("missing sign-in asks for code for every role, never automatically creates a test account", () => {
  for (const role of [null, "patient", "chemist", "distributor", "hospital", "doctor"]) {
    expect(pilotStart("signin", role)).toBe("ask-code");
  }
});

test("all returning pilot roles keep saved-session and offline outcomes", () => {
  for (const role of [null, "patient", "chemist", "distributor", "hospital", "doctor"]) {
    expect(pilotStart("allow", role)).toBe("open-page");
    expect(pilotStart("offline", role)).toBe("offline");
  }
});

describe("recent sign-in confirmation (faster page changes)", () => {
  test("same sign-in confirmed a moment ago is reused", () => {
    expect(recentlyConfirmed({ token: "a", at: 1000 }, "a", 1000 + 60_000)).toBe(true);
  });
  test("a different or old sign-in is checked again", () => {
    expect(recentlyConfirmed({ token: "a", at: 1000 }, "b", 2000)).toBe(false);
    expect(recentlyConfirmed({ token: "a", at: 1000 }, "a", 1000 + CONFIRMED_FOR_MS)).toBe(false);
    expect(recentlyConfirmed(null, "a", 2000)).toBe(false);
    expect(recentlyConfirmed({ token: "a", at: 5000 }, "a", 1000)).toBe(false);
  });
});
