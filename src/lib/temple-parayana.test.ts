import { describe, expect, test } from "bun:test";
import { CATEGORIES, READINGS, searchReadings, parseCollection } from "./temple-parayana";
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
