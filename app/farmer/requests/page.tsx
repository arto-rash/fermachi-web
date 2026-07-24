import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { listOpenRequests, listCategories, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { OpenRequestsFeed } from "./OpenRequestsFeed";

export const dynamic = "force-dynamic";

function toNum(v: string | number | null): number | null {
  if (v === null) return null;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

export default async function NearbyRequests({
  searchParams,
}: {
  searchParams: Promise<{ near?: string; radius_km?: string; category_id?: string; page?: string }>;
}) {
  const user = await requireUser();
  const [t, locale, categories, sp] = await Promise.all([
    getT(),
    getLocale(),
    listCategories(),
    searchParams,
  ]);

  const homeLat = toNum(user.home_lat);
  const homeLng = toNum(user.home_lng);
  const hasHome = homeLat != null && homeLng != null;

  const radiusKm = sp.radius_km ? Number(sp.radius_km) : 50;
  const categoryId = sp.category_id ? Number(sp.category_id) : undefined;
  // "Near me" only applies when the user has a home location to anchor on.
  const near = sp.near === "1" && hasHome;
  const page = toPage(sp.page);

  // By default (no lat/lng) the backend returns ALL open requests, newest-first.
  // Only when "Near me" is on do we pass home coords + radius to sort by distance.
  const res = await listOpenRequests({
    ...(near ? { lat: homeLat!, lng: homeLng!, radius_km: radiusKm } : {}),
    category_id: categoryId,
    per_page: PAGE_SIZE,
    page,
  }).catch(() => null);
  const requests = res ? pickArray(res) : [];

  return (
    <div>
      <PageHeader
        title={t.openRequests.title}
        subtitle={t.openRequests.subtitleN(res?.meta.total ?? requests.length)}
      />

      <OpenRequestsFeed
        requests={requests}
        categories={categories}
        locale={locale}
        near={near}
        hasHome={hasHome}
        radiusKm={radiusKm}
        categoryId={categoryId ?? null}
      />

      <Pagination
        meta={res?.meta}
        basePath="/farmer/requests"
        params={{
          near: near ? "1" : undefined,
          radius_km: near ? radiusKm : undefined,
          category_id: categoryId,
        }}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
