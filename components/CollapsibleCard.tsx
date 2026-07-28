"use client";

import { useState, type ReactNode } from "react";
import { Card, Chevron } from "@/components/ui";

/**
 * A card whose body folds away. Detail tables (the visitor log) start closed so
 * the dashboard stays skimmable; the open state lives on the client, so
 * paginating inside keeps the card open across navigations when `defaultOpen`
 * is driven by the URL.
 */
export function CollapsibleCard({
  title,
  hint,
  badge,
  actions,
  defaultOpen = false,
  children,
}: {
  title: string;
  hint?: string;
  badge?: ReactNode;
  /** Rendered in the header, only while open (e.g. an export menu). */
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card>
      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2.5 text-left min-w-0"
        >
          <span className={`transition-transform ${open ? "rotate-90" : ""}`}>
            <Chevron dir="right" size={15} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold truncate">{title}</span>
            {hint && <span className="block text-xs text-[var(--muted)] truncate">{hint}</span>}
          </span>
          {badge}
        </button>
        {open && actions}
      </div>
      {open && <div className="border-t">{children}</div>}
    </Card>
  );
}
