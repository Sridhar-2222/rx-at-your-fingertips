// Temples tab kept in the address (?v=temples&t=local|national). An explicit ?t= wins; otherwise the door's own tab.
export type TemplesTab = "local" | "national";
export function templesTabFrom(value: string | null | undefined, initial: TemplesTab): TemplesTab {
  return value === "local" || value === "national" ? value : initial;
}
export function templesTabUrl(pathname: string, view: "temples" | "kshetras", tab: TemplesTab): string {
  return `${pathname}?v=${view}&t=${tab}`;
}
