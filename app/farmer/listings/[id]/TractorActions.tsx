"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { deleteTractorAction } from "../actions";

export function TractorActions({ tractorId }: { tractorId: number }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  function onDelete() {
    if (!confirm(t.owner.fleet.deleteConfirm)) return;
    start(async () => {
      const r = await deleteTractorAction(tractorId);
      if (!r.ok) alert(r.message);
      else router.push("/farmer/listings");
    });
  }
  return (
    <button onClick={onDelete} disabled={pending} className="btn btn-danger disabled:opacity-50">
      {pending ? t.owner.fleet.removing : t.owner.tractor.delete}
    </button>
  );
}
