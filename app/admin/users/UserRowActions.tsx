"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { reactivateUserAction, suspendUserAction } from "./actions";

export function UserRowActions({
  userId,
  active,
  deleted = false,
}: {
  userId: number;
  active: boolean;
  /** Soft-deleted account: there is nothing left to act on. */
  deleted?: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const [pending, start] = useTransition();

  // Deleting an account scrubs the name, email, phone and password before the
  // row is soft-deleted, so "restore" only ever produced an active account
  // called "Silinmiş hesab" that nobody could log into. The row survives for
  // the payment history that points at it, not as something to bring back.
  if (deleted) return null;

  function onClick() {
    start(async () => {
      const r = active ? await suspendUserAction(userId) : await reactivateUserAction(userId);
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }

  return (
    <button
      onClick={onClick}
      disabled={pending}
      className={`btn btn-sm ${active ? "btn-outline" : "btn-primary"} disabled:opacity-50`}
    >
      {pending ? "…" : active ? t.admin.users.suspend : t.admin.users.reactivate}
    </button>
  );
}
