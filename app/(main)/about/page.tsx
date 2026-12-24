import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  CircleDollarSign,
  CreditCard,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { CategoryIcon, categorySlugs } from "@/components/shared/CategoryIcon";

export const metadata: Metadata = {
  title: "About",
  description:
    "AvailCore makes home services reliable: vetted professionals, clear upfront pricing, conflict-free scheduling and secure payments.",
};

const categories = [
  { slug: "cleaning", name: "Home Cleaning" },
  { slug: "plumbing", name: "Plumbing" },
  { slug: "electrical", name: "Electrical Repair" },
  { slug: "ac", name: "AC Servicing" },
  { slug: "appliance", name: "Appliance Repair" },
  { slug: "painting", name: "Painting" },
  { slug: "carpentry", name: "Carpentry" },
  { slug: "pest", name: "Pest Control" },
].filter((item) => categorySlugs.includes(item.slug));

const principles = [
  {
    icon: BadgeCheck,
    title: "Vetted people, not random listings",
    text: "Every provider is reviewed before they can list a service. Only an AvailCore admin promotes a customer account to Provider.",
  },
  {
    icon: CircleDollarSign,
    title: "The price you see is the price you pay",
    text: "Each service carries a clear starting price and duration. Your booking locks that price at the moment you request it.",
  },
  {
    icon: Timer,
    title: "A calendar that can't be double-booked",
    text: "Providers can't accept two overlapping jobs. That one rule protects your slot, their day and everyone's time.",
  },
  {
    icon: ShieldCheck,
    title: "Payments you can trace",
    text: "A booking is marked paid only after Stripe confirms it through a verified webhook. Refunds follow a written, transparent policy.",
  },
];

const steps = [
  { n: "01", title: "Find your service", text: "Search, filter by area and price, and compare vetted providers." },
  { n: "02", title: "Request a slot", text: "Pick a date, time and address. No card needed yet." },
  { n: "03", title: "Provider accepts", text: "You see the acceptance on your timeline. Payment opens only then." },
  { n: "04", title: "Relax and review", text: "Pay securely, track the visit and keep the full history in your dashboard." },
];

const faqs = [
  {
    q: "How soon can I book a service?",
    a: "Most services have slots from the next day. Pick any available date and time on the service page; if you need something urgent, choose the earliest open slot and add a note for the provider.",
  },
  {
    q: "When do I pay?",
    a: "You don't pay when you request a booking. Once the provider accepts, payment opens in your dashboard and you pay online through Stripe. The slot is confirmed only after payment is verified.",
  },
  {
    q: "What happens if I cancel?",
    a: "Unpaid bookings can be cancelled at any time. For paid bookings, cancelling at least 24 hours before the service qualifies for a full refund, handled by our admin team within 5–7 working days. Cancellations inside 24 hours are not eligible for a refund.",
  },
  {
    q: "How do I become a provider?",
    a: "Create a regular account, then contact the AvailCore team from your profile. An admin reviews your details and upgrades your role to Provider. Every new registration starts as a Customer.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              About AvailCore
            </p>
            <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
              Home services should feel as reliable as turning on a tap.
            </h1>
          </div>
          <div>
            <p className="text-[0.9375rem] leading-relaxed text-muted">
              Finding a good plumber or a careful painter shouldn&apos;t mean asking around five WhatsApp groups. AvailCore
              brings trusted local professionals, honest prices and a real schedule into one calm place.
            </p>
            <Link href="/services" className={buttonStyles({ className: "mt-5" })}>
              Explore services
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-surface">
        <div className="container-page grid grid-cols-2 gap-y-7 py-8 sm:grid-cols-4 sm:py-9">
          {[
            { value: "8", label: "Service categories" },
            { value: "2,400+", label: "Homes served across Dhaka" },
            { value: "4.9 / 5", label: "Average provider rating" },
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
        <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-14">
          <div>
            <p className="eyebrow text-brand">Why we exist</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              Four principles we refuse to compromise on.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
              We built AvailCore around the moments that usually go wrong in home services: unclear prices, vague
              arrival times, double-booked slots and payments with no paper trail. Each principle below fixes one of
              them.
            </p>
            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <HeartHandshake className="size-5" aria-hidden />
              </span>
              <p className="text-xs leading-relaxed text-muted">
                <strong className="font-bold text-ink">Built for everyday homes.</strong> Not just luxury apartments —
                also the 3-bedroom flat in Dhanmondi with one stubborn kitchen drain.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map((principle) => (
              <article key={principle.title} className="surface-card p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <principle.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-bold leading-snug text-ink">{principle.title}</h3>
                <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{principle.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-14 sm:py-18">
        <div className="container-page">
          <div className="max-w-xl">
            <p className="eyebrow text-brand">How it works</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              From &ldquo;we need someone&rdquo; to &ldquo;it&rsquo;s done&rdquo; in four clear steps.
            </h2>
          </div>
          <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li key={step.n} className="relative rounded-2xl border border-line bg-canvas p-5">
                <span className="font-mono text-[0.6875rem] font-semibold tracking-[0.18em] text-brand">{step.n}</span>
                <h3 className="mt-3 text-base font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-14">
          <div>
            <p className="eyebrow text-brand">Everything under one roof</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              Eight categories. One standard of care.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
              Whether it&rsquo;s a routine AC service or a last-minute switchboard repair, the same booking rules, payment
              protection and support apply.
            </p>
            <Link href="/services" className={buttonStyles({ variant: "outline", className: "mt-6" })}>
              Browse the directory
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/services?category=${category.slug}`}
                className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition hover:border-brand/35 hover:shadow-card sm:p-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
                  <CategoryIcon slug={category.slug} className="size-4.5" />
                </span>
                <span className="text-sm font-bold text-ink transition group-hover:text-brand">{category.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-t border-line bg-surface py-14 sm:py-18">
        <div className="container-page grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-14">
          <div>
            <p className="eyebrow text-brand">Questions, answered</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">Good to know before you book.</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Still unsure about something? Write to{" "}
              <a href="mailto:support@availcore.com" className="font-semibold text-brand hover:underline">
                support@availcore.com
              </a>{" "}
              and a real person will reply.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-line bg-canvas px-4 py-1 open:border-brand/30 open:bg-surface open:shadow-card sm:px-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[0.9375rem] font-bold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted transition group-open:rotate-45 group-open:border-brand group-open:text-brand">
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" aria-hidden>
                      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <p className="pb-4 pr-8 text-sm leading-relaxed text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="blueprint relative overflow-hidden rounded-[1.75rem] px-6 py-9 text-white shadow-pop sm:px-10 sm:py-11">
          <Sparkles aria-hidden className="absolute -right-4 -top-4 size-32 text-white/[0.06]" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-blue-200">Ready when you are</p>
              <h2 className="mt-3 text-3xl font-bold leading-[1.1] sm:text-4xl">Give your home the good kind of attention.</h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/75">
                Browse vetted services, pick a slot and leave the rest to us.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link href="/services" className={buttonStyles({ variant: "white", size: "lg" })}>
                Explore services
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/register"
                className={buttonStyles({ variant: "outline", size: "lg", className: "border-white/25 bg-white/5 text-white hover:border-white hover:text-white" })}
              >
                <CalendarCheck2 className="size-4" aria-hidden />
                Create account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
