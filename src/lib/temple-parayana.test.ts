import { describe, expect, test } from "bun:test";
import { CATEGORIES, READINGS, searchReadings } from "./temple-parayana";
describe("Parayana preview",()=>{
 test("eight types, five actual seed texts, unique IDs",()=>{expect(Object.keys(CATEGORIES)).toHaveLength(8);expect(READINGS).toHaveLength(5);expect(new Set(READINGS.map(r=>r.id)).size).toBe(5);expect(READINGS.every(r=>r.text&&r.source)).toBe(true)});
 test("drafts never returned by public search",()=>expect(searchReadings("","all","")).toEqual([]));
 test("Telugu and English queries",()=>{expect(searchReadings("శివ","all","",true).map(r=>r.id)).toEqual(["shiva-panchakshari"]);expect(searchReadings("GANESHA","all","",true).map(r=>r.id)).toEqual(["ganapati-prayer"])});
 test("combined filters and empty result",()=>{expect(searchReadings("","mantra","విష్ణువు",true).map(r=>r.id)).toEqual(["narayana"]);expect(searchReadings("","sahasranama","",true)).toEqual([])});
});
