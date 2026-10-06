import { Avatar, Card, CardHeader } from "@/components/ui";
import { activityDetail } from "@/lib/admin-activity";
import { fmtDateTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminActivity } from "@/lib/services";

/**
 * What admins have done to one record (a listing, a user, a support thread…),
 * newest first, from the action log. Renders nothing if the log can't be read.
 */
export async function HistoryCard({ subjectType, subjectId }: { subjectType: string; subjectId: number }) {
  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    adminActivity({ subject_type: subjectType, subject_id: subjectId, per_page: 15 }).catch(() => null),
  ]);
  if (!res) return null;
  const items = res.data ?? [];

  return (
    <Card>
      <CardHeader title={t.admin.history.title} />
      {items.length === 0 ? (
        <div className="px-5 py-6 text-sm text-[var(--muted)]">{t.admin.history.empty}</div>
      ) : (
        <ol className="divide-y divide-[var(--border)]">
          {items.map((a) => {
            const detail = activityDetail(a, t);
            return (
              <li key={a.id} className="flex gap-3 px-5 py-3">
                <Avatar name={a.actor?.name ?? "?"} src={a.actor?.avatar_url} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{t.admin.activity.action[a.action] ?? a.action}</div>
                  {detail && <div className="mt-0.5 text-sm text-[var(--muted)] break-words">{detail}</div>}
                  <div className="mt-0.5 text-xs text-[var(--muted)]">
                    {a.actor?.name ?? "–"} · {fmtDateTime(a.created_at, locale)}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
