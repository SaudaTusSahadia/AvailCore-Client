"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  Clock3,
  MapPin,
  Plus,
  Star,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatDate, formatDuration, formatMoney, formatTime, firstName } from "@/lib/format";
import { buildMonthlySeries, isSameMonth } from "@/lib/analytics";
import type { Booking } from "@/types";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";
import { EarningsChart } from "@/components/dashboard/Charts";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function UpcomingRow({ booking, categorySlug }: { booking: Booking; categorySlug?: string }) {
  return (
    <li>
      <Link
        href="/dashboard/provider/bookings"
        className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-surface-2/60 sm:px-5"
      >
        <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-surface-2">
          <ServiceImage src={booking.serviceImage} alt="" fallbackSlug={categorySlug || undefined} className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink group-hover:text-brand">{booking.serviceTitle}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {booking.customerName} · {formatDate(booking.scheduledAt, { weekday: true })} at{" "}
            {formatTime(booking.scheduledAt)}
          </p>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <p className="nums text-sm font-bold text-ink">{formatMoney(booking.amount)}</p>
          <p className="mt-0.5 font-mono text-[0.625rem] text-subtle">{booking.ref}</p>
        </div>
        <StatusBadge status={booking.status} className="shrink-0" />
      </Link>
    </li>
  );
}

