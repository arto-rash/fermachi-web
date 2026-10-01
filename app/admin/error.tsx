"use client";

import { useEffect } from "react";
import { useT } from "@/components/LocaleProvider";

/**
 * Error boundary for the whole admin area.
 *
 * Without one, any server-side throw here renders Next's own black
 * "This page couldn't load" screen — which is what an admin saw after clicking
 * a notification for a listing the seller had since withdrawn. That specific
 * case is handled properly now, but a moderation queue reaches enough of the
 * API that it should degrade into the app's own chrome rather than fall out of
 * it entirely.
 *
 * `unstable_retry` re-fetches and re-renders the boundary's children; `reset`
 * would only re-render, which is useless when the failure was the fetch.
 */
export default function AdminError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  const t = useT();

  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6">
      <h2 className="text-base font-semibold">{t.errorBoundary.title}</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">{t.errorBoundary.body}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-[var(--muted)]">{error.digest}</p>}
      <button type="button" onClick={() => unstable_retry()} className="btn btn-primary mt-4">
        {t.errorBoundary.retry}
      </button>
    </div>
  );
}
