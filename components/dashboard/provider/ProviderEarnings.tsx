"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CircleDollarSign,
  ReceiptText,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { buildMonthlySeries, isSameMonth } from "@/lib/analytics";
import type { Booking, Payment } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";
import { EarningsChart } from "@/components/dashboard/Charts";

type Row = { payment: Payment; booking?: Booking };

const EARNINGS_EXPORT_COLUMNS: CsvColumn<Row>[] = [
  { header: "Payment ref", value: ({ payment }) => payment.ref },
  { header: "Payment ID", value: ({ payment }) => payment.id },
  { header: "Booking ref", value: ({ booking, payment }) => booking?.ref ?? payment.bookingId },
  { header: "Service", value: ({ booking }) => booking?.serviceTitle ?? "" },
  { header: "Customer", value: ({ booking }) => booking?.customerName ?? "" },
  { header: "Amount (BDT)", value: ({ payment }) => payment.amount },
  { header: "Status", value: ({ payment }) => payment.status },
  { header: "Method", value: ({ payment }) => payment.method },
  { header: "Stripe ref", value: ({ payment }) => payment.stripeRef },
  { header: "Paid at", value: ({ payment }) => formatCsvDate(payment.paidAt ?? payment.updatedAt) },
  { header: "Booking status", value: ({ booking }) => booking?.status ?? "" },
];

