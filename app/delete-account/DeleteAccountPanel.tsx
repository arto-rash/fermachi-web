"use client";

import { useState, useTransition } from "react";
import { deleteAccountAction } from "@/app/profile/actions";

export interface DeleteLabels {
  signedInAs: string;
  delete: string;
  confirm: string;
  confirmBtn: string;
  deleting: string;
  cancel: string;
}

/** The authenticated delete flow on the public /delete-account page: reuses the
 *  same server action as the profile Danger Zone (soft-close + clear session). */
export function DeleteAccountPanel({ labels, name }: { labels: DeleteLabels; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mt-6">
      <p className="mb-3 text-sm">
        {labels.signedInAs} <span className="font-semibold">{name}</span>
      </p>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="btn btn-danger w-full justify-center"
        >
          {labels.delete}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--danger)]">{labels.confirm}</p>
          {error && (
            <div className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--red)]">{error}</div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const res = await deleteAccountAction();
                  // On success the action redirects to /login; only errors return.
                  if (res && !res.ok) setError(res.message ?? "");
                })
              }
              className="btn btn-danger flex-1 justify-center disabled:opacity-60"
            >
              {pending ? labels.deleting : labels.confirmBtn}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="btn btn-outline flex-1 justify-center"
            >
              {labels.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
