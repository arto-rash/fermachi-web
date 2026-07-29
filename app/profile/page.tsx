import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Field, Badge, Avatar } from "@/components/ui";
import { LogoutButton } from "@/components/LogoutButton";
import { LocaleToggle } from "@/components/LocaleToggle";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { ProfileForm } from "./ProfileForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [user, t, locale] = await Promise.all([requireUser(), getT(), getLocale()]);

  const roleLabel = (r: string) =>
    (t.profile.roles as Record<string, string>)[r] ?? r;
  const ratingCount = user.rating_count ?? 0;

  return (
    <div>
      <PageHeader
        title={t.profile.title}
        subtitle={t.profile.subtitle}
        actions={<LogoutButton label={t.common.signOut} />}
      />

      {/* The language switch lives here on phones (the header only carries it
          on desktop), so Profile is the one place account settings live —
          same as the app. */}
      <div className="lg:hidden mb-4 card p-4 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{t.profile.language}</span>
        <LocaleToggle />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Account summary */}
        <Card>
          <CardHeader title={t.profile.accountTitle} />
          <div className="p-5 space-y-5">
            <div className="flex items-center gap-4">
              {user.avatar_url ? (
                <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-[var(--border)] bg-[#eef1ea]">
                  {/* Plain <img> on purpose – avoids next/image remote-host config. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                </div>
              ) : (
                <Avatar name={user.name} size={64} />
              )}
              <div className="min-w-0">
                <div className="text-lg font-semibold leading-tight truncate">
                  {user.name}
                </div>
                <div className="text-sm text-[var(--muted)] truncate">{user.email}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label={t.profile.phoneLabel} value={user.phone ?? "–"} />
              <Field label={t.profile.regionLabel} value={user.region ?? "–"} />
              <Field
                label={t.profile.countryLabel}
                value={user.country ? user.country.toUpperCase() : "–"}
              />
              <Field
                label={t.profile.ratingLabel}
                value={
                  ratingCount > 0
                    ? `${user.rating_avg.toFixed(1)} · ${ratingCount} ${t.common.reviews}`
                    : "–"
                }
              />
              <Field
                label={t.profile.memberSince}
                value={fmtDate(user.created_at, locale)}
              />
              <div>
                <div className="text-xs text-[var(--muted)] uppercase tracking-wide">
                  {t.profile.rolesLabel}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {user.roles.length ? (
                    user.roles.map((r) => (
                      <Badge key={r} tone={r === "admin" ? "gray" : "green"}>
                        {roleLabel(r)}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm">–</span>
                  )}
                </div>
              </div>
            </div>

            <Link
              href="/profile/billing"
              className="flex items-center justify-between rounded-lg border border-[var(--border)] px-4 py-3 text-sm font-medium hover:bg-[#f6f8f3]"
            >
              <span>{t.profile.billing}</span>
              <span aria-hidden className="text-[var(--muted)]">›</span>
            </Link>
          </div>
        </Card>

        {/* Edit form */}
        <Card>
          <CardHeader title={t.profile.edit} />
          <ProfileForm user={user} />
        </Card>
      </div>
    </div>
  );
}
