import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  CreditCard,
  Headset,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

const stats = [
  { value: "2,400+", label: "Homes served across Dhaka" },
  { value: "8", label: "Vetted service categories" },
  { value: "4.9 / 5", label: "Average provider rating" },
  { value: "24 hrs", label: "Full-refund cancellation window" },
];

const assurances = [
  { icon: BadgeCheck, title: "Admin-reviewed providers", text: "Every professional is approved before listing." },
  { icon: ShieldCheck, title: "Stripe-secured payments", text: "Card details never touch our servers." },
  { icon: Wallet, title: "Pay after acceptance", text: "Nothing is charged until your pro says yes." },
  { icon: Headset, title: "Real human support", text: "A person replies to every request, every day." },
];

export function TrustStats() {
  return (
    <section className="border-b border-line bg-surface">
      <div className="container-page">
        <div className="grid grid-cols-2 gap-y-7 py-9 sm:grid-cols-4 sm:py-10">
          {stats.map((stat) => (
            <div key={stat.label} className="px-2 text-center sm:px-4">
              <p className="nums font-display text-[1.85rem] font-bold leading-none text-ink sm:text-[2.15rem]">
                {stat.value}
              </p>
              <p className="mx-auto mt-2 max-w-[11rem] text-xs leading-relaxed text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 border-t border-dashed border-line py-7 sm:grid-cols-2 lg:grid-cols-4">
          {assurances.map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-2xl px-1 py-1">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <item.icon className="size-4.5" aria-hidden />
              </span>
              <div>
                <p className="text-[0.8125rem] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    n: "01",
    icon: Search,
    title: "Pick a service",
    text: "Compare upfront prices, durations, highlights and the areas each professional covers.",
  },
  {
    n: "02",
    icon: CalendarCheck2,
    title: "Request a slot",
    text: "Choose a date and time that suits you. Overlapping jobs are blocked automatically.",
  },
  {
    n: "03",
    icon: BadgeCheck,
    title: "Get accepted",
    text: "Your provider confirms the visit. Payment opens only after they accept.",
  },
  {
    n: "04",
    icon: CreditCard,
    title: "Pay securely",
    text: "Pay by card through Stripe. Your booking is marked paid once the payment is verified.",
  },
];

export function HowItWorksTeaser() {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              How it works
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl">
              Four calm steps from request to done.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
              No phone tag, no cash at the door, no surprise charges. Every booking follows the same clear path.
            </p>
          </div>
          <Link href="/how-it-works" className={buttonStyles({ variant: "outline", className: "shrink-0" })}>
            See the full process
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.n} className="surface-card relative overflow-hidden p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-mono text-[0.6875rem] font-semibold tracking-[0.18em] text-subtle">{step.n}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const pillars = [
  {
    icon: ShieldCheck,
    title: "Protected payments",
    text: "Stripe PaymentIntents are verified server-side before a booking is marked paid. Declines never lock your slot or take money.",
  },
  {
    icon: Timer,
    title: "Conflict-free scheduling",
    text: "Providers cannot be double-booked. If a slot is taken, it disappears from the calendar immediately.",
  },
  {
    icon: Users,
    title: "People, not listings",
    text: "Admins review every provider before their services go live, so you compare real professionals with real track records.",
  },
];

export function WhyAvailCore() {
  return (
    <section className="border-y border-line bg-surface py-16 sm:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-14">
        <div>
          <p className="eyebrow flex items-center gap-2 text-brand">
            <span className="h-px w-6 bg-brand" aria-hidden />
            Why AvailCore
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.035em] text-ink sm:text-4xl">
            Built to remove every reason home services feel risky.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
            Unclear prices, vague arrival times and payments with no paper trail are the usual complaints. AvailCore
            was designed around fixing each one.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/why-seatnest" className={buttonStyles({ size: "lg" })}>
              Why AvailCore
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/about" className={buttonStyles({ variant: "outline", size: "lg" })}>
              About our team
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          {pillars.map((pillar, index) => (
            <article
              key={pillar.title}
              className="flex gap-4 rounded-2xl border border-line bg-canvas p-4 transition hover:border-brand/30 hover:shadow-card sm:p-5"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <pillar.icon className="size-5" aria-hidden />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[0.625rem] font-semibold tracking-[0.16em] text-subtle">
                    0{index + 1}
                  </span>
                  <h3 className="text-base font-bold text-ink">{pillar.title}</h3>
                </div>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{pillar.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const testimonials = [
  {
    quote:
      "Booked an AC deep-clean on Friday evening and the technician arrived at 10:00 sharp on Saturday. The price on the page was exactly what I paid.",
    name: "Farhana Rahman",
    role: "Customer · Dhanmondi",
    initials: "FR",
  },
  {
    quote:
      "I stopped juggling phone calls. Requests arrive with the address and time already confirmed, and payment is settled before I leave the job.",
    name: "Imran Hossain",
    role: "Provider · CoolAir Pro",
    initials: "IH",
  },
  {
    quote:
      "A pipe leak at midnight felt manageable once I could see the provider's rating, the fixed price and a slot for the next morning. No haggling.",
    name: "Sakib Ahmed",
    role: "Customer · Banani",
    initials: "SA",
  },
];

export function Testimonials() {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-brand">Loved by homes and pros</p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl">
            Real bookings. Real people. Real relief.
          </h2>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted">
            <span className="flex items-center gap-0.5 text-accent" aria-hidden>
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className="size-3.5 fill-accent" />
              ))}
            </span>
            4.9 average from 1,800+ reviews
          </div>
        </div>

        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {testimonials.map((item) => (
            <figure key={item.name} className="surface-card flex flex-col p-5 sm:p-6">
              <Quote className="size-6 text-brand/30" aria-hidden />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink">&ldquo;{item.quote}&rdquo;</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-dashed border-line pt-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-strong">
                  {item.initials}
                </span>
                <div>
                  <p className="text-[0.8125rem] font-bold text-ink">{item.name}</p>
                  <p className="text-xs text-muted">{item.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-canvas pb-16 sm:pb-20">
      <div className="container-page">
        <div className="blueprint relative overflow-hidden rounded-[1.75rem] px-6 py-9 text-white shadow-pop sm:px-10 sm:py-12">
          <Sparkles aria-hidden className="absolute -right-4 -top-4 size-36 text-white/[0.06]" />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-blue-400/20 blur-3xl"
          />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-blue-200">Ready when you are</p>
              <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-4xl">
                Give your home the good kind of attention.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/75 sm:text-[0.9375rem]">
                Browse vetted services, pick a slot that fits and pay securely once your professional accepts.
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
                Create free account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
