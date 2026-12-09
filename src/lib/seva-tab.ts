// Seva tab kept in the address (?v=seva&t=danam|help) so Back, reload and links return to the same tab.
export const SEVA_TABS = ["seva", "danam", "help"] as const;
export type SevaTab = (typeof SEVA_TABS)[number];
export function sevaTabFrom(value: string | null | undefined): SevaTab {
  return value === "danam" || value === "help" ? value : "seva";
}
export function sevaTabUrl(pathname: string, tab: SevaTab): string {
  return `${pathname}?v=seva${tab === "seva" ? "" : `&t=${tab}`}`;
}
