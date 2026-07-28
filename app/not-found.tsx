import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { getT } from "@/lib/locale";

export default async function NotFound() {
  const t = await getT();

  return (
    <div className="min-h-dvh flex items-center justify-center px-6 py-16 bg-[var(--background)]">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center gap-2.5 mb-6">
          <BrandMark size={36} />
          <span className="font-bold text-lg tracking-tight">{t.brand.name}</span>
        </div>
        <div className="text-7xl font-bold tracking-tight text-[var(--primary)]">404</div>
        <h1 className="mt-4 text-2xl font-semibold">{t.notFound.title}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{t.notFound.message}</p>
        <div className="mt-7 flex justify-center">
          <Link href="/" className="btn btn-primary">
            {t.notFound.backHome}
          </Link>
        </div>
      </div>
    </div>
  );
}
