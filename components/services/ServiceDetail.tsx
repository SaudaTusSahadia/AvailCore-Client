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
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CircleAlert,
  Clock3,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  WalletCards,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { createBooking } from "@/lib/db";
import { formatDuration, formatMoney, toDateInput } from "@/lib/format";
import type { User } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Input";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { ServiceDetailSkeleton } from "@/components/services/ServiceSkeletons";

const slots = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

const bookingSchema = z
  .object({
    date: z.string().min(1, "Choose a service date."),
    time: z.string().min(1, "Choose a start time."),
    address: z
      .string()
      .trim()
      .min(10, "Add a complete address (at least 10 characters).")
      .max(240, "Keep the address under 240 characters."),
    notes: z.string().trim().max(300, "Keep notes under 300 characters.").optional(),
  })
  .superRefine((values, ctx) => {
    if (!values.date || !values.time) return;
    const when = new Date(`${values.date}T${values.time}:00`);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now() + 30 * 60000) {
      ctx.addIssue({
        code: "custom",
        path: ["time"],
        message: "Pick a slot at least 30 minutes from now.",
      });
    }
  });

type BookingFormValues = z.infer<typeof bookingSchema>;

function slotLabel(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).format(d);
}

export function ServiceDetail({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { db, ready, error, retry } = useData();
  const { user, ready: authReady } = useAuth();
  const [today, setToday] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const service = db?.services.find((item) => item.id === serviceId);
  const category = db?.categories.find((item) => item.id === service?.categoryId);
  const provider = db?.users.find((item) => item.id === service?.providerId);

  useEffect(() => {
    setToday(toDateInput(new Date()));
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { date: "", time: "", address: "", notes: "" },
    mode: "onSubmit",
  });

  useEffect(() => {
    if (user?.role === "CUSTOMER" && user.address) {
      reset({ date: "", time: "", address: user.address, notes: "" });
    }
  }, [user?.id, user?.role, user?.address, reset]);

  const selectedDate = watch("date");
  const selectedTime = watch("time");

  const availableSlots = useMemo(() => {
    if (!selectedDate) return slots;
    const isToday = selectedDate === (today || toDateInput(new Date()));
    return slots.filter((slot) => {
      if (!isToday) return true;
      const when = new Date(`${selectedDate}T${slot}:00`);
      return when.getTime() > Date.now() + 30 * 60000;
    });
  }, [selectedDate, today]);

  const related = useMemo(() => {
    if (!db || !service) return [];
    const sameCategory = db.services.filter(
      (item) => item.status === "ACTIVE" && item.id !== service.id && item.categoryId === service.categoryId,
    );
    const others = db.services.filter(
      (item) => item.status === "ACTIVE" && item.id !== service.id && item.categoryId !== service.categoryId,
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [db, service]);

  if (!authReady && !ready) return <ServiceDetailSkeleton />;
  if (error && !db) {
    return (
      <div className="container-page py-12">
        <ErrorState message={error} onRetry={retry} />
      </div>
    );
  }
  if (!ready || !db) return <ServiceDetailSkeleton />;

  if (!service || !category || !provider) {
    return (
      <div className="container-page py-12 sm:py-16">
        <EmptyState
          icon={Search}
          title="We couldn't find that service"
          description="It may have been removed or is no longer listed. Browse the full directory to find another professional."
          action={
            <Link href="/services" className={buttonStyles()}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to all services
            </Link>
          }
        />
      </div>
    );
  }

  const isActive = service.status === "ACTIVE";
  const isCustomer = user?.role === "CUSTOMER";
  const missingPhone = isCustomer && !user?.phone?.trim();
  const minDate = today || undefined;

  const onSubmit = handleSubmit(async (values) => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/services/${service.id}`)}`);
      return;
    }
    try {
      setSubmitting(true);
      const scheduledAt = new Date(`${values.date}T${values.time}:00`).toISOString();
      const booking = createBooking({
        customerId: user.id,
        serviceId: service.id,
        scheduledAt,
        address: values.address,
        notes: values.notes,
      });
      toast.success(`Request ${booking.ref} sent to ${provider.businessName ?? provider.name}.`, {
        description: "You'll be able to pay as soon as the provider accepts.",
      });
      router.push(`/dashboard/customer/bookings/${booking.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "We could not create your booking. Please try again.";
      setError("root", { message });
      toast.error(message);
      setSubmitting(false);
    }
  });

  return (
    <div className="bg-canvas">
      <div className="container-page py-6 sm:py-9">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
          <Link href="/" className="transition hover:text-brand">
            Home
          </Link>
          <span className="text-subtle">/</span>
          <Link href="/services" className="transition hover:text-brand">
            Services
          </Link>
          <span className="text-subtle">/</span>
          <Link href={`/services?category=${category.slug}`} className="transition hover:text-brand">
            {category.name}
          </Link>
          <span className="text-subtle">/</span>
          <span className="truncate text-ink">{service.title}</span>
        </nav>

        {!isActive ? (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-sm text-warning">
            <CircleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <p>
              <strong className="font-bold">This service is currently unavailable.</strong> The provider has paused
              bookings for now — explore other services or check back soon.
            </p>
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[1.08fr_.92fr] lg:gap-10">
          <div className="min-w-0">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem] border border-line bg-surface-2 shadow-card">
              <ServiceImage
                src={service.image}
                alt={service.title}
                fallbackSlug={category.slug}
                className="size-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06142c]/55 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#06142c]/72 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                  <CategoryIcon slug={category.slug} className="size-3.5 text-blue-200" />
                  {category.name}
                </span>
                {provider.since ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-navy backdrop-blur">
                    <BadgeCheck className="size-3.5 text-brand" aria-hidden />
                    On AvailCore since {provider.since}
                  </span>
                ) : null}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                <p className="max-w-[70%] text-xs font-medium text-white/80">{category.tagline}</p>
                <span className="nums rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-navy">
                  {formatDuration(service.duration)}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <h1 className="text-[1.9rem] font-bold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[2.35rem]">
                {service.title}
              </h1>
              <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="size-4 fill-accent text-accent" aria-hidden />
                  <strong className="nums font-bold text-ink">{provider.rating?.toFixed(1) ?? "4.8"}</strong>
                  <span className="text-subtle">({provider.jobsDone ?? 0} jobs)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-4 text-subtle" aria-hidden />
                  {formatDuration(service.duration)} visit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-subtle" aria-hidden />
                  {service.areas.join(" · ")}
                </span>
              </div>
            </div>

            <section className="mt-7">
              <h2 className="text-lg font-bold text-ink">About this service</h2>
              <p className="mt-2.5 text-[0.9375rem] leading-[1.75] text-muted">{service.description}</p>
            </section>

            {service.highlights.length ? (
              <section className="mt-7">
                <h2 className="text-lg font-bold text-ink">What&apos;s included</h2>
                <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                  {service.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-sm font-medium text-ink"
                    >
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="mt-7">
              <h2 className="text-lg font-bold text-ink">Meet your professional</h2>
              <div className="surface-card mt-3.5 overflow-hidden">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                  <Avatar name={provider.name} image={provider.image} size="xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-ink">{provider.businessName ?? provider.name}</h3>
                      <Badge tone="info">
                        <BadgeCheck className="size-3" aria-hidden />
                        Verified provider
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      Led by {provider.name}
                      {provider.since ? ` · on the tools since ${provider.since}` : ""}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{provider.bio}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {provider.phone ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted">
                          <UserRound className="size-3.5" aria-hidden />
                          Identity verified
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
                        <ShieldCheck className="size-3.5" aria-hidden />
                        Background checked
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 divide-x divide-line border-t border-line bg-surface-2/50 text-center">
                  <div className="px-2 py-3.5">
                    <p className="nums font-display text-xl font-bold text-ink">{provider.rating?.toFixed(1) ?? "4.8"}</p>
                    <p className="mt-0.5 text-[0.6875rem] font-medium text-muted">Average rating</p>
                  </div>
                  <div className="px-2 py-3.5">
                    <p className="nums font-display text-xl font-bold text-ink">{provider.jobsDone ?? 0}+</p>
                    <p className="mt-0.5 text-[0.6875rem] font-medium text-muted">Jobs completed</p>
                  </div>
                  <div className="px-2 py-3.5">
                    <p className="nums font-display text-xl font-bold text-ink">{provider.since ?? 2020}</p>
                    <p className="mt-0.5 text-[0.6875rem] font-medium text-muted">Serving since</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-7 rounded-2xl border border-line bg-surface-2/50 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-sm">
                  <Info className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">How booking works</h2>
                  <ol className="mt-2 space-y-1.5 text-[0.8125rem] leading-relaxed text-muted">
                    <li>
                      <strong className="font-semibold text-ink">1. Request a slot.</strong> Your card is not charged yet.
                    </li>
                    <li>
                      <strong className="font-semibold text-ink">2. The provider accepts.</strong> You&apos;ll see it in
                      your booking timeline, then payment opens.
                    </li>
                    <li>
                      <strong className="font-semibold text-ink">3. Pay securely.</strong> Your slot is locked once
                      Stripe confirms the payment.
                    </li>
                    <li>
                      <strong className="font-semibold text-ink">4. Relax.</strong> The pro arrives in the agreed window
                      and marks the job complete.
                    </li>
                  </ol>
                </div>
              </div>
            </section>

            <section className="mt-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-ink">You might also need</h2>
                <Link href="/services" className="text-xs font-bold text-brand hover:text-brand-strong">
                  See all
                </Link>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <ServiceCard
                    key={item.id}
                    service={item}
                    category={db.categories.find((c) => c.id === item.categoryId)}
                    provider={db.users.find((u) => u.id === item.providerId)}
                  />
                ))}
              </div>
            </section>
          </div>

          {/* Booking panel */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="surface-card overflow-hidden">
              <div className="flex items-start justify-between gap-4 border-b border-line p-5">
                <div>
                  <p className="eyebrow text-brand">Book a visit</p>
                  <h2 className="mt-1 text-xl font-bold text-ink">Choose your slot</h2>
                </div>
                <div className="text-right">
                  <p className="text-[0.6875rem] font-medium text-subtle">Starting from</p>
                  <p className="nums font-display text-2xl font-bold leading-tight text-ink">
                    {formatMoney(service.price)}
                  </p>
                </div>
              </div>

              <div className="p-5">
                {!authReady ? (
                  <div className="space-y-3">
                    <div className="shimmer h-11 w-full rounded-xl" />
                    <div className="shimmer h-11 w-full rounded-xl" />
                    <div className="shimmer h-24 w-full rounded-xl" />
                  </div>
                ) : !user ? (
                  <div className="rounded-2xl border border-line bg-surface-2/60 p-5 text-center">
                    <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
                      <UserRound className="size-5" aria-hidden />
                    </span>
                    <h3 className="mt-3 text-base font-bold text-ink">Sign in to request this slot</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      Bookings are tied to a customer account so you can track acceptance, payment and the visit
                      timeline in one place.
                    </p>
                    <div className="mt-4 grid gap-2.5">
                      <Link
                        href={`/login?next=${encodeURIComponent(`/services/${service.id}`)}`}
                        className={buttonStyles({ className: "w-full" })}
                      >
                        Sign in to book
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                      <Link
                        href="/register"
                        className={buttonStyles({ variant: "outline", className: "w-full" })}
                      >
                        Create a customer account
                      </Link>
                    </div>
                  </div>
                ) : !isCustomer ? (
                  <div className="rounded-2xl border border-line bg-surface-2/60 p-5">
                    <span className="grid size-11 place-items-center rounded-2xl bg-surface text-brand shadow-sm">
                      <Info className="size-5" aria-hidden />
                    </span>
                    <h3 className="mt-3 text-base font-bold text-ink">Customer accounts place bookings</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      You&apos;re signed in as a {user.role === "PROVIDER" ? "provider" : "admin"}. Use a customer account
                      to book, or head back to your dashboard to manage your work.
                    </p>
                    <Link href="/dashboard" className={buttonStyles({ variant: "outline", className: "mt-4 w-full" })}>
                      Go to dashboard
                    </Link>
                  </div>
                ) : !isActive ? (
                  <div className="rounded-2xl border border-warning/25 bg-warning-soft p-4 text-sm text-warning">
                    Bookings are paused for this service. Take a look at another service from {category.name}.
                    <Link
                      href={`/services?category=${category.slug}`}
                      className="mt-3 inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
                    >
                      Browse {category.name}
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                ) : missingPhone ? (
                  <div className="rounded-2xl border border-brand/20 bg-brand-soft/60 p-4">
                    <h3 className="text-sm font-bold text-ink">One quick detail first</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      Add a phone number to your profile so {provider.businessName ?? provider.name} can reach you about
                      the visit. Your address is saved too, so you won&apos;t need to type it each time.
                    </p>
                    <Link href="/dashboard/profile" className={buttonStyles({ size: "sm", className: "mt-3.5" })}>
                      Complete profile
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={onSubmit} className="space-y-4" noValidate>
                    {errors.root?.message ? (
                      <div role="alert" className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger">
                        {errors.root.message}
                      </div>
                    ) : null}

                    <Field label="Service date" htmlFor="booking-date" error={errors.date?.message}>
                      <div className="relative">
                        <CalendarDays
                          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
                          aria-hidden
                        />
                        <input
                          id="booking-date"
                          type="date"
                          min={minDate}
                          aria-invalid={Boolean(errors.date)}
                          className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-ink transition hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 aria-[invalid=true]:border-danger"
                          {...register("date")}
                        />
                      </div>
                    </Field>

                    <Field
                      label="Start time"
                      htmlFor="booking-time"
                      error={errors.time?.message}
                      hint={selectedDate && availableSlots.length === 0 ? "No slots left today — try the next day." : "Arrival window is confirmed when the provider accepts."}
                    >
                      <div className="grid grid-cols-3 gap-1.5">
                        {availableSlots.length === 0 ? (
                          <p className="col-span-3 rounded-xl border border-dashed border-line px-3 py-3 text-center text-xs text-muted">
                            No more slots available on this date.
                          </p>
                        ) : (
                          availableSlots.map((slot) => {
                            const id = `slot-${slot}`;
                            const active = selectedTime === slot;
                            return (
                              <label
                                key={slot}
                                htmlFor={id}
                                className={`nums relative grid h-10 cursor-pointer place-items-center rounded-xl border text-xs font-semibold transition ${
                                  active
                                    ? "border-brand bg-brand text-on-brand shadow-[0_8px_18px_-12px_var(--brand)]"
                                    : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink"
                                }`}
                              >
                                <input
                                  id={id}
                                  type="radio"
                                  value={slot}
                                  className="sr-only"
                                  aria-invalid={Boolean(errors.time)}
                                  {...register("time")}
                                />
                                {slotLabel(slot)}
                              </label>
                            );
                          })
                        )}
                      </div>
                    </Field>

                    <Field label="Service address" htmlFor="booking-address" error={errors.address?.message}>
                      <Textarea
                        id="booking-address"
                        rows={3}
                        placeholder="House, road, area, city"
                        aria-invalid={Boolean(errors.address)}
                        className="min-h-[84px]"
                        {...register("address")}
                      />
                    </Field>

                    <Field label="Notes for the provider" htmlFor="booking-notes" optional error={errors.notes?.message}>
                      <Textarea
                        id="booking-notes"
                        rows={2}
                        placeholder="Parking, pets, which room needs attention…"
                        aria-invalid={Boolean(errors.notes)}
                        className="min-h-[68px]"
                        {...register("notes")}
                      />
                    </Field>

                    <div className="rounded-xl bg-surface-2/70 px-3.5 py-3 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted">Service price</span>
                        <span className="nums font-semibold text-ink">{formatMoney(service.price)}</span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-3">
                        <span className="text-muted">Booking fee</span>
                        <span className="font-semibold text-success">Free</span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-dashed border-line pt-2.5">
                        <span className="font-semibold text-ink">Due after acceptance</span>
                        <span className="nums text-sm font-bold text-ink">{formatMoney(service.price)}</span>
                      </div>
                    </div>

                    <Button type="submit" size="lg" className="w-full" loading={submitting}>
                      {submitting ? "Sending request…" : "Request this booking"}
                      {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
                    </Button>
                    <p className="flex items-start justify-center gap-1.5 text-center text-[0.6875rem] leading-relaxed text-muted">
                      <WalletCards className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                      No charge now. You pay online once the provider accepts your request.
                    </p>
                  </form>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
              <ShieldCheck className="size-4 text-success" aria-hidden />
              Free cancellation before payment · refund policy applies after
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
