import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Empty, Icon } from "@/components/ui";
import { PageHeader } from "@/components/AppShell";
import {
  getConversation,
  listMessages,
  markConversationRead,
  pickArray,
} from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtTime, fmtDate, bakuDayKey } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Conversation, Message, User } from "@/lib/api-types";
import { Composer } from "./Composer";
import { ThreadScroll } from "./ThreadScroll";
import { threadTitle } from "../conversations";

export const dynamic = "force-dynamic";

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
  const group = (conversation.participants ?? []).length > 2;

  // WhatsApp-style day separators: Today / Yesterday / the date.
  const todayKey = bakuDayKey(new Date().toISOString());
  const yesterdayKey = bakuDayKey(new Date(Date.now() - 86_400_000).toISOString());
  const dayLabel = (iso: string) => {
    const k = bakuDayKey(iso);
    if (k === todayKey) return t.messages.today;
    if (k === yesterdayKey) return t.messages.yesterday;
    return fmtDate(iso, locale);
  };

  return (
    // Full screen on a phone, as in the app (the tab bar steps aside, see
    // .hide-tab-bar). On a laptop it is the right pane of the split view and
    // fills it (the layout sets the height). The heights keep the composer on
    // screen (dvh tracks the keyboard and URL bar).
    <div className="hide-tab-bar -mx-4 -mb-28 flex h-[calc(100dvh-64px)] min-h-[24rem] max-w-3xl flex-col min-[600px]:mx-auto min-[600px]:-mb-8 lg:mb-0 lg:h-full lg:min-h-0 lg:max-w-none">
      <PageHeader title={title} />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:shadow-[var(--shadow-card)]">
        {/* A chat about an order links back to it. */}
        {conversation.booking_id && (
          <div className="flex shrink-0 justify-end border-b border-[var(--border)] px-4">
            <Link href={`/bookings/${conversation.booking_id}`} className="flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--primary)]">
              <Icon name="receipt" size={16} />
              {t.messages.viewBooking}
            </Link>
          </div>
        )}

        <ThreadScroll className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[var(--background)] p-4" bottomKey={ordered.length}>
          {ordered.length === 0 ? (
            <Empty icon="chat" title={t.messages.emptyThread} />
          ) : (
            ordered.map((m, i) => {
              const prev = ordered[i - 1];
              const newDay = !prev || bakuDayKey(prev.created_at) !== bakuDayKey(m.created_at);
              return (
                <Fragment key={m.id}>
                  {newDay && <DaySeparator label={dayLabel(m.created_at)} />}
                  <Bubble message={m} mine={m.sender_id === user.id} sender={m.sender} locale={locale} group={group} />
                </Fragment>
              );
            })
          )}
        </ThreadScroll>

        <Composer conversationId={conversationId} />
      </div>
    </div>
  );
}

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="flex justify-center py-1">
      <span className="rounded-full bg-[var(--border-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--muted)]">{label}</span>
    </div>
  );
}

/** The app's ChatBubble: green and mine on the right, card-coloured on the
 *  left with the sender's photo; the corner on the speaker's side is tight. */
function Bubble({ message, mine, sender, locale, group }: { message: Message; mine: boolean; sender?: User; locale: Locale; group: boolean }) {
  return (
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar name={sender?.name ?? "?"} src={sender?.avatar_url} size={28} />}
      <div
        className={`max-w-[78%] rounded-[14px] px-[13px] py-[9px] text-[15px] ${
          mine
            ? "rounded-br-[4px] bg-[var(--primary)] text-[var(--primary-foreground)]"
            : "rounded-bl-[4px] border border-[var(--border)] bg-[var(--card)]"
        }`}
      >
        {/* A job chat has three people: say who's talking. */}
        {group && !mine && sender && <div className="mb-0.5 text-xs font-bold text-[var(--primary)]">{sender.name}</div>}
        {message.attachment_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={message.attachment_url} alt="" className={`max-w-[220px] rounded-[10px] ${message.body ? "mb-1.5" : ""}`} />
        )}
        {message.body && <div className="whitespace-pre-wrap break-words">{message.body}</div>}
        <div className={`mt-0.5 text-right text-[10px] ${mine ? "opacity-70" : "text-[var(--muted)]"}`}>
          {fmtTime(message.created_at, locale)}
        </div>
      </div>
    </div>
  );
}
