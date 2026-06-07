import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, Avatar, Empty } from "@/components/ui";
import { listConversations, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { relative } from "@/lib/format";
import type { Conversation, User } from "@/lib/api-types";

export const dynamic = "force-dynamic";

/** Title for a thread: the subject, else the other participants' names. */
function threadTitle(c: Conversation, meId: number, fallback: string): string {
  if (c.subject) return c.subject;
  const others = (c.participants ?? []).filter((p) => p.id !== meId);
  if (others.length) return others.map((p) => p.name).join(", ");
  return fallback;
}

function counterparty(c: Conversation, meId: number): User | undefined {
  return (c.participants ?? []).find((p) => p.id !== meId);
}

export default async function MessagesPage() {
  const [user, t, locale, res] = await Promise.all([
    requireUser(),
    getT(),
    getLocale(),
    listConversations(),
  ]);
  const conversations = pickArray(res).sort(
    (a, b) =>
      (b.last_message_at ? +new Date(b.last_message_at) : 0) -
      (a.last_message_at ? +new Date(a.last_message_at) : 0),
  );

  return (
    <div>
      <PageHeader
        title={t.messages.title}
        subtitle={
          conversations.length ? t.messages.countN(conversations.length) : t.messages.subtitle
        }
      />

      {conversations.length === 0 ? (
        <Card className="p-12">
          <Empty title={t.messages.emptyList} hint={t.messages.emptyListHint} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y">
            {conversations.map((c) => {
              const other = counterparty(c, user.id);
              const title = threadTitle(c, user.id, t.messages.conversation);
              return (
                <li key={c.id}>
                  <Link
                    href={`/messages/${c.id}`}
                    className="flex items-center gap-3 px-4 py-3.5 hover:bg-[#f6f8f3] transition-colors"
                  >
                    <Avatar name={other?.name ?? title} color="#1f6b3a" size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium truncate">{title}</div>
                        <div className="text-[11px] text-[var(--muted)] shrink-0">
                          {c.last_message_at ? relative(c.last_message_at, locale) : ""}
                        </div>
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate mt-0.5">
                        {c.booking_id
                          ? `${t.messages.booking} #${c.booking_id}`
                          : other?.phone ?? t.messages.lastMessageNone}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
