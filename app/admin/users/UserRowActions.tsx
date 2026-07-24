"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { reactivateUserAction, restoreUserAction, suspendUserAction } from "./actions";

export function UserRowActions({
  userId,
  active,
  deleted = false,
}: {
  userId: number;
  active: boolean;
  /** Soft-deleted account → the only action is Restore. */
  deleted?: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const [pending, start] = useTransition();
  function onClick() {
    start(async () => {
      const r = deleted
        ? await restoreUserAction(userId)
        : active
          ? await suspendUserAction(userId)
          : await reactivateUserAction(userId);
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }
  const label = deleted ? t.admin.users.restore : active ? t.admin.users.suspend : t.admin.users.reactivate;
  return (
    <button
      onClick={onClick}
      disabled={pending}
      className={`btn btn-sm ${active && !deleted ? "btn-outline" : "btn-primary"} disabled:opacity-50`}
    >
      {pending ? "…" : label}
    </button>
  );
}
