import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card, Chevron } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminGetConversation, adminListConversationMessages, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminConversationThread({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const cid = Number(id);
  if (!Number.isFinite(cid)) notFound();

  const [t, locale, conversation, msgRes] = await Promise.all([
    getT(),
    getLocale(),
    adminGetConversation(cid),
    adminListConversationMessages(cid),
  ]);
  // API is newest-first; show oldest-first top-to-bottom.
  const messages = pickArray(msgRes).slice().reverse();
  const names = (conversation.participants ?? []).map((p) => p.name).filter(Boolean).join("  ↔  ") || t.messages.conversation;

  return (
    <div>
      <Link href="/admin/conversations" className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
        <Chevron dir="left" size={15} /> {t.support.convTitle}
      </Link>
      <PageHeader title={names} subtitle={t.support.convSub} />

      <Card className="overflow-hidden p-0">
        <div className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--muted)]">{t.messages.emptyThread}</div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="flex items-start gap-2">
                <Avatar name={m.sender?.name ?? "?"} src={m.sender?.avatar_url} color="#86927e" size={28} />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--primary)]">{m.sender?.name ?? ""}</div>
                  <div className="mt-0.5 inline-block max-w-full rounded-2xl rounded-tl-sm bg-[var(--border-soft)] px-3 py-2 text-sm">
                    {m.attachment_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.attachment_url} alt="" className={`max-w-[220px] rounded-lg ${m.body ? "mb-1.5" : ""}`} />
                    )}
                    {m.body && <div className="whitespace-pre-wrap break-words">{m.body}</div>}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--muted)]">{fmtTime(m.created_at, locale)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
