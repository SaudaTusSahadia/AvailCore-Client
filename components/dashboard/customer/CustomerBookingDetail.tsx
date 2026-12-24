"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  CircleSlash,
  Clock3,
  CreditCard,
  MapPin,
  MessageSquareText,
  Phone,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { cancelBooking } from "@/lib/db";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatLongDate,
  formatMoney,
  formatTime,
} from "@/lib/format";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { BookingTimeline } from "@/components/dashboard/BookingTimeline";
import { toast } from "sonner";

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

export function CustomerBookingDetail({ bookingId }: { bookingId: string }) {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const booking = useMemo(() => db?.bookings.find((b) => b.id === bookingId), [bookingId, db]);

  if (error && !db) {
    return <ErrorState message={error} onRetry={retry} />;
  }
  if (!ready || !db || !user) return <DetailSkeleton />;

  if (!booking || booking.customerId !== user.id) {
    return (
      <EmptyState
        icon={Search}
        title="Booking not found"
        description="This booking doesn't exist, or it belongs to a different account. Head back to your bookings to pick up where you left off."
        action={
          <Link href="/dashboard/customer/bookings" className={buttonStyles()}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to my bookings
          </Link>
        }
      />
    );
  }

  const payment = db.payments.find((p) => p.bookingId === booking.id) ?? null;
  const provider = db.users.find((u) => u.id === booking.providerId);
  const service = db.services.find((s) => s.id === booking.serviceId);
  const category = db.categories.find((c) => c.id === booking.categoryId);
  const now = Date.now();
  const isUpcoming = new Date(booking.scheduledAt).getTime() + booking.duration * 60000 > now;
  const hoursToStart = (new Date(booking.scheduledAt).getTime() - now) / 3600000;
  const isPaid = booking.status === "PAID" && payment?.status === "PAID";
  const refundEligible = isPaid && hoursToStart >= 24;
  const canCancel = ["PENDING", "ACCEPTED", "PAID"].includes(booking.status);
  const showProviderContact = ["ACCEPTED", "PAID", "COMPLETED"].includes(booking.status) && Boolean(provider?.phone);

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const result = cancelBooking(booking.id, user.id);
      setCancelOpen(false);
      toast.success("Booking cancelled.", { description: result.note });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't cancel this booking. Try again.");
    } finally {
      setCancelling(false);
    }
  };

  const lastTimelineNote = [...booking.timeline].reverse().find((event) => event.note)?.note;
  const dialogTitle = isPaid ? "Cancel this paid booking?" : "Cancel this booking?";
  const dialogDescription = isPaid
    ? refundEligible
      ? `You're cancelling about ${Math.max(1, Math.round(hoursToStart))} hours before the visit. That's at least 24 hours ahead, so the full ${formatMoney(booking.amount)} qualifies for a refund.`
      : `The visit starts in under 24 hours, so this booking isn't eligible for a refund under our policy.`
    : "No payment has been taken. Cancelling frees the slot for someone else, and you can rebook any time.";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to my bookings
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[0.6875rem] font-semibold tracking-wider text-subtle">{booking.ref}</span>
            <StatusBadge status={booking.status} />
            {payment?.refundState === "REQUESTED" ? (
              <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[0.6875rem] font-bold leading-none text-warning">
                Refund requested
              </span>
            ) : null}
          </div>
          <h1 className="mt-2 text-2xl font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[1.85rem]">
            {booking.serviceTitle}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Requested {formatDate(booking.createdAt, { year: true })} · with{" "}
            <strong className="font-semibold text-ink">{booking.providerName}</strong>
          </p>
        </div>
      </header>

      {/* Status callout */}
      {booking.status === "PENDING" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-brand/20 bg-brand-soft/60 px-4 py-3.5">
          <Clock3 className="mt-0.5 size-4.5 shrink-0 text-brand" aria-hidden />
          <p className="text-[0.8125rem] leading-relaxed text-ink">
            <strong className="font-bold">Request sent — waiting for {booking.providerName} to accept.</strong> No
            payment is needed yet. Once accepted, payment opens here and your slot is held after Stripe confirms it.
          </p>
        </div>
      ) : null}
      {booking.status === "ACCEPTED" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p className="text-[0.8125rem] leading-relaxed">
              <strong className="font-bold">Accepted! Pay {formatMoney(booking.amount)} to lock your slot.</strong> The
              booking is marked paid only after Stripe verifies the payment.
            </p>
          </div>
          <Link
            href={`/dashboard/customer/payment/checkout/${booking.id}`}
            className={buttonStyles({ size: "sm", className: "h-10 shrink-0 px-4" })}
          >
            <CreditCard className="size-4" aria-hidden />
            Pay now
          </Link>
        </div>
      ) : null}
      {booking.status === "REJECTED" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-danger">
          <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <div className="text-[0.8125rem] leading-relaxed">
            <p className="font-bold">The provider couldn&apos;t take this request.</p>
            {booking.rejectionNote ? <p className="mt-1">{booking.rejectionNote}</p> : null}
            <p className="mt-1">No payment was taken. You can book another time or pick a different professional.</p>
          </div>
        </div>
      ) : null}
      {booking.status === "CANCELLED" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2/70 px-4 py-3.5 text-muted">
          <CircleSlash className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <div className="text-[0.8125rem] leading-relaxed">
            <p className="font-bold text-ink">This booking was cancelled.</p>
            {payment?.refundState === "REQUESTED" ? (
              <p className="mt-1">
                A full refund of {formatMoney(payment.amount)} has been requested. Our team processes refunds manually
                within 5–7 working days — you&apos;ll see the status update in your payment history.
              </p>
            ) : payment?.refundState === "REFUNDED" ? (
              <p className="mt-1">
                Your refund of {formatMoney(payment.amount)} was processed
                {payment.refundedAt ? ` on ${formatDate(payment.refundedAt, { year: true })}` : ""}.
              </p>
            ) : (
              <p className="mt-1">{lastTimelineNote ?? "No payment was captured for this booking."}</p>
            )}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          {/* Visit details */}
          <section className="surface-card overflow-hidden">
            <div className="relative aspect-[16/8] max-h-60 w-full overflow-hidden bg-surface-2">
              <ServiceImage
                src={booking.serviceImage}
                alt={booking.serviceTitle}
                fallbackSlug={category?.slug}
                className="size-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06142c]/70 via-[#06142c]/10 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-2 text-white">
                <div>
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-blue-100/80">
                    Scheduled visit
                  </p>
                  <p className="mt-0.5 font-display text-xl font-bold leading-tight sm:text-2xl">
                    {formatLongDate(booking.scheduledAt)}
                  </p>
                </div>
                <span className="nums rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-navy">
                  {formatTime(booking.scheduledAt)} · {formatDuration(booking.duration)}
                </span>
              </div>
            </div>

            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <CalendarDays className="size-4.5" aria-hidden />
                </span>
                <div>
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">Date & time</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">
                    {formatDate(booking.scheduledAt, { weekday: true, year: true })}
                  </p>
                  <p className="text-xs text-muted">
                    {formatTime(booking.scheduledAt)} – {formatTime(new Date(new Date(booking.scheduledAt).getTime() + booking.duration * 60000))}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <MapPin className="size-4.5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">Service address</p>
                  <p className="mt-0.5 text-sm font-semibold leading-relaxed text-ink">{booking.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <UserRound className="size-4.5" aria-hidden />
                </span>
                <div>
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">Booked for</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">{booking.customerName}</p>
                  <p className="text-xs text-muted">{booking.customerPhone || user.phone || "No phone on file"}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <MessageSquareText className="size-4.5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">Notes for the provider</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink">
                    {booking.notes || <span className="text-muted">No special notes added.</span>}
                  </p>
                </div>
              </div>
            </div>

            {category ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-2/40 px-4 py-3 sm:px-5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                  <CategoryIcon slug={category.slug} className="size-4 text-brand" />
                  {category.name}
                </span>
                {service && service.status === "ACTIVE" ? (
                  <Link
                    href={`/services/${service.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-brand-strong"
                  >
                    View service page
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Timeline */}
          <section className="surface-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-muted">
                <ReceiptText className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Booking timeline</h2>
                <p className="text-xs text-muted">Every status change, timestamped.</p>
              </div>
            </div>
            <div className="mt-5">
              <BookingTimeline events={booking.timeline} />
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          {/* Payment summary */}
          <section className="surface-card overflow-hidden">
            <div className="border-b border-line bg-surface-2/40 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-ink">Payment summary</h2>
                {payment ? <StatusBadge status={payment.status} /> : null}
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[0.6875rem] font-medium uppercase tracking-wider text-subtle">Total amount</p>
                  <p className="nums mt-1 font-display text-[2rem] font-bold leading-none text-ink">
                    {formatMoney(booking.amount)}
                  </p>
                </div>
                <span className="rounded-lg bg-surface-2 px-2.5 py-1.5 font-mono text-[0.625rem] text-muted">BDT</span>
              </div>

              <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                <Row label="Booking ref">
                  <span className="font-mono text-xs">{booking.ref}</span>
                </Row>
                <Row label="Payment ref">
                  <span className="font-mono text-xs">{payment?.ref ?? "—"}</span>
                </Row>
                <Row label="Method">{payment?.method && payment.method !== "—" ? payment.method : "Not paid yet"}</Row>
                {payment?.paidAt ? <Row label="Paid on">{formatDateTime(payment.paidAt)}</Row> : null}
                {payment?.stripeRef ? (
                  <Row label="Stripe ref">
                    <span className="break-all font-mono text-[0.6875rem] font-medium text-muted">{payment.stripeRef}</span>
                  </Row>
                ) : null}
                <Row label="Refund">
                  {payment?.refundState === "REQUESTED" ? (
                    <span className="text-warning">Requested</span>
                  ) : payment?.refundState === "REFUNDED" ? (
                    <span className="text-success">Refunded</span>
                  ) : (
                    <span className="text-muted">Not applicable</span>
                  )}
                </Row>
              </dl>

              {/* Primary action per status */}
              <div className="mt-5 space-y-2.5 border-t border-dashed border-line pt-5">
                {booking.status === "PENDING" ? (
                  <div className="rounded-xl bg-surface-2/70 px-3.5 py-3 text-xs leading-relaxed text-muted">
                    <strong className="font-semibold text-ink">Nothing to pay yet.</strong> Payment opens the moment{" "}
                    {booking.providerName} accepts this request.
                  </div>
                ) : null}

                {booking.status === "ACCEPTED" ? (
                  <>
                    <Link
                      href={`/dashboard/customer/payment/checkout/${booking.id}`}
                      className={buttonStyles({ size: "lg", className: "w-full" })}
                    >
                      <CreditCard className="size-4" aria-hidden />
                      Pay {formatMoney(booking.amount)} now
                    </Link>
                    <p className="flex items-start justify-center gap-1.5 text-center text-[0.6875rem] leading-relaxed text-muted">
                      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                      Secure checkout · test cards provided on the next screen
                    </p>
                  </>
                ) : null}

                {booking.status === "PAID" ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-3 text-success">
                    <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                    <p className="text-xs leading-relaxed">
                      <strong className="font-bold">Paid & confirmed.</strong>{" "}
                      {isUpcoming
                        ? `${booking.providerName} is scheduled to arrive on ${formatDate(booking.scheduledAt, { weekday: true })} at ${formatTime(booking.scheduledAt)}.`
                        : "The provider will mark the visit complete after the service."}
                    </p>
                  </div>
                ) : null}

                {booking.status === "COMPLETED" ? (
                  <>
                    <div className="flex items-start gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-3 text-success">
                      <BadgeCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                      <p className="text-xs leading-relaxed">
                        <strong className="font-bold">Service completed.</strong> Thanks for using AvailCore. Your
                        receipt stays available in Payments.
                      </p>
                    </div>
                    <Link
                      href={service && service.status === "ACTIVE" ? `/services/${service.id}` : "/services"}
                      className={buttonStyles({ variant: "outline", className: "w-full" })}
                    >
                      <RotateCcw className="size-4" aria-hidden />
                      Book this again
                    </Link>
                  </>
                ) : null}

                {booking.status === "REJECTED" || booking.status === "CANCELLED" ? (
                  <Link
                    href={service && service.status === "ACTIVE" ? `/services/${service.id}` : "/services"}
                    className={buttonStyles({ className: "w-full" })}
                  >
                    <Search className="size-4" aria-hidden />
                    {booking.status === "REJECTED" ? "Find another service" : "Book this service again"}
                  </Link>
                ) : null}

                {canCancel ? (
                  <Button
                    variant="danger-soft"
                    className="w-full"
                    onClick={() => setCancelOpen(true)}
                  >
                    <CircleSlash className="size-4" aria-hidden />
                    {isPaid ? "Cancel booking" : "Cancel request"}
                  </Button>
                ) : null}
              </div>
            </div>
          </section>

          {/* Provider card */}
          {provider ? (
            <section className="surface-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-ink">Your professional</h2>
                {provider.rating ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                    <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                    <span className="nums">{provider.rating.toFixed(1)}</span>
                  </span>
                ) : null}
              </div>
              <div className="mt-3">
                <p className="text-sm font-bold text-ink">{provider.businessName ?? provider.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Led by {provider.name}
                  {provider.since ? ` · on the tools since ${provider.since}` : ""}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">{provider.bio}</p>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                {showProviderContact && provider.phone ? (
                  <a
                    href={`tel:${provider.phone.replace(/\s/g, "")}`}
                    className={buttonStyles({ variant: "outline", size: "sm", className: "h-10 w-full" })}
                  >
                    <Phone className="size-4" aria-hidden />
                    Call {provider.phone}
                  </a>
                ) : (
                  <p className="rounded-xl bg-surface-2/70 px-3.5 py-2.5 text-[0.6875rem] leading-relaxed text-muted">
                    Contact details are shared with you as soon as the provider accepts this booking.
                  </p>
                )}
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelling) setCancelOpen(false);
        }}
        onConfirm={confirmCancel}
        title={dialogTitle}
        description={dialogDescription}
        confirmLabel={
          cancelling
            ? "Cancelling…"
            : isPaid
              ? refundEligible
                ? "Cancel & request refund"
                : "Cancel without refund"
              : "Cancel booking"
        }
        cancelLabel="Keep my booking"
        tone="danger"
        loading={cancelling}
      >
        <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
          <p className="font-bold text-ink">{booking.serviceTitle}</p>
          <p className="mt-0.5 text-muted">
            {booking.ref} · {formatDate(booking.scheduledAt, { weekday: true, year: true })} at{" "}
            {formatTime(booking.scheduledAt)}
          </p>
          <p className="nums mt-1.5 font-semibold text-ink">{formatMoney(booking.amount)}</p>
        </div>
        {isPaid && refundEligible ? (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Refunds are handled manually by our team, so the payment status changes to{" "}
            <strong className="font-semibold text-ink">Refund requested</strong> now and to{" "}
            <strong className="font-semibold text-ink">Refunded</strong> once processed.
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
