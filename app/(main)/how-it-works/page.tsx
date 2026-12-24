import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarCheck2,
  CreditCard,
  Headset,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "See how AvailCore works for customers and providers: browse, request a slot, get accepted, pay securely through Stripe and track every visit.",
};

const customerSteps = [
  {
    n: "01",
    icon: Search,
    title: "Browse and compare",
    text: "Filter by category, read highlights and check the areas each provider covers. Every listing shows a fixed price in BDT and a typical duration.",
    detail: "No sign-up needed to browse. Create a free account when you are ready to request a slot.",
  },
  {
    n: "02",
    icon: CalendarCheck2,
    title: "Request a slot",
    text: "Pick a date and time that works for you and add the service address. The provider's calendar blocks overlapping jobs automatically.",
    detail: "Your request stays pending until the provider responds. Nothing is charged at this stage.",
  },
  {
    n: "03",
    icon: BadgeCheck,
    title: "Get accepted",
    text: "The provider reviews the request and accepts or declines it. When accepted, payment opens on your booking page and dashboard.",
    detail: "If the provider declines, the request closes with no payment and you can book another slot or professional.",
  },
  {
    n: "04",
    icon: CreditCard,
    title: "Pay securely through Stripe",
    text: "Enter card details on Stripe's secure form. AvailCore verifies the PaymentIntent server-side before marking the booking paid.",
    detail: "A declined card leaves the booking accepted so you can try again. Your receipt lives in Payments.",
  },
];

const providerSteps = [
  {
    icon: BriefcaseBusiness,
    title: "Create an account and get verified",
    text: "Register as a customer first, then contact the AvailCore team. An admin reviews your details and upgrades you to a Provider account.",
  },
  {
    icon: Sparkles,
    title: "Publish your services",
    text: "Add a clear title, description, price, duration, coverage areas and a photo uploaded to ImgBB. Activate or pause listings anytime.",
  },
  {
    icon: CalendarCheck2,
    title: "Accept the jobs that fit",
    text: "Requests arrive with the address, time and notes. Accept only what suits your schedule; overlapping slots are blocked for you.",
  },
  {
    icon: Wallet,
    title: "Get paid and track everything",
    text: "Customers pay online after you accept. Every booking, payment and timeline event stays in your provider dashboard.",
  },
];

const faqs = [
  {
    q: "When exactly do I pay?",
    a: "Payment opens only after the provider accepts your request. You will see a Pay now button on the booking page and in My bookings. The slot is confirmed once Stripe confirms the payment and our server verifies it.",
  },
  {
    q: "What happens if my card is declined?",
    a: "Nothing is charged and your booking stays accepted. You can retry with another card from the same checkout page.",
  },
  {
    q: "Can I cancel a booking?",
    a: "Unpaid bookings can be cancelled at any time. Paid bookings cancelled at least 24 hours before the visit qualify for a full refund, handled by our admin team within 5-7 working days.",
  },
  {
    q: "How do I become a provider?",
    a: "Create a regular account, then contact our team from the Contact page or by email. An admin reviews your details and upgrades your role to Provider.",
  },
  {
    q: "Is my payment information safe?",
    a: "Yes. Card details are entered directly into Stripe's secure form and never reach AvailCore servers. We only store the payment reference, amount, status and card brand/last four digits.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              How it works
            </p>
            <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
              From request to done, without the runaround.
            </h1>
          </div>
          <div>
            <p className="text-[0.9375rem] leading-relaxed text-muted">
              One clear path for customers and one calm workspace for providers. Here is exactly what happens at every
              step, including when money moves.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/services" className={buttonStyles()}>
                Browse services
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/register" className={buttonStyles({ variant: "outline" })}>
                Create account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="max-w-xl">
          <p className="eyebrow text-brand">For customers</p>
          <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
            Four steps to a confirmed visit.
          </h2>
        </div>

        <ol className="mt-9 space-y-4">
          {customerSteps.map((step) => (
            <li key={step.n} className="surface-card grid gap-4 p-5 sm:grid-cols-[auto_1fr] sm:gap-6 sm:p-6">
              <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="font-mono text-[0.6875rem] font-semibold tracking-[0.18em] text-subtle">
                  STEP {step.n}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
                <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-surface-2/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-surface py-14 sm:py-18">
        <div className="container-page">
          <div className="max-w-xl">
            <p className="eyebrow text-brand">For providers</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              Run your workday from one dashboard.
            </h2>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            {providerSteps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-line bg-canvas p-5">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-[0.6875rem] font-semibold tracking-[0.18em] text-subtle">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{step.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line-strong p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-muted">
              <strong className="font-bold text-ink">Ready to offer services?</strong> Create an account, then ask our
              team to review you for a Provider role.
            </p>
            <Link href="/contact" className={buttonStyles({ className: "shrink-0" })}>
              <Headset className="size-4" aria-hidden />
              Contact our team
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-18">
        <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-14">
          <div>
            <p className="eyebrow text-brand">Questions, answered</p>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] text-ink sm:text-4xl">
              Good to know before you book.
            </h2>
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
                className="group rounded-2xl border border-line bg-surface px-4 py-1 open:border-brand/30 open:shadow-card sm:px-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[0.9375rem] font-bold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-canvas text-muted transition group-open:rotate-45 group-open:border-brand group-open:text-brand">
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

      <section className="container-page pb-16 sm:pb-20">
        <div className="blueprint relative overflow-hidden rounded-[1.75rem] px-6 py-9 text-white shadow-pop sm:px-10 sm:py-11">
          <Sparkles aria-hidden className="absolute -right-4 -top-4 size-32 text-white/[0.06]" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-blue-200">Start today</p>
              <h2 className="mt-3 text-3xl font-bold leading-[1.1] sm:text-4xl">
                Your next home service is four steps away.
              </h2>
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
                Create account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
