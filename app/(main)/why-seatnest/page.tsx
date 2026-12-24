import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarX2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Headset,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Why AvailCore",
  description:
    "Why AvailCore makes home services reliable: admin-reviewed providers, conflict-free scheduling, upfront BDT pricing and Stripe-secured payments.",
};

const reasons = [
  {
    icon: BadgeCheck,
    title: "Admin-reviewed providers",
    text: "Every provider is reviewed by an AvailCore admin before a single service goes live. No self-published listings, no mystery contractors.",
  },
  {
    icon: CalendarX2,
    title: "No double-booked slots",
    text: "The booking engine blocks overlapping jobs for each provider, so the time you reserve is genuinely yours.",
  },
  {
    icon: CircleDollarSign,
    title: "Upfront prices in BDT",
    text: "Every listing shows the full price, duration and coverage areas before you request. No call-out surprises at the door.",
  },
  {
    icon: CreditCard,
    title: "Stripe-secured card payments",
    text: "Card details are handled by Stripe. Payments are verified server-side before a booking is marked paid.",
  },
  {
    icon: Wallet,
    title: "Pay only after acceptance",
    text: "You request first. Payment opens only once the provider accepts, so you never pay for a visit that is not confirmed.",
  },
  {
    icon: Headset,
    title: "Support that answers",
    text: "A real person reads every message. Refunds, reschedules and provider questions are handled by our team, not a bot loop.",
  },
];

const comparison = [
  { point: "Upfront price before booking", availcore: true, typical: false },
  { point: "Provider reviewed before listing", availcore: true, typical: false },
  { point: "Automatic double-booking protection", availcore: true, typical: false },
  { point: "Pay after the provider accepts", availcore: true, typical: false },
  { point: "Card payment verified server-side", availcore: true, typical: false },
  { point: "Full booking history in one dashboard", availcore: true, typical: false },
];

const guarantees = [
  {
    icon: ShieldCheck,
    title: "Payment protection",
    text: "A declined card never charges you and never locks your slot. Your booking stays accepted so you can try again.",
  },
  {
    icon: Clock3,
    title: "24-hour cancellation",
    text: "Cancel a paid booking at least 24 hours before the visit for a full refund, handled by our admin team.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy by default",
    text: "Passwords are hashed, OTP codes expire in 10 minutes and card numbers never touch AvailCore servers.",
  },
];

export default function WhyAvailCorePage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              Why AvailCore
            </p>
            <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
              Home services without the guesswork.
            </h1>
          </div>
          <div>
            <p className="text-[0.9375rem] leading-relaxed text-muted">
              Most home-service headaches come from the same few gaps: unknown prices, unverified people, overlapping
              slots and untraceable payments. AvailCore closes each gap by design.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/services" className={buttonStyles()}>
                Explore services
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/how-it-works" className={buttonStyles({ variant: "outline" })}>
                See how it works
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-surface">
        <div className="container-page grid grid-cols-2 gap-y-7 py-8 sm:grid-cols-4 sm:py-9">
          {[
            { value: "2,400+", label: "Homes served across Dhaka" },
            { value: "4.9 / 5", label: "Average provider rating" },
            { value: "8", label: "Service categories" },
            { value: "24 hrs", label: "Full-refund cancellation window" },
          ].map((stat) => (
            <div key={stat.label} className="px-2 text-center sm:px-4">
              <p className="nums font-display text-[1.85rem] font-bold leading-none text-ink sm:text-[2.15rem]">
                {stat.value}
              </p>
              <p className="mx-auto mt-2 max-w-[11rem] text-xs leading-relaxed text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="max-w-xl">
          <p className="eyebrow text-brand">Six reasons to book here</p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
            The details that make a booking feel safe.
          </h2>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((reason) => (
            <article key={reason.title} className="surface-card p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <reason.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold leading-snug text-ink">{reason.title}</h3>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{reason.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface py-14 sm:py-18">
        <div className="container-page grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:gap-14">
          <div>
            <p className="eyebrow text-brand">The difference</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              What changes when you book through AvailCore.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
              Compared with asking around informal groups or calling random numbers, every step has a clear owner and a
              visible record.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-canvas p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <Star className="size-5 fill-accent" aria-hidden />
              </span>
              <p className="text-xs leading-relaxed text-muted">
                <strong className="font-bold text-ink">Rated by real customers.</strong> Reviews come only from
                completed bookings, so ratings reflect actual visits.
              </p>
            </div>
          </div>

          <div className="surface-card overflow-hidden">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-line bg-surface-2/60 px-4 py-3 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-subtle sm:px-5">
              <span>Feature</span>
              <span className="w-16 text-center text-brand">AvailCore</span>
              <span className="w-16 text-center">Typical</span>
            </div>
            <ul>
              {comparison.map((row) => (
                <li
                  key={row.point}
                  className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-line px-4 py-3.5 text-[0.8125rem] last:border-b-0 sm:px-5"
                >
                  <span className="font-medium text-ink">{row.point}</span>
                  <span className="flex w-16 justify-center">
                    <span className="grid size-6 place-items-center rounded-full bg-success-soft text-success">
                      <BadgeCheck className="size-3.5" aria-hidden />
                    </span>
                  </span>
                  <span className="flex w-16 justify-center">
                    <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-subtle">
                      <span className="h-0.5 w-2.5 rounded-full bg-subtle" aria-hidden />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="max-w-xl">
          <p className="eyebrow text-brand">Our promises</p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
            Three guarantees behind every booking.
          </h2>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {guarantees.map((item) => (
            <article key={item.title} className="surface-card p-5 sm:p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-success-soft text-success">
                <item.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">{item.title}</h3>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container-page pb-16 sm:pb-20">
        <div className="blueprint relative overflow-hidden rounded-[1.75rem] px-6 py-9 text-white shadow-pop sm:px-10 sm:py-11">
          <Sparkles aria-hidden className="absolute -right-4 -top-4 size-32 text-white/[0.06]" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-blue-200">Book with confidence</p>
              <h2 className="mt-3 text-3xl font-bold leading-[1.1] sm:text-4xl">
                A better booking is a few clicks away.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/75">
                Compare vetted services, pick a slot and pay only after your professional accepts.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link href="/services" className={buttonStyles({ variant: "white", size: "lg" })}>
                Explore services
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/register"
                className={buttonStyles({
                  variant: "outline",
                  size: "lg",
                  className: "border-white/25 bg-white/5 text-white hover:border-white hover:text-white",
                })}
              >
                <Users className="size-4" aria-hidden />
                Create account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
