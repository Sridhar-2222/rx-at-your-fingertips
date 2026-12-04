import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { roomBody, roomErr, roomLink, validRoomCode } from "./ananda-room";

const tok = "a".repeat(64);
describe("ananda rooms", () => {
  test("request body is checked", () => {
    expect(roomBody({ token: tok, op: "create", args: { game: 36, name: "A" } })?.op).toBe("create");
    expect(roomBody({ token: "x", op: "create" })).toBeNull();
    expect(roomBody({ token: tok, op: "drop" })).toBeNull();
    expect(roomBody({ token: tok, op: "say", args: { text: "x".repeat(2000) } })).toBeNull();
    expect(roomBody({ token: tok, op: "say", args: [] })).toBeNull();
    expect(roomBody(null)).toBeNull();
  });
  test("codes and links", () => {
    expect(validRoomCode("abc234")).toBe(true);
    expect(validRoomCode("ABC10O")).toBe(false);
    expect(roomLink("https://x.app", "ABC234")).toBe("https://x.app/ananda?room=ABC234");
  });
  test("every database error has a friendly bilingual line", () => {
    for (const c of ["not_signed_in", "bad_text", "room_gone", "room_full", "not_member"]) expect(roomErr(c)).toContain("·");
    expect(roomErr("whatever")).toContain("·");
  });
  test("migration is additive and closed to visitors", () => {
    const sql = readFileSync("supabase/migrations/20261203150426_ananda_rooms.sql", "utf8");
    expect(sql).not.toMatch(/drop table(?! if exists public\.ananda)|alter table public\.(?!ananda)|delete from public\.(?!ananda)/i);
    expect(sql).toMatch(/grant execute on function public\.ananda_room_do\(text, text, jsonb\) to service_role;/);
    expect(sql).not.toMatch(/to anon/i);
    expect(sql).toMatch(/interval '24 hours'/);
  });
});
