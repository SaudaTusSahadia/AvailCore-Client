"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  ReceiptText,
  Search,
  Undo2,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate, formatMoney } from "@/lib/format";
import type { Booking, Payment } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterTabs } from "@/components/dashboard/FilterTabs";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

type Row = { payment: Payment; booking?: Booking };

const TABS = ["ALL", "PAID", "AWAITING", "REFUND_REQUESTED", "REFUNDED", "FAILED"] as const;

const TAB_LABELS: Record<string, string> = {
  ALL: "All",
  PAID: "Paid",
  AWAITING: "Awaiting payment",
  REFUND_REQUESTED: "Refund requested",
  REFUNDED: "Refunded",
  FAILED: "Failed",
};

function matchesTab(row: Row, tab: string) {
  const { payment, booking } = row;
  switch (tab) {
    case "PAID":
      return payment.status === "PAID" && payment.refundState !== "REQUESTED";
    case "AWAITING":
      return payment.status === "PENDING" && booking?.status === "ACCEPTED";
    case "REFUND_REQUESTED":
      return payment.refundState === "REQUESTED";
    case "REFUNDED":
      return payment.status === "REFUNDED";
    case "FAILED":
      return payment.status === "FAILED";
    default:
      return true;
  }
}

function PaymentStatus({ payment }: { payment: Payment }) {
  if (payment.refundState === "REQUESTED") return <Badge tone="warning" dot>Refund requested</Badge>;
  if (payment.status === "PENDING") return <Badge tone="warning" dot>Awaiting payment</Badge>;
  return <StatusBadge status={payment.status} />;
}

const PAYMENT_EXPORT_COLUMNS: CsvColumn<Row>[] = [
  { header: "Payment ref", value: ({ payment }) => payment.ref },
  { header: "Payment ID", value: ({ payment }) => payment.id },
  { header: "Booking ref", value: ({ booking, payment }) => booking?.ref ?? payment.bookingId },
  { header: "Service", value: ({ booking }) => booking?.serviceTitle ?? "" },
  { header: "Provider", value: ({ booking }) => booking?.providerName ?? "" },
  { header: "Method", value: ({ payment }) => payment.method },
  { header: "Amount (BDT)", value: ({ payment }) => payment.amount },
  { header: "Status", value: ({ payment }) => payment.status },
  { header: "Refund state", value: ({ payment }) => payment.refundState },
  { header: "Stripe ref", value: ({ payment }) => payment.stripeRef },
  { header: "Created at", value: ({ payment }) => formatCsvDate(payment.createdAt) },
  { header: "Paid at", value: ({ payment }) => formatCsvDate(payment.paidAt) },
  { header: "Refund requested at", value: ({ payment }) => formatCsvDate(payment.refundRequestedAt) },
  { header: "Refunded at", value: ({ payment }) => formatCsvDate(payment.refundedAt) },
];