export function ProviderEarnings() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();

  const data = useMemo(() => {
    if (!db || !user) return null;
    const bookingMap = new Map(db.bookings.map((b) => [b.id, b]));
    const rows: Row[] = db.payments
      .filter((p) => p.providerId === user.id && (p.status === "PAID" || p.status === "REFUNDED"))
      .map((payment) => ({ payment, booking: bookingMap.get(payment.bookingId) }))
      .sort(
        (a, b) =>
          new Date(b.payment.paidAt ?? b.payment.updatedAt).getTime() -
          new Date(a.payment.paidAt ?? a.payment.updatedAt).getTime(),
      );

    const paidRows = rows.filter((row) => row.payment.status === "PAID");
    const totalEarned = paidRows.reduce((sum, row) => sum + row.payment.amount, 0);
    const monthRows = paidRows.filter((row) => isSameMonth(row.payment.paidAt ?? row.payment.updatedAt));
    const monthEarned = monthRows.reduce((sum, row) => sum + row.payment.amount, 0);
    const refundedTotal = rows
      .filter((row) => row.payment.status === "REFUNDED")
      .reduce((sum, row) => sum + row.payment.amount, 0);
    const average = paidRows.length ? Math.round(totalEarned / paidRows.length) : 0;

    const series = buildMonthlySeries(
      paidRows.map((row) => ({ date: row.payment.paidAt ?? row.payment.updatedAt, value: row.payment.amount })),
      6,
    );

    const byService = new Map<string, { title: string; count: number; revenue: number }>();
    for (const row of paidRows) {
      const title = row.booking?.serviceTitle ?? "Service booking";
      const current = byService.get(title) ?? { title, count: 0, revenue: 0 };
      current.count += 1;
      current.revenue += row.payment.amount;
      byService.set(title, current);
    }
    const topServices = [...byService.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    const topMax = topServices[0]?.revenue ?? 1;

    return {
      rows,
      paidCount: paidRows.length,
      totalEarned,
      monthEarned,
      monthCount: monthRows.length,
      refundedTotal,
      average,
      series,
      topServices,
      topMax,
    };
  }, [db, user]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user || !data) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_.75fr]">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Provider workspace"
        title="Earnings"
        description="What you've earned from verified customer payments. Every amount here comes from a booking whose payment was confirmed by Stripe."
        actions={
          <>
            <ExportButton
              filename="availcore-earnings"
              rows={data.rows}
              columns={EARNINGS_EXPORT_COLUMNS}
              label="Export earnings"
            />
            <Link href="/dashboard/provider/bookings" className={buttonStyles({ variant: "outline" })}>
              View bookings
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </>
        }
      />

      {data.rows.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No earnings yet"
          description="Once you accept a booking and the customer completes payment, the amount appears here in your ledger and earnings chart."
          action={
            <Link href="/dashboard/provider/services" className={buttonStyles()}>
              Manage my services
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Total earned"
              value={formatMoney(data.totalEarned)}
              icon={Wallet}
              tone="success"
              hint={`${formatNumber(data.paidCount)} paid job${data.paidCount === 1 ? "" : "s"} all-time`}
            />
            <StatCard
              label="This month"
              value={formatMoney(data.monthEarned)}
              icon={TrendingUp}
              tone="brand"
              hint={
                data.monthCount
                  ? `${formatNumber(data.monthCount)} payment${data.monthCount === 1 ? "" : "s"} received this month`
                  : "No payments received yet this month"
              }
            />
            <StatCard
              label="Average per job"
              value={formatMoney(data.average)}
              icon={CircleDollarSign}
              tone="accent"
              hint="Across all paid bookings"
            />
            <StatCard
              label="Refunded"
              value={formatMoney(data.refundedTotal)}
              icon={ReceiptText}
              tone={data.refundedTotal ? "warning" : "neutral"}
              hint={
                data.refundedTotal
                  ? "Returned to customers after cancellation"
                  : "No refunds against your jobs"
              }
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
            <section className="surface-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-ink">Monthly earnings</h2>
                  <p className="mt-0.5 text-xs text-muted">Verified payments over the last 6 months</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[0.6875rem] font-semibold text-muted">
                  <span className="size-1.5 rounded-full bg-success" aria-hidden />
                  Paid &amp; verified
                </span>
              </div>
              <div className="mt-5">
                <EarningsChart data={data.series} height={250} seriesLabel="Earnings" />
              </div>
            </section>

            <section className="surface-card p-5 sm:p-6">
              <h2 className="text-base font-bold text-ink">Top services</h2>
              <p className="mt-0.5 text-xs text-muted">Ranked by verified earnings</p>
              {data.topServices.length === 0 ? (
                <p className="mt-5 rounded-xl bg-surface-2/60 px-3.5 py-4 text-xs leading-relaxed text-muted">
                  Complete a paid job to see which services earn the most for your business.
                </p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {data.topServices.map((item, index) => (
                    <li key={item.title}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="flex min-w-0 items-baseline gap-2 text-[0.8125rem] font-semibold text-ink">
                          <span className="nums text-[0.6875rem] font-bold text-subtle">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate">{item.title}</span>
                        </p>
                        <span className="nums shrink-0 text-[0.8125rem] font-bold text-ink">
                          {formatMoney(item.revenue)}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.max(6, Math.round((item.revenue / data.topMax) * 100))}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[0.6875rem] text-subtle">
                        {item.count} paid booking{item.count === 1 ? "" : "s"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">Earnings ledger</h2>
                <p className="mt-0.5 text-xs text-muted">Every verified payment attached to your bookings</p>
              </div>
            </div>

            {/* Desktop table */}
            <div className="surface-card hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                      <th scope="col" className="px-5 py-3.5">Payment</th>
                      <th scope="col" className="px-5 py-3.5">Service &amp; booking</th>
                      <th scope="col" className="px-5 py-3.5">Customer</th>
                      <th scope="col" className="px-5 py-3.5">Paid on</th>
                      <th scope="col" className="px-5 py-3.5 text-right">Amount</th>
                      <th scope="col" className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.rows.map(({ payment, booking }) => (
                      <tr key={payment.id} className="transition hover:bg-surface-2/40">
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-semibold text-ink">{payment.ref}</p>
                          <p className="mt-0.5 text-[0.6875rem] text-muted">{payment.method}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[15rem] truncate font-semibold text-ink">
                            {booking?.serviceTitle ?? "Service booking"}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">{booking?.ref ?? payment.bookingId}</p>
                        </td>
                        <td className="px-5 py-4 text-[0.8125rem] text-muted">{booking?.customerName ?? "Customer"}</td>
                        <td className="px-5 py-4 text-[0.8125rem] text-muted">
                          {formatDate(payment.paidAt ?? payment.updatedAt, { year: true })}
                        </td>
                        <td className="nums px-5 py-4 text-right font-bold text-ink">{formatMoney(payment.amount)}</td>
                        <td className="px-5 py-4">
                          <StatusBadge status={payment.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <ul className="space-y-3.5 md:hidden">
              {data.rows.map(({ payment, booking }) => (
                <li key={payment.id} className="surface-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {booking?.serviceTitle ?? "Service booking"}
                      </p>
                      <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">
                        {payment.ref} · {booking?.ref ?? payment.bookingId}
                      </p>
                    </div>
                    <StatusBadge status={payment.status} />
                  </div>
                  <dl className="mt-3.5 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-3.5 text-xs">
                    <div>
                      <dt className="text-subtle">Amount</dt>
                      <dd className="nums mt-0.5 text-base font-bold text-ink">{formatMoney(payment.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Paid on</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {formatDate(payment.paidAt ?? payment.updatedAt, { year: true })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Customer</dt>
                      <dd className="mt-0.5 font-medium text-muted">{booking?.customerName ?? "Customer"}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Method</dt>
                      <dd className="mt-0.5 font-medium text-muted">{payment.method}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <div className="surface-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
                <BadgeCheck className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">How earnings are counted</h2>
                <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-muted">
                  Only payments verified by Stripe count toward earnings. Bookings that are still pending, accepted but
                  unpaid, declined or cancelled never appear here. If a paid booking is cancelled and refunded by an
                  admin, it moves to Refunded and is removed from your total.
                </p>
              </div>
            </div>
            <Badge tone="success" dot className="shrink-0 self-start sm:self-center">
              Ledger up to date
            </Badge>
          </div>
        </>
      )}
    </div>
  );
}
