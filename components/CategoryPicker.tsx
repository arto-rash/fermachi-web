"use client";

import { useMemo, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { tListingType, tService } from "@/lib/i18n";
import type { Category } from "@/lib/api-types";

/**
 * Category chooser for the taxonomy tree (Gübrə › Kaliumlu › Kalium sulfat) –
 * the web twin of mobile's components/CategoryPicker.tsx:
 * - Search first: typing filters EVERY node and shows the full path, so
 *   "kalium" jumps straight to the leaf with zero clicks.
 * - Otherwise drill one level at a time, with a breadcrumb row to step back.
 * - A branch is itself pickable via the "Hamısı: X" row: a seller of mixed
 *   fertilizers should not be forced to lie with a leaf.
 */
export function CategoryPicker({
  categories,
  selectedId,
  onPick,
}: {
  /** Root categories with `children` nested (three levels max). */
  categories: Category[];
  selectedId: number | null;
  /** Fired with the picked node and its full path (root first). */
  onPick: (category: Category, path: Category[]) => void;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  // Drill trail, root first. Empty = the root level.
  const [trail, setTrail] = useState<Category[]>([]);

  // Flat index of every node with its path, for search.
  const allNodes = useMemo(() => {
    const out: { node: Category; path: Category[] }[] = [];
    const walk = (nodes: Category[], path: Category[]) => {
      for (const n of nodes) {
        out.push({ node: n, path: [...path, n] });
        if (n.children?.length) walk(n.children, [...path, n]);
      }
    };
    walk(categories, []);
    return out;
  }, [categories]);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return null;
    return allNodes
      .filter(
        ({ node }) =>
          tService(t, node.slug, node.name).toLowerCase().includes(q) ||
          node.name.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [allNodes, q, t]);

  const level = trail.length ? trail[trail.length - 1].children ?? [] : categories;
  const current = trail.length ? trail[trail.length - 1] : null;

  function pick(node: Category, path: Category[]) {
    setQuery("");
    onPick(node, path);
  }

  return (
    <div className="space-y-2">
      <input
        className="input"
        placeholder={t.owner.fleet.categorySearch}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {results ? (
        // Search mode: full-path rows, a click picks regardless of depth.
        results.length === 0 ? (
          <p className="py-3 text-center text-sm text-[var(--muted)]">
            {t.owner.fleet.categoryNoMatch}
          </p>
        ) : (
          <div className="space-y-1.5">
            {results.map(({ node, path }) => (
              <Row
                key={node.id}
                active={selectedId === node.id}
                onClick={() => pick(node, path)}
                title={tService(t, node.slug, node.name)}
                subtitle={
                  path.length > 1
                    ? path
                        .slice(0, -1)
                        .map((p) => tService(t, p.slug, p.name))
                        .join(" › ")
                    : undefined
                }
              />
            ))}
          </div>
        )
      ) : (
        <div className="space-y-1.5">
          {/* Breadcrumb back row while drilled in. */}
          {current && (
            <button
              type="button"
              onClick={() => setTrail((tr) => tr.slice(0, -1))}
              className="flex items-center gap-1.5 py-1.5 text-sm font-bold text-[var(--primary)]"
            >
              <span aria-hidden>‹</span>
              {trail.map((c) => tService(t, c.slug, c.name)).join(" › ")}
            </button>
          )}

          {/* The branch itself, pickable ("Hamısı: Gübrə"). */}
          {current && (
            <Row
              active={selectedId === current.id}
              onClick={() => pick(current, trail)}
              title={t.owner.fleet.categoryAll(tService(t, current.slug, current.name))}
              emphasized
            />
          )}

          {level.map((c) => {
            const hasKids = !!c.children?.length;
            return (
              <Row
                key={c.id}
                active={selectedId === c.id}
                onClick={() =>
                  hasKids ? setTrail((tr) => [...tr, c]) : pick(c, [...trail, c])
                }
                title={tService(t, c.slug, c.name)}
                // At the root level the type disambiguates (the form has no
                // separate type field – it derives from the category).
                subtitle={trail.length === 0 ? tListingType(t, c.type) : undefined}
                chevron={hasKids}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function Row({
  title,
  subtitle,
  active,
  emphasized = false,
  chevron = false,
  onClick,
}: {
  title: string;
  subtitle?: string;
  active: boolean;
  emphasized?: boolean;
  chevron?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-xl border px-4 py-2.5 text-left transition-colors ${
        active
          ? "border-[var(--primary)] bg-[var(--primary-soft)]"
          : "border-[var(--border)] bg-[var(--card)] hover:bg-[var(--border-soft)]"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-sm ${
            active || emphasized
              ? "font-bold text-[var(--primary)]"
              : "font-semibold text-[var(--foreground)]"
          }`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="block truncate text-xs text-[var(--muted)]">{subtitle}</span>
        )}
      </span>
      {chevron ? (
        <span aria-hidden className="text-[var(--muted)]">
          ›
        </span>
      ) : active ? (
        <span aria-hidden className="text-[var(--primary)]">
          ✓
        </span>
      ) : null}
    </button>
  );
}
