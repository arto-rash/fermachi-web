import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { getBooking, listConversations, pickArray } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { BookingDetailView } from "./BookingDetailView";

export const dynamic = "force-dynamic";

/** One order for both sides, as in the app: the customer funds, confirms and
 *  reviews; the provider accepts, negotiates, starts and completes. */
export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  let booking;
  try {
    booking = await getBooking(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  // The chat thread is created on accept; prefer the booking's own id, else
  // look it up (an older API). Best-effort: no thread hides the button.
  let conversationId = booking.conversation_id ?? null;
  if (conversationId == null) {
    const convos = await listConversations().then(pickArray).catch(() => []);
    conversationId = convos.find((c) => c.booking_id === booking.id)?.id ?? null;
  }

  return (
    <div>
      <PageHeader title={`#${booking.reference}`} />
      <BookingDetailView booking={booking} meId={user.id} conversationId={conversationId} />
    </div>
  );
}
