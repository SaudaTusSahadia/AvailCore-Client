"use client";

import { useMemo, useState } from "react";
import {
  CheckCheck,
  CircleDollarSign,
  CreditCard,
  FilterX,
  Search,
  SearchX,
  ShieldAlert,
  Undo2,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { adminMarkRefundDone } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import type { Booking, Payment, User } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterTabs } from "@/components/dashboard/FilterTabs";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

type Row = { payment: Payment; booking?: Booking; customer?: User; provider?: User };

const TABS = ["ALL", "PAID", "REFUND_REQUESTED", "REFUNDED", "FAILED", "PENDING"] as const;

const TAB_LABELS: Record<string, string> = {
  ALL: "All",
  PAID: "Paid",
  REFUND_REQUESTED: "Refund requested",
  REFUNDED: "Refunded",
  FAILED: "Failed",
  PENDING: "Awaiting payment",
};

function matchesTab(payment: Payment, tab: string) {
  switch (tab) {
    case "PAID":
      return payment.status === "PAID" && payment.refundState !== "REQUESTED";
    case "REFUND_REQUESTED":
      return payment.refundState === "REQUESTED";
    case "REFUNDED":
      return payment.status === "REFUNDED";
    case "FAILED":
      return payment.status === "FAILED";
    case "PENDING":
      return payment.status === "PENDING";
    default:
      return true;
  }
}

function PaymentState({ payment }: { payment: Payment }) {
  if (payment.refundState === "REQUESTED") {
    return (
      <Badge tone="warning" dot>
        Refund requested
      </Badge>
    );
  }
  if (payment.status === "PENDING") {
    return (
      <Badge tone="neutral" dot>
        Awaiting payment
      </Badge>
    );
  }
  return <StatusBadge status={payment.status} />;
}

function rowDate(row: Row) {
  const { payment } = row;
  return payment.refundRequestedAt ?? payment.paidAt ?? payment.updatedAt ?? payment.createdAt;
}

const PAYMENT_EXPORT_COLUMNS: CsvColumn<Row>[] = [
  { header: "Payment ref", value: ({ payment }) => payment.ref },
  { header: "Payment ID", value: ({ payment }) => payment.id },
  { header: "Booking ref", value: ({ booking, payment }) => booking?.ref ?? payment.bookingId },
  { header: "Service", value: ({ booking }) => booking?.serviceTitle ?? "" },
  { header: "Customer", value: ({ customer, booking }) => customer?.name ?? booking?.customerName ?? "" },
  { header: "Customer email", value: ({ customer }) => customer?.email ?? "" },
  { header: "Provider", value: ({ provider, booking }) => provider?.name ?? booking?.providerName ?? "" },
  { header: "Provider business", value: ({ provider }) => provider?.businessName ?? "" },
  { header: "Amount (BDT)", value: ({ payment }) => payment.amount },
  { header: "Status", value: ({ payment }) => payment.status },
  { header: "Refund state", value: ({ payment }) => payment.refundState },
  { header: "Method", value: ({ payment }) => payment.method },
  { header: "Stripe ref", value: ({ payment }) => payment.stripeRef },
  { header: "Created at", value: ({ payment }) => formatCsvDate(payment.createdAt) },
  { header: "Paid at", value: ({ payment }) => formatCsvDate(payment.paidAt) },
  { header: "Refund requested at", value: ({ payment }) => formatCsvDate(payment.refundRequestedAt) },
  { header: "Refunded at", value: ({ payment }) => formatCsvDate(payment.refundedAt) },
];

