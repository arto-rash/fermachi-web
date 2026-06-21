import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminListSupport, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminSupportList() {
  await requireRole("admin");
  const [t, locale, res] = await Promise.all([getT(), getLocale(), adminListSupport()]);
  const threads = pickArray(res);

  return (
    <div>
      <PageHeader title={t.support.adminTitle} subtitle={t.support.openN(threads.length)} />

      <Card>
        {threads.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{t.support.adminEmpty}</div>
        ) : (
          <ul className="divide-y">
            {threads.map((th) => (
              <li key={th.id}>
                <Link href={`/admin/support/${th.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[#f6f8f3]">
                  <Avatar name={th.user?.name ?? "?"} color="#1f6b3a" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{th.user?.name ?? ""}</div>
                    <div className="truncate text-xs text-[var(--muted)]">{th.latest_message?.body ?? ""}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-xs text-[var(--muted)]">{th.last_message_at ? fmtTime(th.last_message_at, locale) : ""}</div>
                    {th.unread_count > 0 && <span className="badge badge-green">{th.unread_count}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
