import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { getCurrentUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import type { Locale } from "@/lib/i18n";
import { DeleteAccountPanel } from "./DeleteAccountPanel";

export const dynamic = "force-dynamic";

export const metadata = {
  // The root layout appends "· Fermachi", so the title stays short here.
  title: "Delete your account",
  description: "Request deletion of your Fermachi account and personal data.",
  alternates: { canonical: "/delete-account" },
};

// A PUBLIC page (no login required to reach it) so account + data deletion can be
// requested from the web without reinstalling the app — the web resource Google
// Play requires alongside the in-app path. Localized inline (a one-off compliance
// page), reusing the same delete action as the profile Danger Zone.
const COPY: Record<Locale, Record<string, string>> = {
  az: {
    title: "Hesabı sil",
    intro:
      "Fermachi hesabınızı istənilən vaxt silə bilərsiniz. Tətbiqi yenidən qurmadan burada, vebdə də edə bilərsiniz.",
    whatTitle: "Nə silinir",
    what: "Hesabınız bağlanır və şəxsi məlumatlarınız (ad, telefon, e-poçt, məkan, foto) anonimləşdirilir. Bunu geri qaytarmaq olmaz. Aktiv sifarişiniz və ya təhlükəsiz hesabda saxlanılan ödənişiniz varsa, əvvəlcə onları tamamlayın.",
    signedInAs: "Daxil olmusunuz:",
    delete: "Hesabımı sil",
    confirm: "Əminsiniz? Bu, geri qaytarıla bilməz.",
    confirmBtn: "Bəli, sil",
    deleting: "Silinir...",
    cancel: "Ləğv et",
    signIn: "Silmək üçün daxil olun",
    support: "Kömək lazımdır? support@fermachi.com",
    back: "Ana səhifə",
  },
  en: {
    title: "Delete account",
    intro:
      "You can delete your Fermachi account at any time. You can do it here on the web too, without reinstalling the app.",
    whatTitle: "What gets deleted",
    what: "Your account is closed and your personal data (name, phone, email, location, photo) is anonymized. This cannot be undone. If you have active orders or funds held in escrow, complete them first.",
    signedInAs: "Signed in as:",
    delete: "Delete my account",
    confirm: "Are you sure? This cannot be undone.",
    confirmBtn: "Yes, delete",
    deleting: "Deleting...",
    cancel: "Cancel",
    signIn: "Sign in to delete",
    support: "Need help? support@fermachi.com",
    back: "Home",
  },
  ru: {
    title: "Удалить аккаунт",
    intro:
      "Вы можете удалить аккаунт Fermachi в любой момент. Это можно сделать и здесь, в вебе, без переустановки приложения.",
    whatTitle: "Что удаляется",
    what: "Аккаунт закрывается, а личные данные (имя, телефон, эл. почта, местоположение, фото) обезличиваются. Это необратимо. Если есть активные заказы или средства в escrow, сначала завершите их.",
    signedInAs: "Вы вошли как:",
    delete: "Удалить мой аккаунт",
    confirm: "Вы уверены? Это необратимо.",
    confirmBtn: "Да, удалить",
    deleting: "Удаление...",
    cancel: "Отмена",
    signIn: "Войдите, чтобы удалить",
    support: "Нужна помощь? support@fermachi.com",
    back: "Главная",
  },
};

export default async function DeleteAccountPage() {
  const [locale, user] = await Promise.all([getLocale(), getCurrentUser()]);
  const c = COPY[locale] ?? COPY.az;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-[var(--card)] p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
        <div className="mb-5 flex items-center gap-2.5">
          <BrandMark size={34} />
          <span className="font-semibold">Fermachi</span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{c.intro}</p>

        <div className="mt-5 rounded-2xl bg-[var(--background)] p-4 text-sm">
          <div className="mb-1 font-semibold">{c.whatTitle}</div>
          <p className="text-[var(--muted)]">{c.what}</p>
        </div>

        {user ? (
          <DeleteAccountPanel
            name={user.name}
            labels={{
              signedInAs: c.signedInAs,
              delete: c.delete,
              confirm: c.confirm,
              confirmBtn: c.confirmBtn,
              deleting: c.deleting,
              cancel: c.cancel,
            }}
          />
        ) : (
          <div className="mt-6 space-y-3">
            <Link href="/login" className="btn btn-danger w-full justify-center">
              {c.signIn}
            </Link>
            <p className="text-center text-xs text-[var(--muted)]">{c.support}</p>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-[var(--muted)] underline">
            {c.back}
          </Link>
        </div>
      </div>
    </main>
  );
}
