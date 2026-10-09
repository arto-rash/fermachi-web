"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Card } from "@/components/ui";
import type { User } from "@/lib/api-types";
import { submitOwnerAction } from "../actions";

export function OwnerForm({ user }: { user: User }) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState(user.seller_profile?.business_name ?? "");
  const [voen, setVoen] = useState(user.seller_profile?.voen ?? "");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const status = user.owner_status ?? "none";

  function submit() {
    setError(null);
    start(async () => {
      const r = await submitOwnerAction({ business_name: name.trim(), voen: voen.trim() });
      if (!r.ok) return setError(r.message);
      setSent(true);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">{t.ownerSetup.intro}</p>
      {status === "rejected" && user.owner_rejection_reason && (
        <div className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{t.accountTypes.reason(user.owner_rejection_reason)}</div>
      )}
      {(sent || status === "pending") && (
        <div className="rounded-xl bg-[var(--amber-soft)] p-3 text-sm text-[var(--amber)]">{t.ownerSetup.sent}</div>
      )}
      <Card className="space-y-3 p-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.ownerSetup.businessName}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.ownerSetup.businessNamePlaceholder} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.ownerSetup.voen}</span>
          <input className="input" value={voen} onChange={(e) => setVoen(e.target.value)} inputMode="numeric" placeholder="1234567890" />
        </label>
      </Card>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={submit} disabled={pending || !name.trim() || !voen.trim()} className="btn btn-primary">
          {t.ownerSetup.submit}
        </button>
        <Link href="/equipment" className="btn btn-outline">
          {t.ownerSetup.myTractors}
        </Link>
      </div>
    </div>
  );
}
