"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  CircleDollarSign,
  ClipboardList,
  ShieldAlert,
  Undo2,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatDate, formatMoney, formatNumber, formatTime } from "@/lib/format";
import { buildMonthlySeries, isSameMonth } from "@/lib/analytics";
import type { BookingStatus } from "@/types";
import { StatusBadge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";
import { BookingsBarChart } from "@/components/dashboard/Charts";

const STATUS_ORDER: BookingStatus[] = ["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"];

const STATUS_COLOR: Record<BookingStatus, string> = {
  PENDING: "bg-warning",
  ACCEPTED: "bg-brand",
  PAID: "bg-success",
  COMPLETED: "bg-success",
  REJECTED: "bg-danger",
  CANCELLED: "bg-subtle",
};

const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  PAID: "Paid",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export function AdminOverview() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();

  const data = useMemo(() => {
    if (!db || !user) return null;
    const users = db.users;
    const services = db.services;
    const bookings = db.bookings;
    const payments = db.payments;

    const customers = users.filter((u) => u.role === "CUSTOMER").length;
    const providers = users.filter((u) => u.role === "PROVIDER").length;
    const admins = users.filter((u) => u.role === "ADMIN").length;
    const blocked = users.filter((u) => u.isBlocked).length;

    const activeServices = services.filter((s) => s.status === "ACTIVE").length;
    const monthBookings = bookings.filter((b) => isSameMonth(b.createdAt)).length;

    const paidPayments = payments.filter((p) => p.status === "PAID");
    const paidVolume = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const refunded = payments.filter((p) => p.status === "REFUNDED");
    const refundedTotal = refunded.reduce((sum, p) => sum + p.amount, 0);
    const refundRequests = payments
      .filter((p) => p.refundState === "REQUESTED")
      .sort(
        (a, b) =>
          new Date(b.refundRequestedAt ?? b.updatedAt).getTime() -
          new Date(a.refundRequestedAt ?? a.updatedAt).getTime(),
      );

    const statusCounts = STATUS_ORDER.map((status) => ({
      status,
      count: bookings.filter((b) => b.status === status).length,
    }));
    const maxStatus = Math.max(1, ...statusCounts.map((item) => item.count));

    const series = buildMonthlySeries(
      bookings.map((b) => ({ date: b.createdAt, value: 1 })),
      6,
    );

    const recentBookings = [...bookings]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);

    return {
      totals: { users: users.length, customers, providers, admins, blocked },
      services: { total: services.length, active: activeServices },
      bookingsTotal: bookings.length,
      monthBookings,
      paidVolume,
      paidCount: paidPayments.length,
      refundedTotal,
      refundedCount: refunded.length,
      refundRequests,
      statusCounts,
      maxStatus,
      series,
      recentBookings,
    };
  }, [db, user]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user || !data) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-72" />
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
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const refundTotal = data.refundRequests.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow="Admin console"
        title="Platform overview"
        description="Users, listings, bookings and money moving through AvailCore at a glance. Refunds are processed manually — anything waiting on a decision is flagged below."
        actions={
          <>
            <Link href="/dashboard/admin/payments" className={buttonStyles()}>
              <Undo2 className="size-4" aria-hidden />
              Refund queue
            </Link>
            <Link href="/dashboard/admin/users" className={buttonStyles({ variant: "outline" })}>
              Manage users
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={formatNumber(data.totals.users)}
          icon={Users}
          tone="brand"
          hint={`${data.totals.customers} customers · ${data.totals.providers} providers · ${data.totals.admins} admins`}
        />
        <StatCard
          label="Services"
          value={formatNumber(data.services.total)}
          icon={Wrench}
          tone="accent"
          hint={`${data.services.active} active · ${data.services.total - data.services.active} inactive`}
        />
        <StatCard
          label="Bookings"
          value={formatNumber(data.bookingsTotal)}
          icon={ClipboardList}
          tone="success"
          hint={`${data.monthBookings} requested this month`}
        />
        <StatCard
          label="Paid volume"
          value={formatMoney(data.paidVolume, { compact: data.paidVolume >= 100000 })}
          icon={Wallet}
          tone="success"
          hint={`${formatNumber(data.paidCount)} verified payment${data.paidCount === 1 ? "" : "s"} · ${formatMoney(data.refundedTotal)} refunded`}
        />
      </div>

      {/* Attention banner */}
      {data.refundRequests.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p className="text-[0.8125rem] leading-relaxed">
              <strong className="font-bold">
                {data.refundRequests.length === 1
                  ? "1 refund request needs manual processing."
                  : `${data.refundRequests.length} refund requests need manual processing.`}
              </strong>{" "}
              {formatMoney(refundTotal)} in full refunds is waiting on the payments queue.
              {user.readOnly ? " You're in the read-only demo admin session, so mark-refund actions are disabled." : ""}
            </p>
          </div>
          <Link
            href="/dashboard/admin/payments"
            className={buttonStyles({ size: "sm", className: "h-9 shrink-0 px-3.5" })}
          >
            Open refund queue
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
        {/* Bookings chart */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Booking requests per month</h2>
              <p className="mt-0.5 text-xs text-muted">Every request created in the last 6 months</p>
            </div>
            <span className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[0.6875rem] font-semibold text-muted">
              {data.bookingsTotal} total
            </span>
          </div>
          <div className="mt-5">
            <BookingsBarChart data={data.series} height={248} seriesLabel="Bookings" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line pt-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-brand" aria-hidden />
              {data.monthBookings} new booking{data.monthBookings === 1 ? "" : "s"} this month
            </span>
            <Link
              href="/dashboard/admin/bookings"
              className="inline-flex items-center gap-1 font-bold text-brand hover:text-brand-strong"
            >
              View all bookings
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </section>

        {/* Status breakdown */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Booking pipeline</h2>
              <p className="mt-0.5 text-xs text-muted">Where all requests stand right now</p>
            </div>
            <ClipboardList className="size-4.5 text-brand" aria-hidden />
          </div>
          <ul className="mt-5 space-y-3.5">
            {data.statusCounts.map(({ status, count }) => (
              <li key={status}>
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={status} />
                  <span className="nums text-sm font-bold text-ink">{count}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={`h-full rounded-full ${STATUS_COLOR[status]}`}
                    style={{ width: `${Math.max(count ? 5 : 0, Math.round((count / data.maxStatus) * 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-4 text-xs">
            <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
              <p className="text-[0.6875rem] text-subtle">Blocked accounts</p>
              <p className="nums mt-1 text-base font-bold text-ink">{data.totals.blocked}</p>
            </div>
            <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
              <p className="text-[0.6875rem] text-subtle">Refunds completed</p>
              <p className="nums mt-1 text-base font-bold text-ink">{data.refundedCount}</p>
            </div>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
        {/* Recent bookings */}
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <h2 className="text-base font-bold text-ink">Latest bookings</h2>
            <Link
              href="/dashboard/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-strong"
            >
              All bookings
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {data.recentBookings.map((booking) => (
              <li key={booking.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[0.625rem] font-semibold tracking-wider text-subtle">
                      {booking.ref}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-ink">{booking.serviceTitle}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {booking.customerName} → {booking.providerName} ·{" "}
                    {formatDate(booking.scheduledAt, { weekday: true })} at {formatTime(booking.scheduledAt)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="nums text-sm font-bold text-ink">{formatMoney(booking.amount)}</p>
                  <p className="mt-0.5 text-[0.625rem] text-subtle">
                    req. {formatDate(booking.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Refund queue + ops */}
        <aside className="space-y-6">
          <section className="surface-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-base font-bold text-ink">Refund requests</h2>
                <p className="mt-0.5 text-xs text-muted">Full refunds after eligible cancellations</p>
              </div>
              <Undo2 className="size-4.5 text-warning" aria-hidden />
            </div>
            {data.refundRequests.length === 0 ? (
              <div className="px-5 py-7 text-center">
                <p className="text-sm font-semibold text-ink">Nothing to process</p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                  Refund requests appear here when a customer cancels a paid booking at least 24 hours before the visit.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.refundRequests.map((payment) => {
                  const booking = db.bookings.find((b) => b.id === payment.bookingId);
                  return (
                    <li key={payment.id} className="px-4 py-3.5 sm:px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">
                            {booking?.serviceTitle ?? "Service booking"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {booking?.customerName ?? "Customer"} · {payment.ref}
                          </p>
                          <p className="mt-1 text-[0.6875rem] text-subtle">
                            Cancelled {formatDate(payment.refundRequestedAt ?? payment.updatedAt, { year: true })}
                          </p>
                        </div>
                        <p className="nums shrink-0 text-sm font-bold text-ink">{formatMoney(payment.amount)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="border-t border-line bg-surface-2/40 px-4 py-3 sm:px-5">
              <Link
                href="/dashboard/admin/payments"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-strong"
              >
                Go to payments queue
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="text-base font-bold text-ink">Admin quick links</h2>
            <div className="mt-4 space-y-2">
              <Link
                href="/dashboard/admin/users"
                className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full justify-between" })}
              >
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="size-4" aria-hidden />
                  Users &amp; roles
                </span>
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <Link
                href="/dashboard/admin/services"
                className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full justify-between" })}
              >
                <span className="inline-flex items-center gap-2">
                  <Wrench className="size-4" aria-hidden />
                  Service catalogue
                </span>
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <Link
                href="/dashboard/admin/payments"
                className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full justify-between" })}
              >
                <span className="inline-flex items-center gap-2">
                  <CircleDollarSign className="size-4" aria-hidden />
                  Payments &amp; refunds
                </span>
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </section>

          {user.readOnly ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning-soft p-4 text-xs leading-relaxed text-warning">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                <strong className="font-bold">Read-only demo admin.</strong> You can open every screen and inspect
                everything, but role changes, blocks, catalogue changes and refund processing are disabled.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line-strong p-4 text-xs leading-relaxed text-muted">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <p>
                <strong className="font-semibold text-ink">You have full admin access.</strong> Role changes, blocks and
                refund processing take effect immediately and are recorded in this browser&apos;s local demo database.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
