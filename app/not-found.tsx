import Link from "next/link";
import { getT } from "@/lib/locale";

export default async function NotFound() {
  const t = await getT();

  return (
    <div className="min-h-dvh flex items-center justify-center px-6 py-16 bg-[var(--background)]">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center gap-2 mb-6">
          <span
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold"
            style={{ background: "var(--primary)" }}
          >
            F
          </span>
          <span className="font-semibold text-lg">{t.brand.name}</span>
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
