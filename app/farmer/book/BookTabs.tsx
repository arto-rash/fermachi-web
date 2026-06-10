"use client";

import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { BookForm } from "./BookForm";
import { RequestForm } from "./RequestForm";
import type { Category, Farm, Listing } from "@/lib/api-types";

export function BookTabs({
  farms,
  categories,
  listings,
  initialListingId = null,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
  initialListingId?: number | null;
}) {
  const t = useT();
  const [tab, setTab] = useState<"book" | "request">("book");

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-[var(--border)] bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("book")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "book"
              ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
              : "text-[var(--muted)] hover:bg-[#f0f3ec]"
          }`}
        >
          {t.request.tabBook}
        </button>
        <button
          type="button"
          onClick={() => setTab("request")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "request"
              ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
              : "text-[var(--muted)] hover:bg-[#f0f3ec]"
          }`}
        >
          {t.request.tabRequest}
        </button>
      </div>

      {tab === "book" ? (
        <BookForm
          farms={farms}
          categories={categories}
          listings={listings}
          initialListingId={initialListingId}
        />
      ) : (
        <RequestForm farms={farms} categories={categories} />
      )}
    </div>
  );
}
