"use client";

import { useState, useTransition } from "react";
import { approveListingAction, rejectListingAction } from "./actions";

export function ListingModerationActions({
  id,
  labels,
}: {
  id: number;
  labels: { approve: string; reject: string; reason: string };
}) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (rejecting) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            await rejectListingAction(id, reason);
            setRejecting(false);
            setReason("");
          });
        }}
        className="flex items-center gap-2 justify-end"
      >
        <input
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={labels.reason}
          className="border rounded px-2 py-1 text-sm w-48"
        />
        <button type="submit" disabled={pending} className="btn btn-sm btn-outline">
          {labels.reject}
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-2 justify-end">
      <button disabled={pending} onClick={() => start(() => approveListingAction(id))} className="btn btn-sm">
        {labels.approve}
      </button>
      <button disabled={pending} onClick={() => setRejecting(true)} className="btn btn-sm btn-outline">
        {labels.reject}
      </button>
    </div>
  );
}
