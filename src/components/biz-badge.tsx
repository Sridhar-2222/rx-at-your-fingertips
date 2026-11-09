import type { Joined } from "@/lib/biz-app";

/** A business's small logo, or its first letter when it has none. */
export function BizBadge({ b, size = 48 }: { b: Pick<Joined, "logo" | "name">; size?: number }) {
  return b.logo
    ? <img src={b.logo} alt="" className="shrink-0 rounded-xl border bg-white object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-primary font-bold text-primary-foreground" style={{ width: size, height: size }}>{b.name.slice(0, 1).toUpperCase()}</span>;
}
