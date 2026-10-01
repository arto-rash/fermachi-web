import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { listFarms, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { FarmDialog } from "./FarmDialog";
import { FarmsBrowser } from "./FarmsBrowser";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function MyFarms({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, res] = await Promise.all([getT(), listFarms({ page, per_page: PAGE_SIZE })]);
  const farms = pickArray(res);

  return (
    /* Room for the FAB so it never sits on top of the last card. */
    <div className="pb-16 lg:pb-0">
      <PageHeader
        title={t.farmer.farms.title}
        /* Phones get the floating +; on a laptop the button heads the list. */
      />

      {farms.length === 0 ? (
        <Empty icon="map" hint={t.farmer.farms.noFarmsBlurb} action={<FarmDialog />} />
      ) : (
        <FarmsBrowser farms={farms} />
      )}

      <Pagination
        meta={res.meta}
        basePath="/farms"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
      {farms.length > 0 && <FarmDialog trigger="fab" />}
    </div>
  );
}
