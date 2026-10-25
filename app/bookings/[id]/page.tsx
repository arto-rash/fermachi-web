import { notFound } from "next/navigation";
import { tService } from "@/lib/i18n";
import { getT } from "@/lib/locale";
import { PageHeader } from "@/components/AppShell";
import { getBooking, getContact, getTractorCatalog, listConversations, pickArray } from "@/lib/services";
import { workPhoto } from "@/lib/photos";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { BookingDetailView } from "./BookingDetailView";
import { TractorJobView } from "./TractorJobView";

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

  if (booking.kind === "tractor_job") {
    // OFFERS (disabled): the offers and the owner's driver candidates were loaded here.
    // A tractor owner who can't take an open job is pointed to WhatsApp.
    // The farmer paying by bank transfer needs our account details.
    const paying = booking.my_role === "customer" && ["awaiting_funding", "awaiting_bank", "cancelled"].includes(booking.stage ?? "");
    const contact =
      (booking.stage === "open" && booking.my_role !== "customer") || paying ? await getContact().catch(() => null) : null;
    const bank = paying && contact
      ? {
          bank_name: contact.bank_name ?? null,
          bank_iban: contact.bank_iban ?? null,
          bank_recipient: contact.bank_recipient ?? null,
          bank_voen: contact.bank_voen ?? null,
        }
      : null;
    // The work's uploaded photo, if an admin set one (best-effort).
    const uploaded = await getTractorCatalog()
      .then((c) => c.data.find((s) => s.category_id === booking.category?.id)?.image_url ?? null)
      .catch(() => null);
    const t = await getT();
    return (
      <div>
        {/* The work's name, not the internal reference. */}
        <PageHeader title={tService(t, booking.category?.slug, booking.category?.name)} />
        <TractorJobView
          booking={booking}
          me={user}
          conversationId={conversationId}
          whatsapp={booking.stage === "open" ? contact?.whatsapp || contact?.phone || null : null}
          bank={bank}
          photo={workPhoto(booking.category?.slug, uploaded)}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={`#${booking.reference}`} />
      <BookingDetailView booking={booking} meId={user.id} conversationId={conversationId} />
    </div>
  );
}
