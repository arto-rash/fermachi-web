"use client";

import { useMemo, useState } from "react";
import { CategoryPicker } from "@/components/CategoryPicker";
import { Icon, pillClass } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { tService } from "@/lib/i18n";
import type { Category } from "@/lib/api-types";

/** Root-to-leaf path of a node in the nested taxonomy (empty if not found). */
export function findCategoryPath(nodes: Category[], id: number | null): Category[] {
  if (id == null) return [];
  const walk = (list: Category[], path: Category[]): Category[] | null => {
    for (const n of list) {
      if (n.id === id) return [...path, n];
      const hit = n.children?.length ? walk(n.children, [...path, n]) : null;
      if (hit) return hit;
    }
    return null;
  };
  return walk(nodes, []) ?? [];
}

/**
 * Compact category selector shared by Discover and the open-request form: a pill
 * showing the current breadcrumb that opens a drill-down sheet (search-first,
 * one level per screen) — the same pattern as the mobile app, instead of a wall
 * of chips or a flat root-only dropdown.
 */
export function CategoryField({
  categories,
  value,
  onChange,
  allowAll = false,
  clearable = false,
  placeholder,
  variant = "field",
}: {
  categories: Category[];
  value: number | null;
  onChange: (id: number | null) => void;
  /** Show an "All categories" reset row in the sheet (browse), not forms. */
  allowAll?: boolean;
  /** Show an inline ✕ to clear the selection next to the pill. */
  clearable?: boolean;
  placeholder?: string;
  /** "pill": a small filter pill in a row (auctions), named after the pick. */
  variant?: "field" | "pill";
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const path = useMemo(() => findCategoryPath(categories, value), [categories, value]);
  const picked = value != null;
  const label =
    value != null && path.length
      ? path.map((c) => tService(t, c.slug, c.name)).join(" › ")
      : placeholder ?? t.discover.allCategories;

  const sheet = open && (
    <CategorySheet
      categories={categories}
      selectedId={value}
      allowAll={allowAll}
      allLabel={t.discover.allCategories}
      onPick={(id) => {
        onChange(id);
        setOpen(false);
      }}
      onClose={() => setOpen(false)}
    />
  );

  if (variant === "pill") {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className={pillClass(picked, true)}>
          <Icon name="options" size={13} className={picked ? "" : "text-[var(--muted)]"} />
          {picked && path.length ? tService(t, path[path.length - 1].slug, path[path.length - 1].name) : placeholder}
        </button>
        {sheet}
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-full border bg-[var(--card)] px-4 py-[11px] text-[13px] font-semibold hover:bg-[var(--border-soft)] ${
            picked ? "border-[var(--primary)] text-[var(--primary)]" : "border-[var(--border)] text-[var(--muted)]"
          }`}
        >
          <Icon name="funnel" size={15} />
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          <Icon name="chevronDown" size={16} className="text-[var(--muted)]" />
        </button>
        {clearable && picked && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t.map.clear}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:bg-[var(--border-soft)]"
          >
            <Icon name="close" size={18} />
          </button>
        )}
      </div>
      {sheet}
    </>
  );
}

/** Bottom sheet (mobile) / centered card (desktop) hosting the drill-down. */
function CategorySheet({
  categories,
  selectedId,
  allowAll,
  allLabel,
  onPick,
  onClose,
}: {
  categories: Category[];
  selectedId: number | null;
  allowAll: boolean;
  allLabel: string;
  onPick: (id: number | null) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[var(--card)] shadow-2xl ring-1 ring-black/5 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <div className="font-semibold">{allLabel}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="✕"
            className="grid h-9 w-9 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]"
          >
            ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {allowAll && (
            <button
              type="button"
              onClick={() => onPick(null)}
              className={`mb-2 flex w-full items-center gap-2 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                selectedId == null
                  ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--card)] hover:bg-[var(--border-soft)]"
              }`}
            >
              {allLabel}
            </button>
          )}
          <CategoryPicker
            categories={categories}
            selectedId={selectedId}
            onPick={(node) => onPick(node.id)}
          />
        </div>
      </div>
    </div>
  );
}
