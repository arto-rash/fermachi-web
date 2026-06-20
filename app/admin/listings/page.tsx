import { PageHeader } from "@/components/AppShell";
import { Card } from "@/components/ui";
import { adminListListings, pickArray } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { ListingModerationActions } from "./ListingModerationActions";

export const dynamic = "force-dynamic";

export default async function AdminListingsPage() {
  await requireRole("admin");
  const [t, res] = await Promise.all([getT(), adminListListings()]);
  const listings = pickArray(res);

  return (
    <div>
      <PageHeader title={t.moderation.title} subtitle={t.moderation.pendingN(listings.length)} />

      <Card>
        {listings.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{t.moderation.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
                <tr>
                  <th className="px-4 py-3 font-medium">{t.moderation.tListing}</th>
                  <th className="px-4 py-3 font-medium">{t.moderation.tProvider}</th>
                  <th className="px-4 py-3 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {listings.map((l) => {
                  const photo = l.photos?.[0] ?? l.photo_url;
                  const count = l.photos?.length ?? 0;
                  return (
                    <tr key={l.id} className="hover:bg-[#f6f8f3]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {photo ? (
                            <img src={photo} alt="" className="w-14 h-14 rounded object-cover" />
                          ) : (
                            <div className="w-14 h-14 rounded bg-[var(--border)]" />
                          )}
                          <div>
                            <div className="font-medium">{l.title}</div>
                            <div className="text-xs text-[var(--muted)]">
                              {l.category?.name ?? l.type}
                              {count > 1 ? ` · ${count} 📷` : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{l.provider?.name ?? ""}</td>
                      <td className="px-4 py-3">
                        <ListingModerationActions
                          id={l.id}
                          labels={{ approve: t.moderation.approve, reject: t.moderation.reject, reason: t.moderation.rejectReason }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
