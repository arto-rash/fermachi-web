import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Badge, Card, Stat, StatusBadge } from "@/components/ui";
import { adminAiSummary, adminAiUsers, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate, fmtDateTime, fmtMoney } from "@/lib/format";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import type { AdminAiUser } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const ACCESS = ["all", "trial", "pro", "none"] as const;
const SORTS = ["last_question_at", "questions_total", "paid"];

/** Who uses Köməkçi, who is on the free week or Pro, and what Pro brought in. */
export default async function AdminAi({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; access?: string; q?: string; sort?: string; dir?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  const access = (ACCESS as readonly string[]).includes(sp.access ?? "") ? (sp.access as string) : "all";
  const q = param(sp.q);
  const sort = SORTS.includes(sp.sort ?? "") ? sp.sort : undefined;
  const dir = sp.dir === "asc" ? "asc" : undefined;
  const [t, locale, summary, res] = await Promise.all([
    getT(),
    getLocale(),
    adminAiSummary(),
    adminAiUsers({ page, per_page: PAGE_SIZE, access: access === "all" ? undefined : access, q, sort, dir }),
  ]);
  const a = t.admin.ai;
  const users = pickArray(res);
  const money = (n: number) => fmtMoney(n, "AZN", locale);
  const params = { access: access === "all" ? undefined : access, q, sort, dir };
  const label = { trial: a.fTrial, pro: a.fPro, none: a.fNone } as const;
  const tone = { trial: "blue", pro: "green", none: "gray" } as const;

  const columns: Column<AdminAiUser>[] = [
    {
      key: "user",
      header: a.tUser,
      cell: (u) => (
        <span className="block min-w-0">
          <span className="block truncate font-semibold">{u.name}</span>
          <span className="block text-xs text-[var(--muted)] tabular-nums">{u.phone ?? "–"}</span>
        </span>
      ),
    },
    {
      key: "access",
      header: a.tAccess,
      cell: (u) => (
        <span className="flex flex-col items-start gap-1">
          <Badge tone={tone[u.access]}>{label[u.access]}</Badge>
          {u.subscription && u.access === "pro" && (
            <span className="text-[11px] text-[var(--muted)]">
              {u.subscription.status === "past_due" ? a.pastDue : u.subscription.renews ? a.renews : a.cancelling}
              {u.subscription.masked_pan ? ` · ${u.subscription.masked_pan.slice(-4).padStart(8, "•")}` : ""}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "until",
      header: a.tUntil,
      hideOnPhone: true,
      cell: (u) => <span className="text-xs">{u.until ? fmtDate(u.until, locale) : "–"}</span>,
    },
    {
      key: "questions",
      header: a.tQuestions,
      sort: "questions_total",
      align: "right",
      cell: (u) => (
        <span className="block text-right">
          <span className="block font-semibold tabular-nums">{u.questions_total}</span>
          <span className="block text-[11px] text-[var(--muted)]">{a.tQuestionsSub(u.questions_7d)}</span>
        </span>
      ),
    },
    {
      key: "last",
      header: a.tLastUsed,
      sort: "last_question_at",
      hideOnPhone: true,
      cell: (u) => <span className="text-xs">{u.last_question_at ? fmtDateTime(u.last_question_at, locale) : "–"}</span>,
    },
    {
      key: "paid",
      header: a.tPaid,
      sort: "paid",
      align: "right",
      cell: (u) => <span className="font-semibold tabular-nums">{u.paid > 0 ? money(u.paid) : "–"}</span>,
    },
  ];

  return (
    <div>
      <PageHeader title={a.title} subtitle={a.subtitle(summary.users)} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={a.trials} value={summary.trials.started} hint={a.trialsHint(summary.trials.active, summary.trials.last_7_days)} />
        <Stat label={a.pro} value={summary.pro.active} hint={a.proHint(summary.pro.cancelling, summary.pro.past_due)} />
        <Stat label={a.revenue} value={money(summary.revenue.total)} hint={a.revenueHint(money(summary.revenue.this_month))} />
        <Stat label={a.questions} value={summary.questions.last_7_days} hint={a.questionsHint(summary.questions.last_30_days)} />
      </div>

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={a.search} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="access"
          value={access}
          basePath="/admin/ai"
          params={params}
          options={ACCESS.map((s) => ({ value: s, label: s === "all" ? a.fAll : label[s] }))}
        />
      </div>

      <DataTable
        columns={columns}
        rows={users}
        rowKey={(u) => u.id}
        rowHref={(u) => `/admin/users/${u.id}`}
        meta={res.meta}
        basePath="/admin/ai"
        params={params}
        empty={q ? t.admin.table.noResults : a.empty}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{a.payments}</h2>
          <Link href="/admin/payments?purpose=ai" className="text-sm font-semibold text-[var(--primary)] hover:underline">
            {a.allPayments}
          </Link>
        </div>
        <Card className="divide-y divide-[var(--border)]">
          {summary.recent_payments.length === 0 ? (
            <p className="p-5 text-sm text-[var(--muted)]">{a.noPayments}</p>
          ) : (
            summary.recent_payments.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.payer?.name ?? "–"}</span>
                  <span className="block text-xs text-[var(--muted)]">{fmtDateTime(p.created_at, locale)}</span>
                </span>
                <StatusBadge status={p.status} />
                <span className="w-20 text-right font-semibold tabular-nums">{fmtMoney(p.amount, p.currency, locale)}</span>
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  );
}
