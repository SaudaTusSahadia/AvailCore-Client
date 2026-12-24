import type { Metadata } from "next";
import Link from "next/link";
import { Clock3, Headset, HelpCircle, Mail, MapPin, MessageSquareText, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/shared/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the AvailCore team for booking help, payment questions, provider applications or privacy requests.",
};

const channels = [
  {
    icon: Mail,
    title: "Email support",
    value: "support@availcore.com",
    text: "Best for booking questions, refunds and account help. We reply within two working days.",
    href: "mailto:support@availcore.com",
    action: "Send an email",
  },
  {
    icon: Headset,
    title: "Provider applications",
    value: "providers@availcore.com",
    text: "Already registered as a customer? Tell us about your trade and experience to request a Provider upgrade.",
    href: "mailto:providers@availcore.com",
    action: "Apply as a provider",
  },
  {
    icon: ShieldCheck,
    title: "Privacy requests",
    value: "support@availcore.com",
    text: "Ask for a copy, correction or deletion of your personal data. Use the subject line Privacy request.",
    href: "mailto:support@availcore.com?subject=Privacy%20request",
    action: "Make a request",
  },
];

const hours = [
  { day: "Saturday - Thursday", time: "9:00 AM - 8:00 PM" },
  { day: "Friday", time: "2:00 PM - 8:00 PM" },
  { day: "Urgent paid-booking issues", time: "Replied to as soon as possible" },
];

export default function ContactPage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              Contact
            </p>
            <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
              Real people, ready to help.
            </h1>
          </div>
          <p className="text-[0.9375rem] leading-relaxed text-muted">
            Whether a booking needs attention, a payment looks wrong or you want to offer services on AvailCore, here
            is how to reach us.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-10">
        <ContactForm />

        <div className="space-y-4">
          {channels.map((channel) => (
            <article key={channel.title} className="surface-card p-5">
              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <channel.icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-ink">{channel.title}</h2>
                  <a
                    href={channel.href}
                    className="mt-0.5 block break-all text-sm font-semibold text-brand hover:underline"
                  >
                    {channel.value}
                  </a>
                  <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{channel.text}</p>
                  <a
                    href={channel.href}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand transition hover:text-brand-strong"
                  >
                    {channel.action}
                    <span aria-hidden>&rarr;</span>
                  </a>
                </div>
              </div>
            </article>
          ))}

          <section className="surface-card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
                <Clock3 className="size-4.5" aria-hidden />
              </span>
              <h2 className="text-base font-bold text-ink">Support hours</h2>
            </div>
            <dl className="mt-4 space-y-2.5 text-[0.8125rem]">
              {hours.map((item) => (
                <div key={item.day} className="flex items-center justify-between gap-3 border-b border-dashed border-line pb-2.5 last:border-b-0 last:pb-0">
                  <dt className="text-muted">{item.day}</dt>
                  <dd className="text-right font-semibold text-ink">{item.time}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="surface-card p-5">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-4.5 shrink-0 text-brand" aria-hidden />
              <div>
                <h2 className="text-sm font-bold text-ink">Office</h2>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">
                  AvailCore HQ, Gulshan Avenue, Dhaka 1212, Bangladesh
                </p>
              </div>
            </div>
          </section>
        </div>
      </section>

      <section className="border-t border-line bg-surface py-12 sm:py-14">
        <div className="container-page grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: HelpCircle,
              title: "Check common questions",
              text: "Payment timing, cancellations and provider upgrades are covered in our guide.",
              href: "/how-it-works",
              label: "How it works",
            },
            {
              icon: MessageSquareText,
              title: "Read the rules",
              text: "Refund windows, provider obligations and acceptable use live in our terms.",
              href: "/terms",
              label: "Terms of Service",
            },
            {
              icon: ShieldCheck,
              title: "Understand your data",
              text: "See what we store, how Stripe and ImgBB are used and how to request deletion.",
              href: "/privacy",
              label: "Privacy Policy",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-line bg-canvas p-4 transition hover:border-brand/35 hover:shadow-card"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <item.icon className="size-4.5" aria-hidden />
              </span>
              <h3 className="mt-3 text-sm font-bold text-ink transition group-hover:text-brand">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand">
                {item.label}
                <span aria-hidden>&rarr;</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