export function AdminPayments() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<string>("ALL");
  const [target, setTarget] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo<Row[]>(() => {
    if (!db) return [];
    const bookingMap = new Map(db.bookings.map((b) => [b.id, b]));
    const userMap = new Map(db.users.map((u) => [u.id, u]));
    return db.payments
      .map((payment) => ({
        payment,
        booking: bookingMap.get(payment.bookingId),
        customer: userMap.get(payment.customerId),
        provider: userMap.get(payment.providerId),
      }))
      .sort((a, b) => {
        const aRequested = a.payment.refundState === "REQUESTED" ? 1 : 0;
        const bRequested = b.payment.refundState === "REQUESTED" ? 1 : 0;
        if (aRequested !== bRequested) return bRequested - aRequested;
        return new Date(rowDate(b)).getTime() - new Date(rowDate(a)).getTime();
      });
  }, [db]);

  const stats = useMemo(() => {
    const paid = rows.filter((r) => r.payment.status === "PAID" && r.payment.refundState !== "REQUESTED");
    const requested = rows.filter((r) => r.payment.refundState === "REQUESTED");
    const refunded = rows.filter((r) => r.payment.status === "REFUNDED");
    const failed = rows.filter((r) => r.payment.status === "FAILED");
    const pending = rows.filter((r) => r.payment.status === "PENDING");
    const sum = (items: Row[]) => items.reduce((total, item) => total + item.payment.amount, 0);
    return {
      paidTotal: sum(paid),
      paidCount: paid.length,
      requestedCount: requested.length,
      requestedTotal: sum(requested),
      refundedTotal: sum(refunded),
      refundedCount: refunded.length,
      failedCount: failed.length,
      pendingCount: pending.length,
    };
  }, [rows]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    TABS.forEach((value) => {
      map[value] = rows.filter((row) => matchesTab(row.payment, value)).length;
    });
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (!matchesTab(row.payment, tab)) return false;
      if (!needle) return true;
      return [
        row.payment.ref,
        row.payment.id,
        row.payment.stripeRef,
        row.booking?.ref ?? "",
        row.booking?.serviceTitle ?? "",
        row.customer?.name ?? "",
        row.customer?.email ?? "",
        row.provider?.name ?? "",
        row.provider?.businessName ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [query, rows, tab]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-9 w-full max-w-2xl rounded-full" />
        <div className="surface-card space-y-4 p-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-9 w-32" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const readOnly = Boolean(user.readOnly);
  const filtersActive = query.trim() !== "" || tab !== "ALL";

  const confirmRefund = () => {
    if (!target) return;
    setBusy(true);
    try {
      adminMarkRefundDone(user.id, target.payment.id);
      toast.success("Refund marked as done.", {
        description: `${formatMoney(target.payment.amount)} for ${target.payment.ref} is now recorded as refunded. ${target.customer?.name ?? "The customer"} will see the updated status in their payment history.`,
      });
      setTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't mark this refund done. Try again.");
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Payments & refunds"
        description="Every checkout attempt and verified Stripe payment on AvailCore. Full refunds for eligible cancellations are processed manually here — marking one done updates the customer's receipt."
        actions={
          <>
            <ExportButton
              filename="availcore-payments"
              rows={filtered}
              columns={PAYMENT_EXPORT_COLUMNS}
              label="Export payments"
            />
            <Badge tone={readOnly ? "warning" : "success"} dot>
              {readOnly ? "Read-only demo session" : "Full admin access"}
            </Badge>
          </>
        }
      />

      {readOnly ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <p className="text-[0.8125rem] leading-relaxed">
            <strong className="font-bold">Read-only demo admin.</strong> You can review every payment and refund request,
            but &ldquo;Mark refund done&rdquo; is disabled in this session and would be rejected by the data layer. Sign in
            with admin@availcore.com to process refunds.
          </p>
        </div>
      ) : null}

      {stats.requestedCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Undo2 className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p className="text-[0.8125rem] leading-relaxed">
              <strong className="font-bold">
                {stats.requestedCount === 1
                  ? "1 full refund is waiting to be processed."
                  : `${stats.requestedCount} full refunds are waiting to be processed.`}
              </strong>{" "}
              {formatMoney(stats.requestedTotal)} total — each one comes from a paid booking cancelled at least 24 hours
              before the visit.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9 shrink-0 border-warning/30 bg-surface/70 px-3.5 text-warning hover:border-warning hover:text-warning"
            onClick={() => {
              setTab("REFUND_REQUESTED");
              setQuery("");
            }}
          >
            Show only refund requests
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Verified paid volume"
          value={formatMoney(stats.paidTotal, { compact: stats.paidTotal >= 100000 })}
          icon={Wallet}
          tone="success"
          hint={`${stats.paidCount} active paid payment${stats.paidCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Refund requested"
          value={formatMoney(stats.requestedTotal)}
          icon={Undo2}
          tone={stats.requestedCount ? "warning" : "neutral"}
          hint={
            stats.requestedCount
              ? `${stats.requestedCount} awaiting manual processing`
              : "Nothing waiting on a refund"
          }
        />
        <StatCard
          label="Refunded"
          value={formatMoney(stats.refundedTotal)}
          icon={CircleDollarSign}
          tone="brand"
          hint={`${stats.refundedCount} completed refund${stats.refundedCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Not collected"
          value={String(stats.failedCount + stats.pendingCount)}
          icon={CreditCard}
          tone="neutral"
          hint={`${stats.failedCount} failed · ${stats.pendingCount} awaiting payment`}
        />
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search payment, booking, customer, provider or Stripe ref…"
            aria-label="Search payments"
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-subtle transition hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          ) : null}
        </div>

        <div className="hidden sm:block">
          <FilterTabs
            ariaLabel="Filter payments"
            value={tab}
            onChange={setTab}
            tabs={TABS.map((value) => ({ value, label: TAB_LABELS[value], count: counts[value] ?? 0 }))}
          />
        </div>
        <Select aria-label="Filter payments" value={tab} onChange={(event) => setTab(event.target.value)} className="sm:hidden">
          {TABS.map((value) => (
            <option key={value} value={value}>
              {TAB_LABELS[value]} ({counts[value] ?? 0})
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={filtersActive ? SearchX : CreditCard}
          title={filtersActive ? "No payments match" : "No payments yet"}
          description={
            filtersActive
              ? "Try a different search term or switch back to all payments to see every checkout attempt."
              : "Payments appear here as soon as customers start checking out for accepted bookings."
          }
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setTab("ALL");
                }}
              >
                <FilterX className="size-4" aria-hidden />
                Clear all filters
              </Button>
            ) : undefined
          }
          className="py-10"
        />
      ) : (
        <>
          <p className="text-xs text-muted" aria-live="polite">
            Showing <strong className="font-semibold text-ink">{filtered.length}</strong> of {rows.length} payment
            {rows.length === 1 ? "" : "s"}
            {filtersActive ? " matching your filters" : ""}.
          </p>

          {/* Desktop table */}
          <div className="surface-card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[66rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                    <th scope="col" className="px-5 py-3.5">Payment</th>
                    <th scope="col" className="px-5 py-3.5">Booking &amp; service</th>
                    <th scope="col" className="px-5 py-3.5">Customer</th>
                    <th scope="col" className="px-5 py-3.5">Provider</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Amount</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5">Date</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((row) => {
                    const { payment, booking, customer, provider } = row;
                    const requested = payment.refundState === "REQUESTED";
                    return (
                      <tr
                        key={payment.id}
                        className={
                          requested
                            ? "bg-warning-soft/35 transition hover:bg-warning-soft/60"
                            : "transition hover:bg-surface-2/40"
                        }
                      >
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-bold text-ink">{payment.ref}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1.5 text-[0.6875rem] text-muted">
                            <CreditCard className="size-3 text-subtle" aria-hidden />
                            {payment.method && payment.method !== "-" ? payment.method : "No charge made"}
                          </p>
                          {payment.stripeRef ? (
                            <p className="mt-0.5 max-w-[10rem] truncate font-mono text-[0.625rem] text-subtle">
                              {payment.stripeRef}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[13rem] truncate font-semibold text-ink">
                            {booking?.serviceTitle ?? "Service booking"}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">
                            {booking?.ref ?? payment.bookingId}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[10rem] truncate text-[0.8125rem] text-ink">
                            {customer?.name ?? booking?.customerName ?? "Customer"}
                          </p>
                          <p className="mt-0.5 max-w-[10rem] truncate text-[0.6875rem] text-muted">
                            {customer?.email ?? "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[10rem] truncate text-[0.8125rem] text-ink">
                            {provider?.businessName ?? provider?.name ?? booking?.providerName ?? "Provider"}
                          </p>
                          <p className="mt-0.5 max-w-[10rem] truncate text-[0.6875rem] text-muted">
                            {provider?.name ?? "—"}
                          </p>
                        </td>
                        <td className="nums px-5 py-4 text-right font-bold text-ink">{formatMoney(payment.amount)}</td>
                        <td className="px-5 py-4">
                          <PaymentState payment={payment} />
                        </td>
                        <td className="px-5 py-4 text-[0.8125rem] text-muted">
                          {requested
                            ? `Req. ${formatDate(payment.refundRequestedAt ?? payment.updatedAt, { year: true })}`
                            : payment.paidAt
                              ? `Paid ${formatDate(payment.paidAt, { year: true })}`
                              : formatDate(payment.createdAt, { year: true })}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {requested ? (
                            <Button
                              variant="primary"
                              size="sm"
                              className="h-9 px-3"
                              disabled={readOnly || busy}
                              title={
                                readOnly
                                  ? "Read-only demo admin can't process refunds."
                                  : "Record this full refund as completed"
                              }
                              onClick={() => setTarget(row)}
                            >
                              <CheckCheck className="size-3.5" aria-hidden />
                              Mark refund done
                            </Button>
                          ) : payment.status === "REFUNDED" ? (
                            <span className="text-xs font-semibold text-success">
                              Refunded{payment.refundedAt ? ` ${formatDate(payment.refundedAt, { year: true })}` : ""}
                            </span>
                          ) : (
                            <span className="text-xs text-subtle">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / tablet cards */}
          <ul className="space-y-3.5 lg:hidden">
            {filtered.map((row) => {
              const { payment, booking, customer, provider } = row;
              const requested = payment.refundState === "REQUESTED";
              return (
                <li
                  key={payment.id}
                  className={`surface-card p-4 ${requested ? "border-warning/40 bg-warning-soft/20" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {booking?.serviceTitle ?? "Service booking"}
                      </p>
                      <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">
                        {payment.ref} · {booking?.ref ?? payment.bookingId}
                      </p>
                    </div>
                    <PaymentState payment={payment} />
                  </div>

                  <dl className="mt-3.5 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-3.5 text-xs">
                    <div>
                      <dt className="text-subtle">Amount</dt>
                      <dd className="nums mt-0.5 text-base font-bold text-ink">{formatMoney(payment.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">{requested ? "Refund requested" : payment.paidAt ? "Paid on" : "Created"}</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {formatDate(
                          requested
                            ? payment.refundRequestedAt ?? payment.updatedAt
                            : payment.paidAt ?? payment.createdAt,
                          { year: true },
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Customer</dt>
                      <dd className="mt-0.5 truncate font-medium text-muted">
                        {customer?.name ?? booking?.customerName ?? "Customer"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Provider</dt>
                      <dd className="mt-0.5 truncate font-medium text-muted">
                        {provider?.businessName ?? provider?.name ?? booking?.providerName ?? "Provider"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-subtle">Method</dt>
                      <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-muted">
                        <CreditCard className="size-3.5 text-subtle" aria-hidden />
                        {payment.method && payment.method !== "-" ? payment.method : "No charge made"}
                        {payment.stripeRef ? (
                          <span className="ml-1 truncate font-mono text-[0.625rem] text-subtle">{payment.stripeRef}</span>
                        ) : null}
                      </dd>
                    </div>
                  </dl>

                  {requested ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="mt-4 h-10 w-full"
                      disabled={readOnly || busy}
                      onClick={() => setTarget(row)}
                    >
                      <CheckCheck className="size-3.5" aria-hidden />
                      Mark refund done
                    </Button>
                  ) : payment.status === "REFUNDED" ? (
                    <p className="mt-4 flex items-center gap-2 rounded-xl bg-success-soft px-3.5 py-2.5 text-xs font-semibold text-success">
                      <CircleDollarSign className="size-4 shrink-0" aria-hidden />
                      Refunded{payment.refundedAt ? ` on ${formatDate(payment.refundedAt, { year: true })}` : ""}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
        onConfirm={confirmRefund}
        title="Mark this refund as done?"
        description="Only confirm after the full refund has been sent back through your payment provider. The customer's payment record will change to Refunded and the booking stays cancelled."
        confirmLabel={busy ? "Recording refund…" : "Yes, mark refund done"}
        cancelLabel="Not yet"
        tone="primary"
        loading={busy}
      >
        {target ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-bold text-ink">{target.booking?.serviceTitle ?? "Service booking"}</p>
                  <p className="mt-0.5 text-muted">
                    {target.payment.ref} · {target.booking?.ref ?? target.payment.bookingId}
                  </p>
                  <p className="mt-0.5 text-muted">
                    {target.customer?.name ?? target.booking?.customerName ?? "Customer"} ·{" "}
                    {target.customer?.email ?? "No email"}
                  </p>
                </div>
                <p className="nums shrink-0 text-base font-bold text-ink">{formatMoney(target.payment.amount)}</p>
              </div>
            </div>
            <p className="flex items-start gap-2 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning">
              <Undo2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              This is a full refund of {formatMoney(target.payment.amount)}. In this local demo no real money moves — the
              status change is recorded in the browser and the customer&apos;s payment history updates immediately.
            </p>
            {target.payment.refundRequestedAt ? (
              <p className="text-xs text-muted">
                Refund requested on {formatDateTime(target.payment.refundRequestedAt)} because the booking was cancelled at
                least 24 hours before the visit.
              </p>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
