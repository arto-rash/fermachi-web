import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Avatar, Chevron } from "@/components/ui";
import {
  getConversation,
  listMessages,
  markConversationRead,
  pickArray,
} from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Conversation, Message, User } from "@/lib/api-types";
import { Composer } from "./Composer";

export const dynamic = "force-dynamic";

function threadTitle(c: Conversation, meId: number, fallback: string): string {
  const others = (c.participants ?? []).filter((p) => p.id !== meId);
  if (others.length) return others.map((p) => p.name).join(", ");
  return c.subject || fallback;
}

export default async function ConversationThread({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;
  const conversationId = Number(id);

  let conversation: Conversation;
  let messages: Message[];
  try {
    [conversation, messages] = await Promise.all([
      getConversation(conversationId),
      listMessages(conversationId).then(pickArray),
    ]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  // Mark the thread read on open – best effort, never block render.
  await markConversationRead(conversationId).catch(() => undefined);

  // Backend returns newest-first; show oldest at top, newest at the bottom.
  const ordered = [...messages].reverse();
  const title = threadTitle(conversation, user.id, t.messages.conversation);
  const others = (conversation.participants ?? []).filter((p) => p.id !== user.id);

  return (
    // Fill the dynamic viewport (dvh tracks the mobile keyboard/URL-bar) so the
    // composer is always on screen instead of being pushed below the fold.
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100dvh-6.5rem)] min-h-[24rem]">
      <div className="text-sm text-[var(--muted)] mb-2 shrink-0">
        <Link
          href="/messages"
          className="inline-flex items-center gap-1 hover:text-[var(--foreground)]"
        >
          <Chevron dir="left" size={15} /> {t.messages.back}
        </Link>
      </div>

      <Card className="flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={others[0]?.name ?? title} color="#1f6b3a" size={40} />
            <div className="min-w-0">
              <div className="font-semibold leading-tight truncate">{title}</div>
              <div className="text-xs text-[var(--muted)] truncate">
                {others.map((p) => p.name).join(", ") || "–"}
              </div>
            </div>
          </div>
          {conversation.booking_id && (
            <Link
              href={`/farmer/bookings/${conversation.booking_id}`}
              className="btn btn-outline btn-sm shrink-0"
            >
              {t.messages.viewBooking}
            </Link>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 space-y-3 bg-[#fafbf8]">
          {ordered.length === 0 ? (
            <div className="text-center text-sm text-[var(--muted)] py-12">
              {t.messages.emptyThread}
            </div>
          ) : (
            ordered.map((m) => (
              <Bubble
                key={m.id}
                message={m}
                mine={m.sender_id === user.id}
                sender={m.sender}
                youLabel={t.messages.you}
                locale={locale}
              />
            ))
          )}
        </div>

        <Composer conversationId={conversationId} />
      </Card>
    </div>
  );
}

function Bubble({
  message,
  mine,
  sender,
  youLabel,
  locale,
}: {
  message: Message;
  mine: boolean;
  sender?: User;
  youLabel: string;
  locale: Locale;
}) {
  return (
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar name={sender?.name ?? "?"} color="#86927e" size={28} />}
      <div
        className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
          mine
            ? "bg-[var(--primary)] text-[var(--primary-foreground)] rounded-br-sm"
            : "bg-white border border-[var(--border)] rounded-bl-sm"
        }`}
      >
        {!mine && sender && (
          <div className="text-[11px] font-semibold text-[var(--primary)] mb-0.5">
            {sender.name}
          </div>
        )}
        <div className="whitespace-pre-wrap break-words">{message.body}</div>
        <div
          className={`text-[10px] mt-1 text-right ${
            mine ? "text-white/70" : "text-[var(--muted)]"
          }`}
        >
          {mine ? `${youLabel} · ` : ""}
          {fmtTime(message.created_at, locale)}
        </div>
      </div>
    </div>
  );
}
