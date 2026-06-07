import Link from "next/link";
import { listConversations, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";

/**
 * Renders a link to the chat for a booking. The backend creates a conversation
 * when a booking is accepted / an open request is claimed, so we resolve it by
 * matching `booking_id` across the user's conversations. Falls back to the
 * messages inbox if no thread exists yet. Best-effort: failures degrade to /messages.
 */
export async function BookingChatLink({
  bookingId,
  className = "btn btn-outline btn-sm",
}: {
  bookingId: number;
  className?: string;
}) {
  const t = await getT();
  const conversations = await listConversations()
    .then(pickArray)
    .catch(() => []);
  const convo = conversations.find((c) => c.booking_id === bookingId);
  const href = convo ? `/messages/${convo.id}` : "/messages";

  return (
    <Link href={href} className={className}>
      {convo ? t.messages.openChat : t.messages.title}
    </Link>
  );
}
