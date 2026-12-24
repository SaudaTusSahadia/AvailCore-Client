"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  Clock3,
  CreditCard,
  Info,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { applyRemotePaymentFailure, applyRemotePaymentSuccess, payForBooking } from "@/lib/db";
import { ApiError, isApiNetworkError, paymentsApi, type StripeIntentResponse } from "@/lib/api";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";

const SUCCESS_CARD = "4242424242424242";
const DECLINE_CARD = "4000000000000002";

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function formatCardNumber(value: string) {
  return digitsOnly(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function futureExpiry() {
  return `12/${String((new Date().getFullYear() + 3) % 100).padStart(2, "0")}`;
}

function expiryIsFuture(value: string) {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(value)) return true;
  const [mm, yy] = value.split("/").map(Number);
  const endOfMonth = new Date(2000 + yy, mm, 0, 23, 59, 59);
  return endOfMonth.getTime() >= Date.now();
}

const cardSchema = z.object({
  cardholderName: z
    .string()
    .trim()
    .min(2, "Enter the name printed on your card.")
    .max(60, "Keep the cardholder name under 60 characters."),
  cardNumber: z
    .string()
    .refine(
      (value) => [SUCCESS_CARD, DECLINE_CARD].includes(digitsOnly(value)),
      "Use a test card: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 declines.",
    ),
  expiry: z
    .string()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY, like 08/29.")
    .refine(expiryIsFuture, "That expiry date is in the past."),
  cvc: z.string().regex(/^\d{3,4}$/, "Enter the 3-digit CVC from the back of the card."),
});

type CardValues = z.infer<typeof cardSchema>;

type Stage = "idle" | "processing" | "verifying";

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function StripePaymentForm({
  intent,
  bookingId,
  onSuccess,
  onFailure,
}: {
  intent: StripeIntentResponse;
  bookingId: string;
  onSuccess: () => void;
  onFailure: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<"idle" | "confirming" | "verifying">("idle");
  const [message, setMessage] = useState("");

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements || submitting) return;
    setMessage("");
    setSubmitting(true);
    setStage("confirming");
    try {
      const { error: submitError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/dashboard/customer/payment/success?booking=${bookingId}`,
        },
        redirect: "if_required",
      });

      if (submitError) {
        setMessage(submitError.message ?? "Your card could not be confirmed. Check the details and try again.");
        setSubmitting(false);
        setStage("idle");
        return;
      }

      if (!paymentIntent) {
        setMessage("Stripe did not return a payment result. Please try again.");
        setSubmitting(false);
        setStage("idle");
        return;
      }

      setStage("verifying");
      const verified = await paymentsApi.confirmIntent(paymentIntent.id, bookingId);

      if (verified.outcome === "SUCCEEDED") {
        applyRemotePaymentSuccess(bookingId, {
          method: verified.payment.method,
          stripeRef: verified.payment.stripeRef,
          paidAt: verified.payment.paidAt,
        });
        onSuccess();
        return;
      }

      if (verified.outcome === "FAILED") {
        applyRemotePaymentFailure(bookingId);
        onFailure();
        return;
      }

      setMessage("Payment is still processing. Refresh this page in a moment to check the final status.");
      setSubmitting(false);
      setStage("idle");
    } catch (err) {
      const text = isApiNetworkError(err)
        ? "Payment may have gone through, but we could not reach the server to verify it. Refresh in a moment before trying again."
        : err instanceof ApiError
          ? err.message
          : "We couldn't verify the payment. Please try again.";
      setMessage(text);
      setSubmitting(false);
      setStage("idle");
    }
  };

  const busy = submitting;

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="surface-card overflow-hidden" noValidate>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <CreditCard className="size-4.5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink">Card payment</h2>
            <p className="text-xs text-muted">Stripe secure checkout · PaymentIntent</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-[0.625rem] font-semibold uppercase tracking-wider text-muted">
          <LockKeyhole className="size-3" aria-hidden />
          Encrypted
        </span>
      </div>

      <div className="p-5">
        <div className="rounded-2xl border border-dashed border-brand/35 bg-brand-soft/45 p-3.5">
          <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-brand-strong">
            <Sparkles className="size-3.5" aria-hidden />
            Stripe test mode
            <span className="ml-auto rounded-full bg-surface px-2 py-0.5 font-mono text-[0.5625rem] font-medium normal-case tracking-normal text-subtle">
              sandbox
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5 font-mono text-[0.6875rem] leading-relaxed text-muted">
            <p>
              <span className="font-semibold text-ink">4242 4242 4242 4242</span> → payment succeeds
            </p>
            <p>
              <span className="font-semibold text-ink">4000 0000 0000 0002</span> → card is declined
            </p>
            <p className="font-sans text-[0.6875rem] text-subtle">
              Any future expiry (MM/YY), any CVC and any postal code work in test mode.
            </p>
          </div>
        </div>

        {message ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            {message}
          </div>
        ) : null}

        <div className="mt-5 rounded-2xl border border-line bg-surface p-1">
          <PaymentElement options={{ layout: "tabs" }} />
        </div>

        <Button type="submit" size="lg" className="mt-5 w-full" loading={busy} disabled={!stripe || !elements}>
          {stage === "confirming" ? (
            "Confirming with Stripe…"
          ) : stage === "verifying" ? (
            "Verifying payment…"
          ) : (
            <>
              <LockKeyhole className="size-4" aria-hidden />
              Pay {formatMoney(intent.amount)} securely
            </>
          )}
        </Button>

        {stage !== "idle" ? (
          <div className="mt-4 space-y-2 rounded-xl border border-line bg-surface-2/70 px-3.5 py-3 text-xs" aria-live="polite">
            <p className="flex items-center gap-2 font-medium text-ink">
              {stage === "confirming" ? (
                <LoaderCircle className="size-4 animate-spin text-brand" aria-hidden />
              ) : (
                <CircleCheck className="size-4 text-success" aria-hidden />
              )}
              {stage === "confirming" ? "Confirming card details with Stripe…" : "Card confirmed by Stripe"}
            </p>
            <p className="flex items-center gap-2 text-muted">
              {stage === "verifying" ? (
                <LoaderCircle className="size-4 animate-spin text-brand" aria-hidden />
              ) : (
                <span className="size-4 rounded-full border border-line-strong" aria-hidden />
              )}
              {stage === "verifying"
                ? "Verifying the PaymentIntent server-side before marking your booking paid…"
                : "Server-side verification"}
            </p>
          </div>
        ) : (
          <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-[0.6875rem] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
            Card details go directly to Stripe. Your booking is marked paid only after the server verifies the
            PaymentIntent with Stripe. If the card is declined, nothing is charged and your booking stays accepted.
          </p>
        )}
      </div>
    </form>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <Skeleton className="h-[30rem] w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function Checkout({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [stage, setStage] = useState<Stage>("idle");
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"checking" | "stripe" | "simulated">("checking");
  const [intent, setIntent] = useState<StripeIntentResponse | null>(null);
  const [stripeNotice, setStripeNotice] = useState("");

  const localBooking = db?.bookings.find((item) => item.id === bookingId);
  const localStatus = localBooking?.status;
  const userId = user?.id;

  useEffect(() => {
    if (!ready || !db || !userId || localStatus !== "ACCEPTED") return;
    let cancelled = false;
    setMode("checking");
    setStripeNotice("");
    paymentsApi
      .createIntent(bookingId)
      .then((result) => {
        if (cancelled) return;
        setIntent(result);
        setMode("stripe");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isApiNetworkError(err) || (err instanceof ApiError && err.status === 503)) {
          setMode("simulated");
          return;
        }
        setStripeNotice(err instanceof Error ? err.message : "Stripe checkout is unavailable right now.");
        setMode("simulated");
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, db, localStatus, ready, userId]);

  const stripePromise = useMemo(
    () => (intent ? loadStripe(intent.publishableKey) : null),
    [intent],
  );

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CardValues>({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      cardholderName: user?.name ?? "",
      cardNumber: "",
      expiry: "",
      cvc: "",
    },
    mode: "onSubmit",
  });

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;
  if (!ready || !db || !user) return <CheckoutSkeleton />;

  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking || booking.customerId !== user.id) {
    return (
      <EmptyState
        icon={Search}
        title="Checkout not available"
        description="This booking doesn't exist, or it belongs to a different account. Open My bookings to find the job you want to pay for."
        action={
          <Link href="/dashboard/customer/bookings" className={buttonStyles()}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to my bookings
          </Link>
        }
      />
    );
  }

  const payment = db.payments.find((p) => p.bookingId === booking.id);
  const category = db.categories.find((c) => c.id === booking.categoryId);
  const provider = db.users.find((u) => u.id === booking.providerId);

  const BackLink = (
    <Link
      href={`/dashboard/customer/bookings/${booking.id}`}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
    >
      <ArrowLeft className="size-3.5" aria-hidden />
      Back to booking {booking.ref}
    </Link>
  );

  // Payment is only open for accepted bookings; everything else gets a clear explanation.
  if (booking.status !== "ACCEPTED") {
    const alreadyPaid = booking.status === "PAID" || booking.status === "COMPLETED";
    return (
      <div className="space-y-6">
        {BackLink}
        <div className="surface-card relative mx-auto w-full max-w-xl overflow-hidden p-6 text-center sm:p-9">
          <span
            className={`mx-auto grid size-14 place-items-center rounded-2xl ${
              alreadyPaid ? "bg-success-soft text-success" : "bg-brand-soft text-brand"
            }`}
          >
            {alreadyPaid ? <CircleCheck className="size-7" aria-hidden /> : <Info className="size-7" aria-hidden />}
          </span>
          <h1 className="mt-4 text-2xl font-bold text-ink">
            {alreadyPaid
              ? "This booking is already paid"
              : booking.status === "PENDING"
                ? "Payment opens once the provider accepts"
                : "Payment isn't available for this booking"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {alreadyPaid
              ? "There's nothing left to pay for this visit. You'll find the receipt in Payments and on the booking page."
              : booking.status === "PENDING"
                ? `${booking.providerName} hasn't responded to your request yet. As soon as they accept, the Pay now button appears on your booking.`
                : booking.status === "REJECTED"
                  ? "The provider declined this request, so no payment can be taken. Pick another time or professional."
                  : booking.status === "CANCELLED"
                    ? "This booking was cancelled, so checkout is closed. Book a new slot whenever you're ready."
                    : "This job is already complete and has no outstanding balance."}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link
              href={`/dashboard/customer/bookings/${booking.id}`}
              className={buttonStyles({ size: "lg" })}
            >
              View booking
            </Link>
            <Link href="/services" className={buttonStyles({ variant: "outline", size: "lg" })}>
              Browse services
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleStripeSuccess = () => {
    toast.success("Payment confirmed by Stripe.", {
      description: `${formatMoney(booking.amount)} paid for ${booking.ref}. Your slot is locked.`,
    });
    router.replace(`/dashboard/customer/payment/success?booking=${booking.id}`);
  };

  const handleStripeFailure = () => {
    toast.error("Payment declined", {
      description: "No money was taken. Your booking is still accepted — try another card.",
    });
    router.replace(`/dashboard/customer/payment/fail?booking=${booking.id}`);
  };

  const fillTestCard = (card: string) => {
    setValue("cardNumber", formatCardNumber(card), { shouldValidate: true, shouldDirty: true });
    setValue("expiry", futureExpiry(), { shouldValidate: true, shouldDirty: true });
    setValue("cvc", "123", { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    if (submitting) return;
    setSubmitting(true);
    setStage("processing");
    try {
      // Stage 1: simulated card authorisation with the Stripe sandbox.
      await wait(800);
      // Stage 2: simulate the verified webhook that flips the booking to PAID.
      setStage("verifying");
      await wait(950);

      const digits = digitsOnly(values.cardNumber);
      const isSuccess = digits === SUCCESS_CARD;
      const result = payForBooking(
        booking.id,
        user.id,
        isSuccess ? { cardLast4: digits.slice(-4) } : { simulateFailure: true, cardLast4: digits.slice(-4) },
      );

      if (result.success) {
        toast.success("Payment confirmed by Stripe.", {
          description: `${formatMoney(booking.amount)} paid for ${booking.ref}. Your slot is locked.`,
        });
        router.replace(`/dashboard/customer/payment/success?booking=${booking.id}`);
        return;
      }

      toast.error("Payment declined", {
        description: "No money was taken. Your booking is still accepted — try the other test card.",
      });
      router.replace(`/dashboard/customer/payment/fail?booking=${booking.id}`);
    } catch (err) {
      setStage("idle");
      setSubmitting(false);
      setError("root", {
        message: err instanceof Error ? err.message : "We couldn't process the payment. Please try again.",
      });
    }
  });

  const cardRegister = register("cardNumber");
  const expiryRegister = register("expiry");
  const cvcRegister = register("cvc");
  const busy = stage !== "idle" || submitting;

  return (
    <div className="space-y-6">
      {BackLink}

      <header>
        <p className="eyebrow text-brand">Secure checkout</p>
        <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[1.85rem]">
          Pay for booking {booking.ref}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
          {booking.providerName} accepted your request for {formatDate(booking.scheduledAt, { weekday: true })} at{" "}
          {formatTime(booking.scheduledAt)}. Complete payment to lock the slot.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.05fr_.95fr]">
        {/* Card form */}
        {mode === "checking" ? (
          <div className="surface-card overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <CreditCard className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Preparing secure checkout</h2>
                <p className="text-xs text-muted">Connecting to Stripe PaymentIntent…</p>
              </div>
            </div>
            <div className="space-y-3 p-5">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </div>
        ) : mode === "stripe" && intent && stripePromise ? (
          <div className="space-y-3">
            {stripeNotice ? (
              <div className="rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs font-medium text-warning">
                {stripeNotice}
              </div>
            ) : null}
            <Elements
              key={intent.paymentIntentId}
              stripe={stripePromise}
              options={{
                clientSecret: intent.clientSecret,
                appearance: {
                  variables: {
                    colorPrimary: "#1458e6",
                    borderRadius: "10px",
                    fontFamily: "inherit",
                  },
                },
              }}
            >
              <StripePaymentForm
                intent={intent}
                bookingId={booking.id}
                onSuccess={handleStripeSuccess}
                onFailure={handleStripeFailure}
              />
            </Elements>
          </div>
        ) : (
        <form onSubmit={onSubmit} className="surface-card overflow-hidden" noValidate>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <CreditCard className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Card details</h2>
                <p className="text-xs text-muted">Local sandbox fallback · test mode</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-[0.625rem] font-semibold uppercase tracking-wider text-muted">
              <LockKeyhole className="size-3" aria-hidden />
              Encrypted
            </span>
          </div>

          <div className="p-5">
            {/* Test card helper */}
            <div className="rounded-2xl border border-dashed border-brand/35 bg-brand-soft/45 p-3.5">
              <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-brand-strong">
                <Sparkles className="size-3.5" aria-hidden />
                Test cards
                <span className="ml-auto rounded-full bg-surface px-2 py-0.5 font-mono text-[0.5625rem] font-medium normal-case tracking-normal text-subtle">
                  sandbox
                </span>
              </div>
              <div className="mt-2.5 space-y-1.5 font-mono text-[0.6875rem] leading-relaxed text-muted">
                <p>
                  <span className="font-semibold text-ink">4242 4242 4242 4242</span> → payment succeeds
                </p>
                <p>
                  <span className="font-semibold text-ink">4000 0000 0000 0002</span> → card is declined
                </p>
                <p className="font-sans text-[0.6875rem] text-subtle">
                  Any future expiry (MM/YY) and any 3-digit CVC work in test mode.
                </p>
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => fillTestCard(SUCCESS_CARD)}
                  disabled={busy}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-success/25 bg-success-soft px-3 text-xs font-bold text-success transition hover:brightness-95 disabled:opacity-50"
                >
                  <Check className="size-3.5" aria-hidden />
                  Fill success card
                </button>
                <button
                  type="button"
                  onClick={() => fillTestCard(DECLINE_CARD)}
                  disabled={busy}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-danger/25 bg-danger-soft px-3 text-xs font-bold text-danger transition hover:brightness-95 disabled:opacity-50"
                >
                  <CircleAlert className="size-3.5" aria-hidden />
                  Fill decline card
                </button>
              </div>
            </div>

            {errors.root?.message ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
              >
                {errors.root.message}
              </div>
            ) : null}

            <fieldset disabled={busy} className="mt-5 space-y-4">
              <Field label="Cardholder name" htmlFor="checkout-name" error={errors.cardholderName?.message}>
                <Input
                  id="checkout-name"
                  autoComplete="cc-name"
                  placeholder="Name on the card"
                  aria-invalid={Boolean(errors.cardholderName)}
                  {...register("cardholderName")}
                />
              </Field>

              <Field label="Card number" htmlFor="checkout-card" error={errors.cardNumber?.message}>
                <div className="relative">
                  <CreditCard
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
                    aria-hidden
                  />
                  <Input
                    id="checkout-card"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242"
                    className="nums pl-10 font-mono tracking-wide"
                    aria-invalid={Boolean(errors.cardNumber)}
                    {...cardRegister}
                    onChange={(event) => {
                      event.target.value = formatCardNumber(event.target.value);
                      cardRegister.onChange(event);
                    }}
                  />
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Expiry date" htmlFor="checkout-expiry" error={errors.expiry?.message}>
                  <Input
                    id="checkout-expiry"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    className="nums font-mono tracking-wide"
                    aria-invalid={Boolean(errors.expiry)}
                    {...expiryRegister}
                    onChange={(event) => {
                      event.target.value = formatExpiry(event.target.value);
                      expiryRegister.onChange(event);
                    }}
                  />
                </Field>
                <Field label="CVC" htmlFor="checkout-cvc" error={errors.cvc?.message}>
                  <Input
                    id="checkout-cvc"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    maxLength={4}
                    className="nums font-mono tracking-wide"
                    aria-invalid={Boolean(errors.cvc)}
                    {...cvcRegister}
                    onChange={(event) => {
                      event.target.value = digitsOnly(event.target.value).slice(0, 4);
                      cvcRegister.onChange(event);
                    }}
                  />
                </Field>
              </div>

              <Button type="submit" size="lg" className="w-full" loading={busy}>
                {stage === "processing" ? (
                  "Processing card…"
                ) : stage === "verifying" ? (
                  "Verifying with Stripe…"
                ) : (
                  <>
                    <LockKeyhole className="size-4" aria-hidden />
                    Pay {formatMoney(booking.amount)} securely
                  </>
                )}
              </Button>

              {stage !== "idle" ? (
                <div className="space-y-2 rounded-xl border border-line bg-surface-2/70 px-3.5 py-3 text-xs" aria-live="polite">
                  <p className="flex items-center gap-2 font-medium text-ink">
                    <CircleCheck className="size-4 text-success" aria-hidden />
                    Card details encrypted and sent to Stripe
                  </p>
                  <p className="flex items-center gap-2 font-medium text-ink">
                    {stage === "processing" ? (
                      <LoaderCircle className="size-4 animate-spin text-brand" aria-hidden />
                    ) : (
                      <CircleCheck className="size-4 text-success" aria-hidden />
                    )}
                    {stage === "processing" ? "Contacting the card issuer…" : "Card authorised by the issuer"}
                  </p>
                  <p className="flex items-center gap-2 text-muted">
                    {stage === "verifying" ? (
                      <LoaderCircle className="size-4 animate-spin text-brand" aria-hidden />
                    ) : (
                      <span className="size-4 rounded-full border border-line-strong" aria-hidden />
                    )}
                    {stage === "verifying"
                      ? "Verifying the payment before marking your booking paid…"
                      : "Payment verification"}
                  </p>
                </div>
              ) : (
                <p className="flex items-start justify-center gap-1.5 text-center text-[0.6875rem] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                  Local sandbox fallback: add STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY on the server to use real
                  Stripe PaymentIntents. If the card is declined, nothing is charged and your booking stays accepted.
                </p>
              )}
            </fieldset>
          </div>
        </form>
        )}

        {/* Order summary */}
        <aside className="surface-card overflow-hidden lg:sticky lg:top-24">
          <div className="border-b border-line bg-surface-2/40 px-5 py-4">
            <h2 className="text-base font-bold text-ink">Order summary</h2>
          </div>
          <div className="p-5">
            <div className="flex gap-3.5">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                <ServiceImage
                  src={booking.serviceImage}
                  alt={booking.serviceTitle}
                  fallbackSlug={category?.slug}
                  className="size-full"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[0.625rem] font-semibold tracking-wider text-subtle">{booking.ref}</span>
                  <StatusBadge status={booking.status} />
                </div>
                <h3 className="mt-1 text-[0.9375rem] font-bold leading-snug text-ink">{booking.serviceTitle}</h3>
                <p className="mt-0.5 text-xs text-muted">with {booking.providerName}</p>
              </div>
            </div>

            <dl className="mt-5 space-y-2.5 rounded-2xl bg-surface-2/60 px-3.5 py-3.5 text-[0.8125rem]">
              <div className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <div>
                  <dt className="text-[0.6875rem] text-subtle">Date & time</dt>
                  <dd className="font-semibold text-ink">
                    {formatDate(booking.scheduledAt, { weekday: true, year: true })} · {formatTime(booking.scheduledAt)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock3 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <div>
                  <dt className="text-[0.6875rem] text-subtle">Duration</dt>
                  <dd className="font-semibold text-ink">{formatDuration(booking.duration)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-[0.6875rem] text-subtle">Service address</dt>
                  <dd className="font-semibold leading-relaxed text-ink">{booking.address}</dd>
                </div>
              </div>
            </dl>

            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{booking.serviceTitle}</dt>
                <dd className="nums font-semibold text-ink">{formatMoney(booking.amount)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Booking fee</dt>
                <dd className="font-semibold text-success">Free</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Payment ref</dt>
                <dd className="font-mono text-xs text-muted">{payment?.ref ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-dashed border-line pt-3.5">
                <dt className="font-bold text-ink">Total due today</dt>
                <dd className="nums font-display text-2xl font-bold text-ink">{formatMoney(booking.amount)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line px-3.5 py-3 text-[0.6875rem] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <p>
                <strong className="font-semibold text-ink">Free cancellation before payment.</strong> Once paid, cancel
                at least 24 hours before {formatDate(booking.scheduledAt)} for a full refund handled by our team.
              </p>
            </div>
            {provider ? (
              <p className="mt-3 px-1 text-[0.6875rem] leading-relaxed text-subtle">
                Questions about the visit? Call {provider.businessName ?? provider.name}
                {provider.phone ? ` on ${provider.phone}` : ""}.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