export function CustomerPayments() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [tab, setTab] = useState<string>("ALL");

  const rows = useMemo<Row[]>(() => {
    if (!db || !user) return [];
    const bookingMap = new Map(db.bookings.map((b) => [b.id, b]));
    return db.payments
      .filter((p) => p.customerId === user.id)
      .map((payment) => ({ payment, booking: bookingMap.get(payment.bookingId) }))
      .filter(({ payment, booking }) => {
        // A payment row is created with every request; only show it once it can be acted on or has an outcome.
        if (payment.status === "PENDING" && booking?.status !== "ACCEPTED") return false;
        return true;
      })
      .sort((a, b) => new Date(b.payment.createdAt).getTime() - new Date(a.payment.createdAt).getTime());
  }, [db, user]);

  const stats = useMemo(() => {
    const paid = rows.filter((r) => r.payment.status === "PAID" && r.payment.refundState !== "REQUESTED");
    const awaiting = rows.filter((r) => r.payment.status === "PENDING");
    const requested = rows.filter((r) => r.payment.refundState === "REQUESTED");
    const refunded = rows.filter((r) => r.payment.status === "REFUNDED");
    const sum = (items: Row[]) => items.reduce((total, item) => total + item.payment.amount, 0);
    return {
      paidCount: paid.length,
      paidTotal: sum(paid),
      awaitingCount: awaiting.length,
      awaitingTotal: sum(awaiting),
      requestedTotal: sum(requested),
      refundedTotal: sum(refunded),
    };
  }, [rows]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: rows.length };
    TABS.slice(1).forEach((value) => {
      map[value] = rows.filter((row) => matchesTab(row, value)).length;
    });
    return map;
  }, [rows]);

  const visible = useMemo(() => rows.filter((row) => matchesTab(row, tab)), [rows, tab]);

  if (error && !db) {
    return <ErrorState message={error} onRetry={retry} />;
  }

  if (!ready || !db || !user) {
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
        <Skeleton className="h-9 w-full max-w-2xl rounded-full" />
        <div className="surface-card space-y-4 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-12 flex-1" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer workspace"
        title="Payments"
        description="Every card payment, refund and receipt tied to your bookings. Payments are verified by Stripe before a booking is marked paid."
        actions={
          <>
            <ExportButton
              filename="availcore-my-payments"
              rows={rows}
              columns={PAYMENT_EXPORT_COLUMNS}
              label="Export payments"
            />
            <Link href="/dashboard/customer/bookings" className={buttonStyles({ variant: "outline" })}>
              View bookings
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No payments yet"
          description="Once a provider accepts one of your bookings, payment opens here and your receipts will live on this page."
          action={
            <Link href="/services" className={buttonStyles()}>
              <Search className="size-4" aria-hidden />
              Browse services
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Paid (active)"
              value={formatMoney(stats.paidTotal)}
              icon={Wallet}
              tone="success"
              hint={`${stats.paidCount} completed payment${stats.paidCount === 1 ? "" : "s"}`}
            />
            <StatCard
              label="Awaiting payment"
              value={formatMoney(stats.awaitingTotal)}
              icon={Clock3}
              tone={stats.awaitingCount ? "warning" : "neutral"}
              hint={
                stats.awaitingCount
                  ? `${stats.awaitingCount} accepted booking${stats.awaitingCount === 1 ? "" : "s"} to pay`
                  : "You're all caught up"
              }
            />
            <StatCard
              label="Refund requested"
              value={formatMoney(stats.requestedTotal)}
              icon={Undo2}
              tone={stats.requestedTotal ? "warning" : "neutral"}
              hint="Processed manually within 5–7 working days"
            />
            <StatCard
              label="Refunded"
              value={formatMoney(stats.refundedTotal)}
              icon={CircleDollarSign}
              tone="brand"
              hint="Returned to your original card"
            />
          </div>

          <FilterTabs
            ariaLabel="Filter payments"
            value={tab}
            onChange={setTab}
            tabs={TABS.map((value) => ({ value, label: TAB_LABELS[value], count: counts[value] ?? 0 }))}
          />

          {visible.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No payments in this view"
              description="Nothing matches this payment status right now. Switch back to all payments to see your full history."
              action={
                <Button variant="outline" onClick={() => setTab("ALL")}>
                  Show all payments
                </Button>
              }
              className="py-10"
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="surface-card hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[46rem] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                        <th scope="col" className="px-5 py-3.5">Payment</th>
                        <th scope="col" className="px-5 py-3.5">Booking</th>
                        <th scope="col" className="px-5 py-3.5">Method</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Amount</th>
                        <th scope="col" className="px-5 py-3.5">Status</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {visible.map(({ payment, booking }) => (
                        <tr key={payment.id} className="transition hover:bg-surface-2/40">
                          <td className="px-5 py-4">
                            <p className="font-mono text-xs font-semibold text-ink">{payment.ref}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {formatDate(payment.paidAt ?? payment.createdAt, { year: true })}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="max-w-[14rem] truncate font-semibold text-ink">
                              {booking?.serviceTitle ?? "Service booking"}
                            </p>
                            <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">{booking?.ref ?? payment.bookingId}</p>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                              <CreditCard className="size-3.5 text-subtle" aria-hidden />
                              {payment.method && payment.method !== "—" ? payment.method : "Not paid yet"}
                            </span>
                          </td>
                          <td className="nums px-5 py-4 text-right font-bold text-ink">{formatMoney(payment.amount)}</td>
                          <td className="px-5 py-4">
                            <PaymentStatus payment={payment} />
                            {payment.refundState === "REFUNDED" && payment.refundedAt ? (
                              <p className="mt-1 text-[0.6875rem] text-muted">
                                Refunded {formatDate(payment.refundedAt, { year: true })}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {payment.status === "PENDING" && booking ? (
                              <Link
                                href={`/dashboard/customer/payment/checkout/${booking.id}`}
                                className={buttonStyles({ size: "sm", className: "h-9 px-3.5" })}
                              >
                                Pay now
                              </Link>
                            ) : booking ? (
                              <Link
                                href={`/dashboard/customer/bookings/${booking.id}`}
                                className={buttonStyles({ variant: "outline", size: "sm", className: "h-9 px-3.5" })}
                              >
                                View booking
                              </Link>
                            ) : (
                              <span className="text-xs text-subtle">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <ul className="space-y-3.5 md:hidden">
                {visible.map(({ payment, booking }) => (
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
                      <PaymentStatus payment={payment} />
                    </div>
                    <dl className="mt-3.5 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-3.5 text-xs">
                      <div>
                        <dt className="text-subtle">Amount</dt>
                        <dd className="nums mt-0.5 text-base font-bold text-ink">{formatMoney(payment.amount)}</dd>
                      </div>
                      <div>
                        <dt className="text-subtle">Date</dt>
                        <dd className="mt-0.5 font-semibold text-ink">
                          {formatDate(payment.paidAt ?? payment.createdAt, { year: true })}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-subtle">Method</dt>
                        <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-muted">
                          <CreditCard className="size-3.5 text-subtle" aria-hidden />
                          {payment.method && payment.method !== "—" ? payment.method : "Not paid yet"}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-4">
                      {payment.status === "PENDING" && booking ? (
                        <Link
                          href={`/dashboard/customer/payment/checkout/${booking.id}`}
                          className={buttonStyles({ size: "sm", className: "h-10 w-full" })}
                        >
                          Pay {formatMoney(payment.amount)} now
                          <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                      ) : booking ? (
                        <Link
                          href={`/dashboard/customer/bookings/${booking.id}`}
                          className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full" })}
                        >
                          View booking
                        </Link>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
