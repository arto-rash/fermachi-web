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
  defaultRequest = false,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
  initialListingId?: number | null;
  /** Open the "post a request" tab first (the only entry point now booking
   *  starts from the marketplace). */
  defaultRequest?: boolean;
}) {
  const t = useT();
  const [tab, setTab] = useState<"book" | "request">(defaultRequest ? "request" : "book");

  // Arriving from a marketplace selection: book that listing directly — no
  // picker, no Book/Request toggle.
  if (initialListingId != null) {
    return (
      <div className="space-y-4">
        <BookForm
          farms={farms}
          categories={categories}
          listings={listings}
          initialListingId={initialListingId}
        />
      </div>
    );
  }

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
        <BookForm farms={farms} categories={categories} listings={listings} />
      ) : (
        <RequestForm farms={farms} categories={categories} />
      )}
    </div>
  );
}
