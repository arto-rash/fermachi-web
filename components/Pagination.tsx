import Link from "next/link";
import { Chevron } from "./ui";

/** The `meta` block of a paginated API response (Laravel resource collection). */
export interface PageMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/**
 * URL-driven pager for server-rendered list pages. Renders nothing for a
 * single page. Prev/Next are real <Link>s that keep the page's other query
 * params (filters) and only swap `page`, so navigation stays shareable and
 * works without JS.
 */
export function Pagination({
  meta,
  basePath,
  params = {},
  pageParam = "page",
  labels,
}: {
  meta: PageMeta | undefined;
  basePath: string;
  /** Current filter params to preserve across pages (e.g. { status }). */
  params?: Record<string, string | number | undefined | null>;
  /** Query key holding the page number — a page with two tables needs two. */
  pageParam?: string;
  labels: {
    prev: string;
    next: string;
    summary: (from: number, to: number, total: number) => string;
  };
}) {
  if (!meta || meta.last_page <= 1) return null;

  const href = (page: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
    }
    sp.set(pageParam, String(page));
    return `${basePath}?${sp.toString()}`;
  };

  const cur = meta.current_page;
  const atStart = cur <= 1;
  const atEnd = cur >= meta.last_page;
  const arrow = (dir: "left" | "right") => <Chevron dir={dir} size={15} />;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-[var(--border)] text-sm">
      <div className="text-[var(--muted)] tabular-nums">
        {labels.summary(meta.from ?? 0, meta.to ?? 0, meta.total)}
      </div>
      <div className="flex items-center gap-2">
        {atStart ? (
          <span className="btn btn-outline btn-sm opacity-40 cursor-not-allowed pointer-events-none">
            {arrow("left")} <span className="hidden sm:inline">{labels.prev}</span>
          </span>
        ) : (
          <Link href={href(cur - 1)} className="btn btn-outline btn-sm">
            {arrow("left")} <span className="hidden sm:inline">{labels.prev}</span>
          </Link>
        )}
        <span className="text-[var(--muted)] tabular-nums px-1">
          {cur} / {meta.last_page}
        </span>
        {atEnd ? (
          <span className="btn btn-outline btn-sm opacity-40 cursor-not-allowed pointer-events-none">
            <span className="hidden sm:inline">{labels.next}</span> {arrow("right")}
          </span>
        ) : (
          <Link href={href(cur + 1)} className="btn btn-outline btn-sm">
            <span className="hidden sm:inline">{labels.next}</span> {arrow("right")}
          </Link>
        )}
      </div>
    </div>
  );
}
