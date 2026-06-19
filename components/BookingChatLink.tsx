import Link from "next/link";
import { listConversations, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";

/**
 * Renders a link to the chat for a booking. The backend creates a shared,
 * per-user-pair conversation when a booking is accepted / an open request is
 * claimed and exposes it as `booking.conversation_id`. Prefer that; fall back to
 * the older match-by-`booking_id` lookup for an un-updated API. Best-effort:
 * failures degrade to the /messages inbox.
 */
export async function BookingChatLink({
  bookingId,
  conversationId,
  className = "btn btn-outline btn-sm",
}: {
  bookingId: number;
  conversationId?: number | null;
  className?: string;
}) {
  const t = await getT();
  let id = conversationId ?? null;
  if (id == null) {
    const conversations = await listConversations()
      .then(pickArray)
      .catch(() => []);
    id = conversations.find((c) => c.booking_id === bookingId)?.id ?? null;
  }
  const href = id != null ? `/messages/${id}` : "/messages";

  return (
    <Link href={href} className={className}>
      {id != null ? t.messages.openChat : t.messages.title}
    </Link>
  );
}
