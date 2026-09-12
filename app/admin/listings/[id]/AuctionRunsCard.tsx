"use client";

/**
 * How many times this lot may go to auction, and the way past the house limit.
 *
 * A seller is blocked at three runs. Raising it is an admin decision, recorded
 * against the listing with who did it, so "why does this lot have five tries"
 * has an answer months later.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui";
import { setAuctionRunsAction } from "../actions";

export function AuctionRunsCard({
  listingId,
  used,
  allowed,
  labels,
}: {
  listingId: number;
  used: number;
  allowed: number;
  labels: { title: string; hint: string; allowed: string; save: string; reset: string; used: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [value, setValue] = useState(String(allowed));
  const [error, setError] = useState<string | null>(null);

  function save(next: number | null) {
    setError(null);
    start(async () => {
      const res = await setAuctionRunsAction(listingId, next);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <Card className="mt-4 p-4 space-y-3">
      <div>
        <div className="text-sm font-semibold">{labels.title}</div>
        <p className="text-[11px] text-[var(--muted)]">{labels.hint}</p>
      </div>

      <div className="text-sm">{labels.used}</div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">{labels.allowed}</span>
          <input
            type="number"
            min={Math.max(1, used)}
            max={20}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="input w-28"
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          disabled={pending || !value}
          onClick={() => save(Number(value))}
        >
          {labels.save}
        </button>
        <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => save(null)}>
          {labels.reset}
        </button>
      </div>

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
    </Card>
  );
}
