import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Stat, StatusBadge } from "@/components/ui";
import { adminListPayments, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import { tPaymentMethod, tStatus } from "@/lib/i18n";
import type { Payment } from "@/lib/api-types";
import { PaymentReceivedButton } from "../bookings/[id]/AdminJobControls";

export const dynamic = "force-dynamic";

// "bank": bank transfers the farmer declared, waiting for "Ödəniş alındı".
const STATUSES = ["all", "bank", "held", "completed", "processing", "pending", "failed", "refunded"] as const;
const SORTS = ["created_at", "amount"];

type Totals = Record<string, { amount: number; refunded: number; count: number }>;

export default async function AdminPayments({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; q?: string; sort?: string; dir?: string; purpose?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as string) : "all";
  const q = param(sp.q);
  const sort = SORTS.includes(sp.sort ?? "") ? sp.sort : undefined;
  const dir = sp.dir === "asc" ? "asc" : undefined;
  // Köməkçi Pro payments vs tractor jobs' payments.
  const purpose = sp.purpose === "ai" || sp.purpose === "booking" ? sp.purpose : undefined;
  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    adminListPayments({
      page,
      per_page: PAGE_SIZE,
      ...(status === "bank" ? { status: "pending", method: "bank_transfer" } : { status: status === "all" ? undefined : status }),
      q,
      sort,
      dir,
      purpose,
    }),
  ]);
  const payments = pickArray(res);
  const p = t.admin.payments;
  const E = t.adminEdit;

  // Sums over everything the search matches (not just this page), by status.
  const totals = ((res.meta as unknown as { totals?: Totals }).totals ?? {}) as Totals;
  const sum = (k: string) => totals[k]?.amount ?? 0;
  const count = (k: string) => totals[k]?.count ?? 0;
  const all = Object.values(totals).reduce((n, v) => n + v.count, 0);
  const currency = payments.find((x) => x.currency)?.currency;
  const params = { status: status === "all" ? undefined : status, q, sort, dir, purpose };

  const columns: Column<Payment>[] = [
    {
      key: "payment",
      header: p.tPayment,
      cell: (row) => (
        <span className="block min-w-0">
          <span className="block font-mono text-xs font-semibold">{row.reference ?? `#${row.id}`}</span>
          <span className="block truncate text-xs text-[var(--muted)]">
            {[row.payer?.name, row.payee?.name].filter(Boolean).join(" → ") || "–"}
          </span>
        </span>
      ),
    },
    { key: "created", header: p.tCreated, sort: "created_at", cell: (row) => <span className="text-xs">{fmtDateTime(row.created_at, locale)}</span> },
    {
      key: "booking",
      header: p.tBooking,
      interactive: true,
      cell: (row) =>
        row.booking ? (
          <Link href={`/admin/bookings/${row.booking.id}`} className="font-mono text-xs font-semibold text-[var(--primary)] hover:underline">
            {row.booking.reference}
          </Link>
        ) : row.purpose === "ai_subscription" ? (
          <span className="text-xs font-semibold">{t.admin.ai.purposeAi}</span>
        ) : (
          <span className="text-xs text-[var(--muted)]">–</span>
        ),
    },
    { key: "method", header: p.tMethod, hideOnPhone: true, cell: (row) => <span className="text-xs">{tPaymentMethod(t, row.method)}</span> },
    { key: "status", header: p.tStatus, cell: (row) => <StatusBadge status={row.status} /> },
    {
      key: "amount",
      header: p.tAmount,
      sort: "amount",
      align: "right",
      cell: (row) => <span className="font-semibold tabular-nums">{fmtMoney(row.amount, row.currency, locale)}</span>,
    },
    {
      // Cash jobs: the owner owes us the commission; bank: confirm it arrived.
      key: "next",
      header: E.commissionOwed,
      interactive: true,
      align: "right",
      cell: (row) =>
        row.provider === "bank" && row.status === "pending" ? (
          <PaymentReceivedButton paymentId={row.id} small />
        ) : row.commission_owed && row.commission_amount != null ? (
          <span className="text-xs font-semibold tabular-nums text-[var(--amber)]">{fmtMoney(row.commission_amount, row.currency, locale)}</span>
        ) : (
          <span className="text-xs text-[var(--muted)]">–</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={p.title}
        subtitle={p.countN(res.meta.total)}
        actions={<ExportMenu type="payments" filters={{ status: status === "all" ? undefined : status === "bank" ? "pending" : status, q }} />}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label={p.totalProcessed} value={fmtMoney(sum("completed"), currency, locale)} hint={p.paymentsN(count("completed"))} />
        <Stat label={p.inEscrow} value={fmtMoney(sum("held") + sum("pending") + sum("processing"), currency, locale)} />
        <Stat label={p.refunded} value={fmtMoney(Object.values(totals).reduce((n, v) => n + v.refunded, 0), currency, locale)} />
      </div>

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={t.admin.table.searchPayments} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={status}
          basePath="/admin/payments"
          params={params}
          options={STATUSES.map((s) => ({
            value: s,
            label: s === "all" ? t.admin.table.all : s === "bank" ? E.pendingTransfers : tStatus(t, s),
            count: s === "all" ? all : s === "bank" ? undefined : count(s) || undefined,
          }))}
        />
        <FilterPills
          name="purpose"
          value={purpose ?? "all"}
          basePath="/admin/payments"
          params={params}
          options={[
            { value: "all", label: t.admin.ai.purposeAll },
            { value: "booking", label: t.admin.ai.purposeJobs },
            { value: "ai", label: t.admin.ai.purposeAi },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        rows={payments}
        rowKey={(row) => row.id}
        rowHref={(row) => (row.booking ? `/admin/bookings/${row.booking.id}` : null)}
        meta={res.meta}
        basePath="/admin/payments"
        params={params}
        empty={q ? t.admin.table.noResults : p.noPayments}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}
