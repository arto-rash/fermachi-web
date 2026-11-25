"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { markTestUserAction } from "./actions";

/** Mark a staff/test account: it drops out of the counts, statistics and exports. */
export function TestAccountToggle({ userId, isTest }: { userId: number; isTest: boolean }) {
  const router = useRouter();
  const t = useT();
  const [pending, start] = useTransition();

  function onClick() {
    start(async () => {
      const r = await markTestUserAction(userId, !isTest);
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }

  return (
    <button
      onClick={onClick}
      disabled={pending}
      title={t.admin.users.testHint}
      className="btn btn-sm btn-outline disabled:opacity-50"
    >
      {pending ? "…" : isTest ? t.admin.users.unmarkTest : t.admin.users.markTest}
    </button>
  );
}
