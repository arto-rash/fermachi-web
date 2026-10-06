import Link from "next/link";
import { pillClass } from "@/components/ui";
import { listHref, type ListParams } from "@/lib/pagination";

export type FilterOption = { value: string; label: string; count?: number };

/**
 * One row of filter pills for an admin list. Each pill is a link that sets
 * `name` (the first option clears it) and keeps the other params, minus the
 * page, so it combines with search.
 */
export function FilterPills({
  name,
  options,
  value,
  basePath,
  params,
  hrefFor,
}: {
  name: string;
  options: FilterOption[];
  /** The active option's value. */
  value: string;
  basePath: string;
  params: ListParams;
  /** Params an option sets instead of `name=value` (e.g. a separate flag). */
  hrefFor?: (value: string) => ListParams | undefined;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {options.map((o, i) => (
        <Link
          key={o.value}
          href={listHref(basePath, params, {
            ...(hrefFor?.(o.value) ?? { [name]: i === 0 ? undefined : o.value }),
            page: undefined,
          })}
          className={pillClass(o.value === value)}
          scroll={false}
        >
          {o.label}
          {o.count != null && <span className="tabular-nums opacity-80">{o.count}</span>}
        </Link>
      ))}
    </div>
  );
}
