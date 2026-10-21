import { PageHeader } from "@/components/AppShell";
import { ContactCard } from "@/components/ContactCard";
import { SupportComposer } from "@/components/SupportComposer";
import { SupportConversation } from "@/components/SupportConversation";
import { SupportRatePrompt } from "@/components/SupportRatePrompt";
import { Card } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { getContact, getSupportThread } from "@/lib/services";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { sendSupportMessageAction, uploadSupportImageAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const [user, t, locale, contact] = await Promise.all([getCurrentUser(), getT(), getLocale(), getContact().catch(() => null)]);
  if (!user) {
    return (
      <div className="space-y-4">
        <PageHeader title={t.support.title} subtitle={t.support.subtitle} />
        {contact && <ContactCard contact={contact} title={t.support.contactTitle} />}
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-[var(--muted)]">{t.support.guestHint}</p>
          <Link href="/login?next=/support" className="btn btn-primary btn-sm">
            {t.login.signIn}
          </Link>
        </Card>
      </div>
    );
  }
  const thread = await getSupportThread();

  return (
    <div className="space-y-4">
      <PageHeader title={t.support.title} subtitle={t.support.subtitle} />
      {contact && <ContactCard contact={contact} title={t.support.contactTitle} />}
      <Card className="overflow-hidden p-0">
        <SupportConversation
          messages={thread.messages ?? []}
          currentUserId={user.id}
          emptyText={t.support.emptyHint}
          locale={locale}
        />
        {thread.status === "resolved" ? (
          thread.rating ? null : <SupportRatePrompt />
        ) : (
          <SupportComposer
            action={sendSupportMessageAction}
            uploadAction={uploadSupportImageAction}
            placeholder={t.support.inputPlaceholder}
            sendLabel={t.support.send}
            attachLabel={t.messages.attachImage}
          />
        )}
      </Card>
    </div>
  );
}
