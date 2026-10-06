import { HistoryCard } from "@/components/admin/HistoryCard";
import { PageHeader } from "@/components/AppShell";
import { SupportComposer } from "@/components/SupportComposer";
import { SupportConversation } from "@/components/SupportConversation";
import { Card } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { adminGetSupportThread } from "@/lib/services";
import { requireRole, requireUser } from "@/lib/session";
import { replySupportAction, resolveSupportAction, uploadSupportImageAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminSupportThread({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const threadId = Number(id);
  const [admin, t, locale, thread] = await Promise.all([
    requireUser(),
    getT(),
    getLocale(),
    adminGetSupportThread(threadId),
  ]);
  const resolved = thread.status === "resolved";

  return (
    <div>
      <PageHeader
        title={thread.user?.name ?? t.support.adminTitle}
        subtitle={resolved ? t.support.resolvedNote : t.support.adminThreadSubtitle}
        actions={
          resolved ? (
            <span className="badge badge-gray">{t.support.statusResolved}</span>
          ) : (
            <form action={resolveSupportAction.bind(null, threadId)}>
              <button type="submit" className="btn btn-sm btn-outline">
                {t.support.resolve}
              </button>
            </form>
          )
        }
      />

      {thread.rating ? (
        <div className="mb-3 rounded-xl bg-[var(--primary-soft)] px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--primary)]">{t.support.ratingLabel}</span>
            <span className="text-[var(--accent)]" aria-hidden>
              {"★".repeat(thread.rating)}
              {"☆".repeat(5 - thread.rating)}
            </span>
          </div>
          {thread.feedback && <div className="mt-1 text-[var(--foreground)]">{thread.feedback}</div>}
        </div>
      ) : null}

      <Card className="overflow-hidden p-0">
        <SupportConversation
          messages={thread.messages ?? []}
          currentUserId={admin.id}
          emptyText={t.support.adminEmptyThread}
          locale={locale}
        />
        {!resolved && (
          <SupportComposer
            action={replySupportAction.bind(null, threadId)}
            uploadAction={uploadSupportImageAction}
            placeholder={t.support.replyPlaceholder}
            sendLabel={t.support.send}
            attachLabel={t.messages.attachImage}
            quickReplies={t.support.quickReplies}
            quickRepliesLabel={t.support.quickRepliesLabel}
          />
        )}
      </Card>

      <div className="mt-6">
        <HistoryCard subjectType="support_thread" subjectId={threadId} />
      </div>
    </div>
  );
}
