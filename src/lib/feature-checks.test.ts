import { test,expect } from "bun:test";
import { readFileSync } from "node:fs";
import { featureChecks } from "./feature-checks";
test("all 81 original clips remain uniquely addressable with honest statuses",()=>{
 expect(featureChecks.length).toBe(81);
 expect(new Set(featureChecks.map(f=>f.id)).size).toBe(81);
 expect(featureChecks.some(f=>(f.status as string)==="done")).toBe(false);
 const tree=readFileSync(new URL("../routeTree.gen.ts",import.meta.url),"utf8");
 for(const f of featureChecks) for(const link of f.links) {
   expect(link.href.startsWith("/")).toBe(true);
   expect(link.href.startsWith("/api/")).toBe(false);
   expect(tree).toContain("'"+link.href.split("?")[0]+"'");
 }
 expect(featureChecks.find(f=>f.id==="C07")!.links).toEqual([]);
 expect(featureChecks.find(f=>f.id==="D06")!.links[0]!.href).toBe("/orders?task=stock");
});
