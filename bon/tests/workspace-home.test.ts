import { describe,it,expect } from "vitest";
import { industries,roles } from "../src/lib/domain";
import { industryHomes,workspaceHome,visibleModules,canOpenModule,moduleDefinitions } from "../src/lib/workspace-home";
describe("business and role home screens",()=>{
  it("covers every approved industry and role with existing destinations",()=>{
    expect(Object.keys(industryHomes).sort()).toEqual([...industries].sort());
    for(const industry of industries) for(const role of roles){
      const home=workspaceHome(industry,role);
      expect(home.tasks.length).toBeGreaterThan(0);
      expect(home.planned.length).toBeGreaterThan(0);
      for(const task of home.tasks){
        expect(moduleDefinitions.some(([key])=>key===task.key)).toBe(true);
        expect(canOpenModule(role,task.key)).toBe(true);
      }
    }
  });
  it("hides finance and staff management from staff, manager and viewer navigation",()=>{
    for(const role of ["staff","manager","viewer"] as const){
      const keys=visibleModules(role).map(([key])=>key);
      for(const key of ["expenses","members","departments"]){expect(keys).not.toContain(key);expect(canOpenModule(role,key)).toBe(false);}
    }
  });
  it("gives accountants finance access without team administration",()=>{
    expect(workspaceHome("Hotels","accountant").tasks[0].key).toBe("expenses");
    expect(canOpenModule("accountant","members")).toBe(false);
    expect(canOpenModule("owner","members")).toBe(true);
    expect(canOpenModule("owner","unknown")).toBe(false);
  });
  it("keeps industry workflows distinct and unsupported configurations safe",()=>{
    expect(workspaceHome("Hotels","owner").planned).toContain("Rooms and reservations");
    expect(workspaceHome("Healthcare","owner").planned).toContain("OP/IP revenue and collections");
    expect(workspaceHome("__proto__","viewer").industryTitle).toBe("Trading and distribution");
  });
});
