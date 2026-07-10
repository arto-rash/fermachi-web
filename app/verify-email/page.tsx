import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LocaleToggle } from "@/components/LocaleToggle";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

// Landing page the email confirmation link redirects to after the API validates
// (or rejects) the signed token. Public: a signed-out member can see the result.
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const t = await getT();
  const { status } = await searchParams;
  const ok = status === "success" || status === "already";

  const copy =
    status === "success"
      ? { title: t.verifyEmail.successTitle, body: t.verifyEmail.successBody }
      : status === "already"
        ? { title: t.verifyEmail.alreadyTitle, body: t.verifyEmail.alreadyBody }
        : { title: t.verifyEmail.invalidTitle, body: t.verifyEmail.invalidBody };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <div className="absolute top-4 right-4">
        <LocaleToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="card p-8 text-center">
          <div className="flex justify-center mb-6">
            <BrandMark size={40} />
          </div>

          <div
            className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full ${
              ok ? "bg-[#eaf2e6] text-[var(--primary)]" : "bg-[#fbe1de] text-[#8a2418]"
            }`}
          >
            {ok ? (
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M20 6 9 17l-5-5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            )}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight">{copy.title}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{copy.body}</p>

          <Link href="/login" className="btn btn-primary w-full mt-6">
            {t.verifyEmail.goToApp}
          </Link>
        </div>
      </div>
    </div>
  );
}
