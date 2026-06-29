import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { adminListBanners } from "@/lib/services";
import { BannerManager } from "./BannerManager";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await requireRole("admin");
  const [t, banners] = await Promise.all([getT(), adminListBanners()]);

  return (
    <div>
      <PageHeader title={t.admin.banners.title} subtitle={t.admin.banners.subtitle} />
      <BannerManager banners={banners} />
    </div>
  );
}