export function ProviderOverview() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();

  const data = useMemo(() => {
    if (!db || !user) return null;
    const services = db.services.filter((s) => s.providerId === user.id);
    const bookings = db.bookings.filter((b) => b.providerId === user.id);
    const payments = db.payments.filter((p) => p.providerId === user.id);
    const now = Date.now();

    const pending = bookings
      .filter((b) => b.status === "PENDING")
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    const upcoming = bookings
      .filter(
        (b) =>
          ["ACCEPTED", "PAID"].includes(b.status) &&
          new Date(b.scheduledAt).getTime() + b.duration * 60000 > now,
      )
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    const awaitingPayment = bookings.filter((b) => b.status === "ACCEPTED");
    const completed = bookings.filter((b) => b.status === "COMPLETED");
    const earnedPayments = payments.filter((p) => p.status === "PAID");
    const totalEarned = earnedPayments.reduce((sum, p) => sum + p.amount, 0);
    const monthEarned = earnedPayments
      .filter((p) => isSameMonth(p.paidAt ?? p.updatedAt))
      .reduce((sum, p) => sum + p.amount, 0);
    const securedUpcoming = payments
      .filter((p) => p.status === "PAID" && p.refundState === "NONE")
      .reduce((sum, p) => sum + p.amount, 0);

    const series = buildMonthlySeries(
      earnedPayments.map((p) => ({ date: p.paidAt ?? p.updatedAt, value: p.amount })),
      6,
    );

    const activeServices = services.filter((s) => s.status === "ACTIVE");
    const recentCompleted = [...completed]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 4);

    return {
      services,
      activeServices,
      pending,
      upcoming,
      awaitingPayment,
      completedCount: completed.length,
      totalEarned,
      monthEarned,
      securedUpcoming,
      series,
      recentCompleted,
      pendingTotal: pending.reduce((sum, b) => sum + b.amount, 0),
    };
  }, [db, user]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user || !data) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-80" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const categorySlug = (categoryId: string) => db.categories.find((c) => c.id === categoryId)?.slug;
  const business = user.businessName ?? user.name;
  const nextJob = data.upcoming[0];

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow="Provider workspace"
        title={`${greeting()}, ${firstName(user.name)}.`}
        description={`Here's what's happening at ${business} — requests to answer, visits coming up and how the month is going.`}
        actions={
          <>
            <Link href="/dashboard/provider/services/new" className={buttonStyles()}>
              <Plus className="size-4" aria-hidden />
              Add a service
            </Link>
            <Link href="/dashboard/provider/bookings" className={buttonStyles({ variant: "outline" })}>
              Manage bookings
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="New requests"
          value={String(data.pending.length)}
          icon={BellRing}
          tone={data.pending.length ? "warning" : "neutral"}
          hint={
            data.pending.length
              ? `${formatMoney(data.pendingTotal)} waiting for your reply`
              : "You're all caught up"
          }
        />
        <StatCard
          label="Upcoming visits"
          value={String(data.upcoming.length)}
          icon={CalendarDays}
          tone="brand"
          hint={nextJob ? `Next: ${formatDate(nextJob.scheduledAt, { weekday: true })} at ${formatTime(nextJob.scheduledAt)}` : "Nothing on the calendar"}
        />
        <StatCard
          label="Earned this month"
          value={formatMoney(data.monthEarned)}
          icon={TrendingUp}
          tone="success"
          hint="Verified card payments received this month"
        />
        <StatCard
          label="Completed jobs"
          value={String(data.completedCount)}
          icon={CheckCheck}
          tone="accent"
          hint={`${data.activeServices.length} active service${data.activeServices.length === 1 ? "" : "s"} listed`}
        />
      </div>

      {data.pending.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <BellRing className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p className="text-[0.8125rem] leading-relaxed">
              <strong className="font-bold">
                {data.pending.length === 1
                  ? `${data.pending[0].customerName} is waiting for an answer.`
                  : `${data.pending.length} customers are waiting for an answer.`}
              </strong>{" "}
              Accept only if you can make the time slot — overlapping jobs are blocked automatically.
            </p>
          </div>
          <Link
            href="/dashboard/provider/bookings"
            className={buttonStyles({ size: "sm", className: "h-9 shrink-0 px-3.5" })}
          >
            Review requests
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
        {/* Earnings chart */}
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">Earnings trend</h2>
              <p className="mt-0.5 text-xs text-muted">Verified payments over the last 6 months</p>
            </div>
            <div className="text-right">
              <p className="nums font-display text-2xl font-bold leading-none text-ink">
                {formatMoney(data.totalEarned)}
              </p>
              <p className="mt-1 text-[0.6875rem] text-subtle">all-time earnings</p>
            </div>
          </div>
          <div className="mt-5">
            <EarningsChart data={data.series} height={232} seriesLabel="Earnings" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line pt-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="size-3.5 text-brand" aria-hidden />
              {formatMoney(data.securedUpcoming)} secured across all paid bookings
            </span>
            <Link
              href="/dashboard/provider/earnings"
              className="inline-flex items-center gap-1 font-bold text-brand hover:text-brand-strong"
            >
              Full earnings ledger
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </section>

        {/* Upcoming schedule */}
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold text-ink">Coming up</h2>
              <p className="mt-0.5 text-xs text-muted">Confirmed and paid visits</p>
            </div>
            <CalendarClock className="size-4.5 text-brand" aria-hidden />
          </div>
          {data.upcoming.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-semibold text-ink">No upcoming visits</p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                Accepted bookings appear here once they are paid and confirmed.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.upcoming.slice(0, 5).map((booking) => (
                <UpcomingRow key={booking.id} booking={booking} categorySlug={categorySlug(booking.categoryId)} />
              ))}
            </ul>
          )}
          {data.upcoming.length > 0 ? (
            <div className="border-t border-line bg-surface-2/40 px-4 py-3 sm:px-5">
              <p className="text-[0.6875rem] leading-relaxed text-muted">
                <strong className="font-semibold text-ink">Tip:</strong> a booking can only be marked complete after
                the customer&apos;s payment is verified.{" "}
                {data.awaitingPayment.length > 0
                  ? `${data.awaitingPayment.length} accepted job${data.awaitingPayment.length === 1 ? " is" : "s are"} still awaiting payment.`
                  : ""}
              </p>
            </div>
          ) : null}
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
        {/* Recent completed */}
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <h2 className="text-base font-bold text-ink">Recently completed</h2>
            <Link
              href="/dashboard/provider/bookings"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-strong"
            >
              All bookings
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          {data.recentCompleted.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-semibold text-ink">No completed jobs yet</p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                Completed visits will be listed here with what you earned.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentCompleted.map((booking) => (
                <li key={booking.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                  <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <ServiceImage
                      src={booking.serviceImage}
                      alt=""
                      fallbackSlug={categorySlug(booking.categoryId)}
                      className="size-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{booking.serviceTitle}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {booking.customerName} · {formatDate(booking.scheduledAt, { weekday: true })}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="nums text-sm font-bold text-ink">{formatMoney(booking.amount)}</p>
                    <p className="mt-0.5 font-mono text-[0.625rem] text-subtle">{booking.ref}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right rail */}
        <aside className="space-y-6">
          <section className="surface-card p-5">
            <h2 className="text-base font-bold text-ink">Your listing</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
                <dt className="text-[0.6875rem] font-medium text-subtle">Active services</dt>
                <dd className="nums mt-1 font-display text-xl font-bold text-ink">
                  {data.activeServices.length}
                  <span className="ml-1 text-xs font-medium text-subtle">/ {data.services.length}</span>
                </dd>
              </div>
              <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
                <dt className="text-[0.6875rem] font-medium text-subtle">Customer rating</dt>
                <dd className="mt-1 inline-flex items-center gap-1 font-display text-xl font-bold text-ink">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  <span className="nums">{user.rating ? user.rating.toFixed(1) : "New"}</span>
                </dd>
              </div>
            </dl>
            <div className="mt-4 space-y-2">
              <Link
                href="/dashboard/provider/services"
                className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full" })}
              >
                <Wrench className="size-4" aria-hidden />
                Manage services
              </Link>
              <Link
                href="/dashboard/provider/services/new"
                className={buttonStyles({ variant: "ghost", size: "sm", className: "h-10 w-full" })}
              >
                <Plus className="size-4" aria-hidden />
                List a new service
              </Link>
            </div>
          </section>

          {nextJob ? (
            <section className="blueprint relative overflow-hidden rounded-2xl p-5 text-white shadow-card">
              <p className="eyebrow text-blue-200">Next visit</p>
              <h3 className="mt-2 text-lg font-bold leading-snug">{nextJob.serviceTitle}</h3>
              <p className="mt-1 text-xs font-medium text-blue-100/80">{nextJob.customerName}</p>
              <div className="mt-3.5 space-y-1.5 text-[0.8125rem] text-blue-50/90">
                <p className="inline-flex items-center gap-2">
                  <Clock3 className="size-4 shrink-0 text-blue-200" aria-hidden />
                  {formatDate(nextJob.scheduledAt, { weekday: true, year: true })} at {formatTime(nextJob.scheduledAt)}
                </p>
                <p className="inline-flex items-center gap-2">
                  <CalendarClock className="size-4 shrink-0 text-blue-200" aria-hidden />
                  {formatDuration(nextJob.duration)}
                </p>
                <p className="inline-flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-blue-200" aria-hidden />
                  <span className="line-clamp-2">{nextJob.address}</span>
                </p>
              </div>
              <Link
                href="/dashboard/provider/bookings"
                className={buttonStyles({ variant: "white", size: "sm", className: "mt-4 h-9 px-3.5" })}
              >
                Open job details
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </section>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No visit scheduled"
              description="When a customer's booking is accepted and paid, your next visit shows up here with their address and time."
              action={
                <Link href="/dashboard/provider/services" className={buttonStyles({ variant: "outline", size: "sm" })}>
                  Check your services
                </Link>
              }
              className="py-8"
            />
          )}
        </aside>
      </div>
    </div>
  );
}
