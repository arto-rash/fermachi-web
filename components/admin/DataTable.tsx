import Link from "next/link";
import type { ReactNode } from "react";
import { Card, Chevron } from "@/components/ui";
import { Pagination, type PageMeta } from "@/components/Pagination";
import { listHref, type ListParams } from "@/lib/pagination";
import { ClickableRow } from "./ClickableRow";

export type Column<R> = {
  key: string;
  header: ReactNode;
  cell: (row: R) => ReactNode;
  align?: "right";
  /** Server sort key; the header becomes a link that toggles it. */
  sort?: string;
  /** Left out of the phone card (the first column is always shown). */
  hideOnPhone?: boolean;
  /** Extra cell classes (e.g. a width). */
  className?: string;
  /** Holds its own buttons or links: raised above the row's link. */
  interactive?: boolean;
};

/**
 * The admin list: a table from 640px, a stack of cards on a phone. Rows link
 * to their record (the first cell carries the link and stretches it over the
 * row, so action buttons in other cells stay clickable). Sorting and paging
 * are server-side and live in the URL, like search and the filter pills.
 */
export function DataTable<R>({
  columns,
  rows,
  rowKey,
  rowHref,
  meta,
  basePath,
  params,
  empty,
  labels,
}: {
  columns: Column<R>[];
  rows: R[];
  rowKey: (row: R) => string | number;
  rowHref?: (row: R) => string | null;
  meta?: PageMeta;
  basePath: string;
  /** The page's current filters (q, status, sort, dir…). */
  params: ListParams;
  empty: ReactNode;
  labels: { prev: string; next: string; summary: (from: number, to: number, total: number) => string };
}) {
  const sortHref = (key: string) => {
    const on = params.sort === key;
    const dir = on && params.dir !== "asc" ? "asc" : "desc";
    return listHref(basePath, params, { sort: key, dir, page: undefined });
  };
  const [first, ...rest] = columns;

  // On the phone cards the link stretches over its <li>. In the table the row
  // itself is clickable (ClickableRow): a stretched link inside a <tr> covers
  // the whole table in older Safari.
  const primary = (row: R, stretch: boolean) => {
    const href = rowHref?.(row);
    return href ? (
      <Link href={href} className={stretch ? "after:absolute after:inset-0 after:content-['']" : undefined}>
        {first.cell(row)}
      </Link>
    ) : (
      first.cell(row)
    );
  };

  return (
    <Card className="overflow-hidden">
      {rows.length === 0 ? (
        <div className="p-10 text-center text-sm text-[var(--muted)]">{empty}</div>
      ) : (
        <>
          {/* Phone: one card per row. */}
          <ul className="divide-y divide-[var(--border)] sm:hidden">
            {rows.map((row) => (
              <li key={rowKey(row)} className="relative px-4 py-3 has-[a:active]:bg-[var(--border-soft)]">
                <div className="min-w-0">{primary(row, true)}</div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  {rest
                    .filter((c) => !c.hideOnPhone)
                    .map((c) => (
                      <div key={c.key} className="contents">
                        <dt className="text-[var(--muted)]">{c.header}</dt>
                        <dd className={`min-w-0 text-right ${c.interactive ? "relative z-10" : ""}`}>{c.cell(row)}</dd>
                      </div>
                    ))}
                </dl>
              </li>
            ))}
          </ul>

          {/* From 640px: the table. */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className={`px-4 py-3 font-medium ${c.align === "right" ? "text-right" : ""}`}>
                      {c.sort ? (
                        <Link href={sortHref(c.sort)} scroll={false} className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
                          {c.header}
                          {params.sort === c.sort && <Chevron dir={params.dir === "asc" ? "up" : "down"} size={12} />}
                        </Link>
                      ) : (
                        c.header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((row) => (
                  <ClickableRow key={rowKey(row)} href={rowHref?.(row)} className="hover:bg-[var(--border-soft)]">
                    {columns.map((c, i) => (
                      <td
                        key={c.key}
                        className={`px-4 py-3 align-middle ${c.align === "right" ? "text-right" : ""} ${c.interactive ? "relative z-10" : ""} ${c.className ?? ""}`}
                      >
                        {i === 0 ? primary(row, false) : c.cell(row)}
                      </td>
                    ))}
                  </ClickableRow>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pagination meta={meta} basePath={basePath} params={params} labels={labels} />
    </Card>
  );
}
