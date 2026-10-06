import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card, Chevron } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminGetConversation, adminListConversationMessages, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

/** Pages of 50 messages; "Köhnə mesajlar" asks for one more. */
const MAX_PAGES = 20;

export default async function AdminConversationThread({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pages?: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;
  const cid = Number(id);
  if (!Number.isFinite(cid)) notFound();
  const pages = Math.min(MAX_PAGES, toPage((await searchParams).pages));

  const [t, locale, conversation, ...msgPages] = await Promise.all([
    getT(),
    getLocale(),
    adminGetConversation(cid),
    // The newest `pages` pages, fetched together.
    ...Array.from({ length: pages }, (_, i) => adminListConversationMessages(cid, i + 1)),
  ]);
  // API is newest-first; show oldest-first top-to-bottom.
  const messages = msgPages.flatMap((r) => pickArray(r)).reverse();
  const hasOlder = (msgPages[0]?.meta?.last_page ?? 1) > pages && pages < MAX_PAGES;
  const names = (conversation.participants ?? []).map((p) => p.name).filter(Boolean).join("  ↔  ") || t.messages.conversation;

  return (
    <div>
      <Link href="/admin/conversations" className="mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
        <Chevron dir="left" size={15} /> {t.support.convTitle}
      </Link>
      <PageHeader title={names} subtitle={t.support.convSub} />

      <Card className="overflow-hidden p-0">
        <div className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto p-4">
          {hasOlder && (
            <Link
              href={`/admin/conversations/${cid}?pages=${pages + 1}`}
              scroll={false}
              className="btn btn-outline btn-sm mx-auto mb-2"
            >
              {t.support.olderMessages}
            </Link>
          )}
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
