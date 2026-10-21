"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Card, Icon } from "@/components/ui";
import { setRoleAction } from "@/app/tractor/actions";

/**
 * Tractors on an account whose role isn't owner never match a job (only
 * owners see jobs). Say so, with the switch one tap away. Like the role
 * picker in Profil: an owner who still has to send documents goes to that
 * form first.
 */
export function BecomeOwner({ title, sub, action }: { title: string; sub: string; action: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function become() {
    setError(null);
    start(async () => {
      const r = await setRoleAction("owner");
      if (!r.ok) return setError(r.message);
      if (!["approved", "pending"].includes(r.ownerStatus ?? "")) return router.push("/tractor/owner");
      router.refresh();
    });
  }

  return (
    <Card className="mb-4 flex flex-col gap-3 p-4 min-[600px]:flex-row min-[600px]:items-center">
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon name="alert" size={22} className="mt-0.5 shrink-0 text-[var(--amber)]" />
        <div className="min-w-0">
          <div className="text-[15px] font-extrabold">{title}</div>
          <div className="text-sm text-[var(--subtle)]">{sub}</div>
          {error && <div className="mt-1 text-sm text-[var(--danger)]">{error}</div>}
        </div>
      </div>
      <button type="button" onClick={become} disabled={pending} className="btn btn-primary btn-sm shrink-0">
        {action}
      </button>
    </Card>
  );
}
