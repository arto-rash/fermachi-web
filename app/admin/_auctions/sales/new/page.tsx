import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireRole } from "@/lib/session";
import { SaleForm } from "../SaleForm";

export default async function NewSalePage() {
  await requireRole("admin");
  const t = await getT();
  return (
    <div>
      <PageHeader title={t.admin.sales.newSale} />
      <SaleForm />
    </div>
  );
}
