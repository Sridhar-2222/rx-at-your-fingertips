import { can, industries, type Role } from "./domain";
export const moduleDefinitions = [
  ["dashboard", "Overview"], ["profile", "Business page"],
  ["catalogue", "Product & service catalogue"], ["contacts", "Customers & suppliers"],
  ["orders", "Quotations & orders"], ["products", "Products"],
  ["warehouses", "Warehouses"], ["inventory", "Stock movements"],
  ["expenses", "Expenses"], ["vault", "Customer Vault"],
  ["members", "Staff & roles"], ["departments", "Departments"], ["roadmap", "More modules"],
] as const;
export type ModuleKey = (typeof moduleDefinitions)[number][0];
export const canOpenModule = (role: Role, module: string) =>
  moduleDefinitions.some(([key]) => key === module) &&
  (module === "expenses" ? can(role,"finance") :
  ["members","departments"].includes(module) ? can(role,"staff") : can(role,"read"));
export const visibleModules = (role: Role) => moduleDefinitions.filter(([key]) => canOpenModule(role,key));
type Industry = (typeof industries)[number];
export const industryHomes: Record<Industry, { title: string; priority: ModuleKey[]; planned: string[] }> = {
  Healthcare: {title:"Healthcare business",priority:["expenses","vault","catalogue"],planned:["OP/IP revenue and collections","Pharmacy and laboratory review","Consultation revenue and bill proofs"]},
  Hotels: {title:"Hotel",priority:["contacts","expenses","vault"],planned:["Rooms and reservations","Housekeeping","Guest collections"]},
  "Furniture & interiors": {title:"Furniture and interiors",priority:["catalogue","orders","contacts"],planned:["Project estimates","Installation scheduling"]},
  "Construction materials": {title:"Construction materials",priority:["inventory","orders","warehouses"],planned:["Bulk units","Site deliveries"]},
  Manufacturing: {title:"Manufacturing",priority:["inventory","products","orders"],planned:["Bills of materials","Production jobs"]},
  Trading: {title:"Trading and distribution",priority:["orders","contacts","inventory"],planned:["Supplier quotations and trade links","Order fulfilment"]},
  Supermarkets: {title:"Supermarket",priority:["inventory","products","expenses"],planned:["Barcode checkout","Promotions"]},
  Restaurants: {title:"Restaurant",priority:["catalogue","inventory","expenses"],planned:["Menu and tables","Kitchen tickets"]},
  "Automobile dealerships": {title:"Automobile dealership",priority:["contacts","catalogue","orders"],planned:["Vehicle VIN records","Service jobs"]},
  Education: {title:"Education",priority:["contacts","vault","expenses"],planned:["Admissions","Fee schedules"]},
  Logistics: {title:"Logistics",priority:["orders","contacts","expenses"],planned:["Consignments","Delivery proof"]},
  "Professional services": {title:"Professional services",priority:["contacts","catalogue","vault"],planned:["Engagements","Time billing"]},
};
const roleHomes: Record<Role,{title:string;description:string;priority:ModuleKey[]}> = {
  owner:{title:"Owner home",description:"Review your business and open the work that needs your attention.",priority:["dashboard","expenses","members"]},
  admin:{title:"Administrator home",description:"Manage business records and your team's access.",priority:["members","departments","profile"]},
  manager:{title:"Manager home",description:"Keep customers, draft orders and stock records up to date.",priority:["orders","inventory","contacts"]},
  accountant:{title:"Accountant home",description:"Review recorded expenses and supporting documents. Posted accounting is still pending.",priority:["expenses","vault","orders"]},
  staff:{title:"Staff home",description:"Add customers, draft orders and supporting documents.",priority:["contacts","orders","vault"]},
  viewer:{title:"Read-only home",description:"Review the records your business shares with members.",priority:["dashboard","vault","catalogue"]},
};
export function workspaceHome(industry: string, role: Role) {
  const config = Object.hasOwn(industryHomes,industry) ? industryHomes[industry as Industry] : industryHomes.Trading;
  const personal = roleHomes[role];
  const tasks = [...new Set([...personal.priority,...config.priority])].filter(key=>canOpenModule(role,key));
  return {...personal,industryTitle:config.title,planned:config.planned,tasks:tasks.map(key=>({key,label:moduleDefinitions.find(([k])=>k===key)![1]}))};
}
