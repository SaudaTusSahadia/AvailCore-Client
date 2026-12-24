"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock3,
  CreditCard,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatDate, formatDateTime, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";

type Kind = "success" | "fail" | "cancel";

function ResultSkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <Skeleton className="h-4 w-36" />
      <div className="surface-card space-y-4 p-6 sm:p-9">
        <Skeleton className="size-14 rounded-2xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-24 w-full" />
        <div className="flex gap-3">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 flex-1" />
        </div>
      </div>
    </div>
  );
}

function ResultBody({ kind }: { kind: Kind }) {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking") ?? "";
  const { user } = useAuth();
  const { db, ready } = useData();

  if (!ready || !db || !user) return <ResultSkeleton />;

  const booking = db.bookings.find((b) => b.id === bookingId && b.customerId === user.id);
  const payment = booking ? db.payments.find((p) => p.bookingId === booking.id) : undefined;
  const category = booking ? db.categories.find((c) => c.id === booking.categoryId) : undefined;

  if (!booking || !payment) {
    return (
      <div className="surface-card mx-auto w-full max-w-xl p-6 text-center sm:p-9">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
          <ReceiptText className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-ink">Payment details unavailable</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          We couldn&apos;t match this link to one of your bookings. Your payment history always has the latest status.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link href="/dashboard/customer/payments" className={buttonStyles()}>
            <ReceiptText className="size-4" aria-hidden />
            View payments
          </Link>
          <Link href="/dashboard/customer/bookings" className={buttonStyles({ variant: "outline" })}>
            My bookings
          </Link>
        </div>
      </div>
    );
  }

  const isNowPaid = payment.status === "PAID";
  const showSuccess = kind === "success" && isNowPaid;
  const heading =
    kind === "success"
      ? showSuccess
        ? "Payment confirmed. Your slot is locked."
        : "We haven't received a confirmed payment"
      : kind === "fail"
        ? "Your card was declined"
        : "Checkout cancelled";
  const body =
    kind === "success"
      ? showSuccess
        ? `Stripe verified ${formatMoney(payment.amount)} for ${booking.serviceTitle}. ${booking.providerName} has been notified and your visit is confirmed.`
        : "This booking isn't marked as paid. If you completed a payment, refresh in a moment or check your payment history — nothing is confirmed until the Stripe webhook is verified."
      : kind === "fail"
        ? "No money was taken and your booking is still accepted. Your slot stays open until you either pay or cancel the request."
        : "No money was taken and nothing changed. Your booking is still accepted and ready whenever you want to finish paying.";

  const tone = showSuccess
    ? { wrap: "bg-success-soft text-success", icon: CircleCheck, label: "Payment successful" }
    : kind === "fail"
      ? { wrap: "bg-danger-soft text-danger", icon: CircleX, label: "Payment failed" }
      : { wrap: "bg-warning-soft text-warning", icon: CircleAlert, label: "Checkout cancelled" };

  const ToneIcon = tone.icon;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <Link
        href="/dashboard/customer/bookings"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to my bookings
      </Link>

      <section className="surface-card relative overflow-hidden">
        <div className="grid-paper pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative p-6 sm:p-8">
          <span className={`grid size-14 place-items-center rounded-2xl ${tone.wrap}`}>
            <ToneIcon className="size-7" aria-hidden />
          </span>
          <p className="eyebrow mt-5 text-subtle">{tone.label}</p>
          <h1 className="mt-2 text-[1.6rem] font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[1.9rem]">
            {heading}
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-muted">{body}</p>

          {/* Mobile booking strip */}
          <div className="mt-6 flex gap-3.5 rounded-2xl border border-line bg-surface p-3.5">
            <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:size-20">
              <ServiceImage
                src={booking.serviceImage}
                alt={booking.serviceTitle}
                fallbackSlug={category?.slug}
                className="size-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[0.625rem] font-semibold tracking-wider text-subtle">{booking.ref}</span>
                <StatusBadge status={booking.status} />
              </div>
              <p className="mt-1 truncate text-sm font-bold text-ink">{booking.serviceTitle}</p>
              <p className="mt-0.5 text-xs text-muted">
                {formatDate(booking.scheduledAt, { weekday: true })} · {formatTime(booking.scheduledAt)} ·{" "}
                {booking.providerName}
              </p>
            </div>
          </div>

          <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-2xl border border-line bg-surface px-4 py-4 text-sm sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:gap-0.5">
              <dt className="text-xs text-muted">Amount</dt>
              <dd className="nums font-bold text-ink">{formatMoney(payment.amount)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:gap-0.5">
              <dt className="text-xs text-muted">Payment reference</dt>
              <dd className="font-mono text-xs font-semibold text-ink">{payment.ref}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:gap-0.5">
              <dt className="text-xs text-muted">Method</dt>
              <dd className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <CreditCard className="size-3.5 text-subtle" aria-hidden />
                {payment.method && payment.method !== "-" ? payment.method : "No charge made"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:gap-0.5">
              <dt className="text-xs text-muted">{payment.paidAt ? "Paid on" : "Status"}</dt>
              <dd className="text-xs font-semibold text-ink">
                {payment.paidAt ? formatDateTime(payment.paidAt) : "Awaiting a successful payment"}
              </dd>
            </div>
            {payment.stripeRef ? (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Stripe payment intent</dt>
                <dd className="mt-1 break-all rounded-lg bg-surface-2 px-2.5 py-2 font-mono text-[0.6875rem] text-muted">
                  {payment.stripeRef}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            {kind !== "success" || !showSuccess ? (
              <Link
                href={`/dashboard/customer/payment/checkout/${booking.id}`}
                className={buttonStyles({ size: "lg", className: "sm:flex-1" })}
              >
                <RotateCcw className="size-4" aria-hidden />
                {kind === "fail" ? "Try payment again" : "Resume payment"}
              </Link>
            ) : (
              <Link
                href={`/dashboard/customer/bookings/${booking.id}`}
                className={buttonStyles({ size: "lg", className: "sm:flex-1" })}
              >
                View booking
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
            <Link
              href={kind === "success" && showSuccess ? "/dashboard/customer/payments" : `/dashboard/customer/bookings/${booking.id}`}
              className={buttonStyles({ variant: "outline", size: "lg", className: "sm:flex-1" })}
            >
              {kind === "success" && showSuccess ? "Payment history" : "Booking details"}
            </Link>
          </div>
        </div>
      </section>

      {/* What happens next */}
      {showSuccess ? (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="text-base font-bold text-ink">What happens next</h2>
          <ol className="mt-4 space-y-3.5">
            {[
              {
                icon: CalendarDays,
                title: `${booking.providerName} is confirmed for ${formatDate(booking.scheduledAt, { weekday: true, year: true })}`,
                note: `${formatTime(booking.scheduledAt)} · ${formatDuration(booking.duration)} at ${booking.address}`,
              },
              {
                icon: Clock3,
                title: "The provider arrives and completes the job",
                note: "You can reach them on the number shown on your booking page.",
              },
              {
                icon: CircleCheck,
                title: "The booking is marked completed",
                note: "Your receipt stays available under Payments for future reference.",
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-brand">
                  <step.icon className="size-4.5" aria-hidden />
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-bold text-ink">
                    <span className="nums mr-1.5 text-subtle">{index + 1}.</span>
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{step.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 flex items-start gap-2 border-t border-dashed border-line pt-4 text-[0.6875rem] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
            Paid bookings cancelled at least 24 hours before the visit qualify for a full refund, processed manually by
            our team.
          </p>
        </section>
      ) : (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="text-base font-bold text-ink">
            {kind === "fail" ? "Why cards get declined in test mode" : "Nothing has changed on your booking"}
          </h2>
          <ul className="mt-3 space-y-2 text-[0.8125rem] leading-relaxed text-muted">
            {(kind === "fail"
              ? [
                  "The test card 4000 0000 0000 0002 always declines — it exists so you can see the failure path.",
                  "Use 4242 4242 4242 4242 with any future expiry date and any 3-digit CVC to succeed.",
                  "No payment is recorded as paid and your booking stays accepted until a payment is verified.",
                ]
              : [
                  "Closing checkout before paying leaves the booking accepted and unpaid.",
                  "You can resume payment any time before the visit from this page or My bookings.",
                  "If you no longer need the visit, cancel the request from the booking page at no cost.",
                ]
            ).map((line) => (
              <li key={line} className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function PaymentResult({ kind }: { kind: Kind }) {
  return (
    <Suspense fallback={<ResultSkeleton />}>
      <ResultBody kind={kind} />
    </Suspense>
  );
}

export function PaymentSuccessPageContent() {
  return <PaymentResult kind="success" />;
}
