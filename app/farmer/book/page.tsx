import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card } from "@/components/ui";
import { BookForm } from "./BookForm";
import { listFarms, listServices, searchTractors, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function BookTractor() {
  await requireRole("farmer");
  const t = await getT();
  const [services, farmsRes, tractorsRes] = await Promise.all([
    listServices(),
    listFarms(),
    searchTractors({ per_page: 50 }),
  ]);
  const farms = pickArray(farmsRes);
  const tractors = pickArray(tractorsRes);

  if (farms.length === 0) {
    return (
      <div>
        <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.needFarmTitle} />
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--muted)] mb-4">{t.farmer.book.needFarmBlurb}</p>
          <Link href="/farmer/farms" className="btn btn-primary">
            {t.farmer.book.addFirst}
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.subtitle} />
      <BookForm farms={farms} services={services} tractors={tractors} />
    </div>
  );
}
