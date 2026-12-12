import { describe, expect, test } from "bun:test";
import { CATEGORIES, READINGS, searchReadings, parseCollection, GITA_READINGS, mergeGita } from "./temple-parayana";
describe("Parayana preview",()=>{
 test("eight types, five actual seed texts, unique IDs",()=>{expect(Object.keys(CATEGORIES)).toHaveLength(8);expect(READINGS).toHaveLength(5);expect(new Set(READINGS.map(r=>r.id)).size).toBe(5);expect(READINGS.every(r=>r.text&&r.source)).toBe(true)});
 test("drafts never returned by public search",()=>expect(searchReadings("","all","")).toEqual([]));
 test("Telugu and English queries",()=>{expect(searchReadings("శివ","all","",true).map(r=>r.id)).toEqual(["shiva-panchakshari"]);expect(searchReadings("GANESHA","all","",true).map(r=>r.id)).toEqual(["ganapati-prayer"])});
 test("combined filters and empty result",()=>{expect(searchReadings("","mantra","విష్ణువు",true).map(r=>r.id)).toEqual(["narayana"]);expect(searchReadings("","sahasranama","",true)).toEqual([])});
});

const input={id:"test-mantra",category:"mantra",title_te:"పరీక్ష",deity_te:"శివుడు",text_te:"నమః శివాయ",summary_te:"నమస్కారం",occasion_te:"పూజ",source:"సంప్రదాయం",scope_te:"పూర్తి",publication_status:"approved"};
test("imports every record and forces review status to draft",()=>{
 const rows=parseCollection(JSON.stringify({records:Object.keys(CATEGORIES).map(category=>({...input,category,id:category}))}));
 expect(rows).toHaveLength(8);
 expect(rows.every(r=>r.review==="draft")).toBe(true);
 expect(searchReadings("","all","",false,rows)).toEqual([]);
 expect(searchReadings("","sahasranama","",true,rows)).toHaveLength(1);
});
test("rejects invalid records and duplicate ids",()=>{
 expect(()=>parseCollection(JSON.stringify({records:[input,input]}))).toThrow();
 expect(()=>parseCollection(JSON.stringify({records:[{...input,category:"unknown"}]}))).toThrow();
 expect(()=>parseCollection(JSON.stringify({records:[{...input,text_te:""}]}))).toThrow();
});

test("all 701 existing source entries, no duplicate IDs, draft only",()=>{
 expect(GITA_READINGS).toHaveLength(701);
 expect(new Set(GITA_READINGS.map(r=>r.id)).size).toBe(701);
 expect(GITA_READINGS.every(r=>r.original&&r.text&&r.review==="draft")).toBe(true);
 expect(mergeGita(READINGS)).toHaveLength(705);
 expect(searchReadings("","all","",false,mergeGita(READINGS))).toEqual([]);
});
