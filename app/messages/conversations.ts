import { cache } from "react";
import { listConversations, pickArray } from "@/lib/services";
import { relative } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Conversation, User } from "@/lib/api-types";
import type { ConversationRow } from "./ConversationRows";

/** Title for a thread: the other participants' names (messaging is person-to-person). */
export function threadTitle(c: Conversation, meId: number, fallback: string): string {
  const others = (c.participants ?? []).filter((p) => p.id !== meId);
  if (others.length) return others.map((p) => p.name).join(", ");
  return c.subject || fallback;
}

function counterparty(c: Conversation, meId: number): User | undefined {
  return (c.participants ?? []).find((p) => p.id !== meId);
}

/** One page of conversations, newest activity first (deduped within a request). */
export const getConversations = cache(async (page: number, perPage: number) => {
  const res = await listConversations({ page, per_page: perPage });
  const items = pickArray(res).sort(
    (a, b) =>
      (b.last_message_at ? +new Date(b.last_message_at) : 0) -
      (a.last_message_at ? +new Date(a.last_message_at) : 0),
  );
  return { items, meta: res.meta };
});

/** The row's second line: the newest message ("Sən: …", or a photo), as in the app. */
function preview(c: Conversation, meId: number, labels: { me: string; photo: string }): string {
  const m = c.last_message;
  if (!m) return "";
  const text = m.body?.trim() || (m.has_attachment ? labels.photo : "");
  if (!text) return "";
  return m.sender_id === meId ? `${labels.me}: ${text}` : text;
}

/** What a list row shows, worked out on the server. */
export function toRows(
  items: Conversation[],
  meId: number,
  fallback: string,
  locale: Locale,
  labels: { me: string; photo: string },
): ConversationRow[] {
  return items.map((c) => {
    const other = counterparty(c, meId);
    const title = threadTitle(c, meId, fallback);
    return {
      id: c.id,
      title,
      subtitle: preview(c, meId, labels),
      avatarName: other?.name ?? title,
      avatarSrc: other?.avatar_url ?? null,
      unread: c.unread_count ?? 0,
      time: c.last_message_at ? relative(c.last_message_at, locale) : "",
    };
  });
}
