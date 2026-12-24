"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CalendarClock,
  CheckCheck,
  CircleAlert,
  Clock3,
  CreditCard,
  MapPin,
  Search,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatDate, formatDuration, formatMoney, formatTime, firstName } from "@/lib/format";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function CustomerOverview() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();

  const data = useMemo(() => {
    if (!db || !user) return null;
    const bookings = db.bookings.filter((b) => b.customerId === user.id);
    const payments = db.payments.filter((p) => p.customerId === user.id);
    const now = Date.now();
    const active = bookings.filter(
      (b) => ["PENDING", "ACCEPTED", "PAID"].includes(b.status) && new Date(b.scheduledAt).getTime() >= now - 3 * 3600000,
    );
    const upcoming = [...active].sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );
    const nextVisit = upcoming.find((b) => b.status === "PAID") ?? upcoming.find((b) => b.status === "ACCEPTED") ?? upcoming[0];
    const awaiting = active.filter((b) => b.status === "ACCEPTED");
    const completed = bookings.filter((b) => b.status === "COMPLETED");
    const paidPayments = payments.filter((p) => p.status === "PAID");
    const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const recent = [...bookings].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ).slice(0, 5);
    return { bookings, upcoming, nextVisit, awaiting, completedCount: completed.length, totalPaid, recent };
  }, [db, user]);

  if (error && !db) {
    return <ErrorState message={error} onRetry={retry} />;
  }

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
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  const { upcoming, nextVisit, awaiting, completedCount, totalPaid, recent } = data;
  const categoryOf = (categoryId: string) => db.categories.find((c) => c.id === categoryId);
  const awaitingTotal = awaiting.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow="Customer workspace"
        title={`${greeting()}, ${firstName(user.name)}.`}
        description="Track visits, pay for accepted bookings and rebook your favourite pros in a couple of taps."
        actions={
          <Link href="/services" className={buttonStyles()}>
            <Search className="size-4" aria-hidden />
            Book a service
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Upcoming visits"
          value={String(upcoming.length)}
          icon={CalendarDays}
          tone="brand"
          hint={nextVisit ? `Next: ${formatDate(nextVisit.scheduledAt, { weekday: true })} at ${formatTime(nextVisit.scheduledAt)}` : "Nothing scheduled yet"}
        />
        <StatCard
          label="Awaiting payment"
          value={String(awaiting.length)}
          icon={CreditCard}
          tone={awaiting.length ? "warning" : "neutral"}
          hint={awaiting.length ? `${formatMoney(awaitingTotal)} due to lock your slot${awaiting.length > 1 ? "s" : ""}` : "All accepted jobs are paid"}
        />
        <StatCard
          label="Completed jobs"
          value={String(completedCount)}
          icon={CheckCheck}
          tone="success"
          hint="Services marked complete by your provider"
        />
        <StatCard
          label="Total paid"
          value={formatMoney(totalPaid)}
          icon={Wallet}
          tone="accent"
          hint="Verified card payments, excluding refunds"
        />
      </div>

      {awaiting.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p className="text-[0.8125rem] leading-relaxed">
              <strong className="font-bold">
                {awaiting.length === 1 ? "One accepted booking is ready for payment." : `${awaiting.length} accepted bookings are waiting for payment.`}
              </strong>{" "}
              Your slot is locked only after Stripe confirms the payment.
            </p>
          </div>
          <Link
            href={
              awaiting.length === 1
                ? `/dashboard/customer/payment/checkout/${awaiting[0].id}`
                : "/dashboard/customer/bookings"
            }
            className={buttonStyles({ size: "sm", className: "h-9 shrink-0 px-3.5" })}
          >
            {awaiting.length === 1 ? `Pay ${formatMoney(awaiting[0].amount)}` : "Review bookings"}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
        <div className="space-y-6">
          {/* Next visit */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-ink">Next visit</h2>
              <Link href="/dashboard/customer/bookings" className="text-xs font-bold text-brand hover:text-brand-strong">
                All bookings
              </Link>
            </div>

            {nextVisit ? (
              <article className="surface-card overflow-hidden">
                <div className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-28 sm:w-36">
                      <ServiceImage
                        src={nextVisit.serviceImage}
                        alt={nextVisit.serviceTitle}
                        fallbackSlug={categoryOf(nextVisit.categoryId)?.slug}
                        className="size-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[0.6875rem] font-semibold tracking-wider text-subtle">
                          {nextVisit.ref}
                        </span>
                        <StatusBadge status={nextVisit.status} />
                        {nextVisit.status === "ACCEPTED" ? (
                          <span className="text-[0.6875rem] font-semibold text-warning">Payment needed</span>
                        ) : null}
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold leading-snug text-ink">{nextVisit.serviceTitle}</h3>
                      <p className="mt-0.5 text-xs font-medium text-muted">with {nextVisit.providerName}</p>
                      <div className="mt-3 grid gap-1.5 text-[0.8125rem] text-muted sm:grid-cols-2">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="size-4 shrink-0 text-brand" aria-hidden />
                          {formatDate(nextVisit.scheduledAt, { weekday: true })}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="size-4 shrink-0 text-brand" aria-hidden />
                          {formatTime(nextVisit.scheduledAt)} · {formatDuration(nextVisit.duration)}
                        </span>
                        <span className="inline-flex items-start gap-1.5 sm:col-span-2">
                          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                          <span className="line-clamp-2">{nextVisit.address}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="nums text-sm">
                      <span className="text-muted">Total </span>
                      <strong className="text-lg font-bold text-ink">{formatMoney(nextVisit.amount)}</strong>
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Link
                        href={`/dashboard/customer/bookings/${nextVisit.id}`}
                        className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 px-4" })}
                      >
                        View details
                      </Link>
                      {nextVisit.status === "ACCEPTED" ? (
                        <Link
                          href={`/dashboard/customer/payment/checkout/${nextVisit.id}`}
                          className={buttonStyles({ size: "sm", className: "h-10 px-4" })}
                        >
                          Pay now
                          <ArrowRight className="size-4" aria-hidden />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No visits scheduled"
                description="When you book a service, your next appointment, its status and payment shortcut will show up right here."
                action={
                  <Link href="/services" className={buttonStyles()}>
                    Browse services
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                }
                className="py-9 sm:py-10"
              />
            )}
          </section>

          {/* Recent bookings */}
          <section className="surface-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
              <h2 className="text-base font-bold text-ink">Recent bookings</h2>
              <Link href="/dashboard/customer/bookings" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-strong">
                View all
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            {recent.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-semibold text-ink">No bookings yet</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                  Your requests, accepted jobs and completed visits will be listed here.
                </p>
                <Link href="/services" className={buttonStyles({ size: "sm", className: "mt-4" })}>
                  Find a service
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((booking) => (
                  <li key={booking.id}>
                    <Link
                      href={`/dashboard/customer/bookings/${booking.id}`}
                      className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-surface-2/60 sm:px-5"
                    >
                      <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                        <ServiceImage
                          src={booking.serviceImage}
                          alt=""
                          fallbackSlug={categoryOf(booking.categoryId)?.slug}
                          className="size-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-bold text-ink group-hover:text-brand">{booking.serviceTitle}</p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {formatDate(booking.scheduledAt, { weekday: true })} · {formatTime(booking.scheduledAt)} · {booking.providerName}
                        </p>
                      </div>
                      <div className="hidden shrink-0 text-right sm:block">
                        <p className="nums text-sm font-bold text-ink">{formatMoney(booking.amount)}</p>
                        <p className="mt-0.5 font-mono text-[0.625rem] text-subtle">{booking.ref}</p>
                      </div>
                      <StatusBadge status={booking.status} className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right rail */}
        <aside className="space-y-6">
          <section className="surface-card p-5">
            <h2 className="text-base font-bold text-ink">Payments</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Pay only after a provider accepts. Every card payment is verified by Stripe before your booking is marked
              paid.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
                <dt className="text-[0.6875rem] font-medium text-subtle">Paid to date</dt>
                <dd className="nums mt-1 font-display text-lg font-bold text-ink">{formatMoney(totalPaid)}</dd>
              </div>
              <div className="rounded-xl bg-surface-2/70 px-3.5 py-3">
                <dt className="text-[0.6875rem] font-medium text-subtle">Due now</dt>
                <dd className="nums mt-1 font-display text-lg font-bold text-ink">{formatMoney(awaitingTotal)}</dd>
              </div>
            </dl>
            <Link
              href="/dashboard/customer/payments"
              className={buttonStyles({ variant: "outline", size: "sm", className: "mt-4 w-full" })}
            >
              View payment history
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </section>

          <section className="blueprint relative overflow-hidden rounded-2xl p-5 text-white shadow-card">
            <p className="eyebrow text-blue-200">Need a different service?</p>
            <h3 className="mt-2 text-lg font-bold leading-snug">Plumbing, AC, cleaning or a fresh coat of paint.</h3>
            <p className="mt-2 text-xs leading-relaxed text-blue-100/70">
              Eight categories, vetted local pros and upfront prices across Dhaka.
            </p>
            <Link
              href="/services"
              className={buttonStyles({ variant: "white", size: "sm", className: "mt-4 h-9 px-3.5" })}
            >
              Explore services
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </section>

          <div className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line-strong p-4 text-xs leading-relaxed text-muted">
            <Clock3 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <p>
              <strong className="font-semibold text-ink">Cancellation policy.</strong> Unpaid bookings cancel free at
              any time. Paid bookings cancelled at least 24 hours before the visit qualify for a full refund.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
