import type { Metadata } from "next";
import Link from "next/link";
import { Eye, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How AvailCore collects, uses and protects your personal data: accounts, bookings, Stripe payments, email OTP codes, ImgBB uploads and cookies.",
};

const updated = "24 December 2026";

const sections = [
  {
    id: "overview",
    title: "1. Overview",
    body: [
      "This Privacy Policy explains what information AvailCore collects when you use our website and booking platform, why we collect it and the choices you have.",
      "We keep data collection to what is needed to run bookings, secure accounts and process payments. We do not sell personal information.",
    ],
  },
  {
    id: "data-we-collect",
    title: "2. Information we collect",
    body: [
      "Account details: your name, email address, hashed password, role and phone number. If you sign in with Google in a demo environment, a demo profile is used.",
      "Booking details: the service requested, provider, scheduled time, service address, notes, booking status and timeline events.",
      "Payment details: booking amount, payment status, card brand and last four digits, Stripe payment reference and timestamps. Full card numbers never reach our servers.",
      "Images: profile photos and service listing photos that you upload. These are sent to ImgBB for hosting, and only the hosted URL is stored on your account.",
      "Security codes: one-time verification and password-reset codes are stored in hashed or server-side records with an expiry time of 10 minutes.",
    ],
  },
  {
    id: "how-we-use",
    title: "3. How we use your information",
    body: [
      "To create and secure your account, verify your email and support password recovery.",
      "To pass booking details to the provider you chose, to manage acceptance and scheduling, and to prevent double bookings.",
      "To create a Stripe PaymentIntent for an accepted booking and to verify the payment result before marking the booking paid.",
      "To display your profile photo or service photos in dashboards and listings, and to send service-related emails such as verification and reset codes.",
      "To investigate disputes, process refunds and keep the platform safe from abuse.",
    ],
  },
  {
    id: "sharing",
    title: "4. When we share data",
    body: [
      "With your selected provider: the name, phone number, service address, scheduled time and notes needed to perform the visit.",
      "With Stripe: payment amount, currency, email receipt address and payment metadata needed to process and verify card payments. Stripe processes card data under its own privacy terms.",
      "With ImgBB: the image file you choose to upload is transmitted to ImgBB's API for hosting and delivery.",
      "With email delivery providers: your name and email address are used to deliver verification and password-reset messages.",
      "With authorities: only where required by law or to protect the rights and safety of users.",
    ],
  },
  {
    id: "cookies",
    title: "5. Cookies and local storage",
    body: [
      "We use secure, HTTP-only cookies to keep you signed in and to refresh your session. These cookies are required for authentication.",
      "Your browser may store a session marker and interface preferences such as light or dark theme. Clearing site data signs you out.",
      "In local demonstration mode, demo data is kept in browser storage instead of the production database.",
    ],
  },
  {
    id: "security",
    title: "6. How we protect your data",
    body: [
      "Passwords are hashed with bcrypt and never returned by our API. Verification and reset codes expire after 10 minutes and are single-use.",
      "Payment confirmation is verified server-side with Stripe, including amount, currency and metadata, before a booking is marked paid.",
      "Access to admin features is restricted by role, and read-only demo accounts cannot modify data.",
      "No system is completely secure. If you suspect unauthorised access, contact us immediately at support@availcore.com.",
    ],
  },
  {
    id: "retention",
    title: "7. How long we keep data",
    body: [
      "Account and booking records are kept while your account is active and for as long as needed to resolve disputes and meet legal obligations.",
      "Expired verification and reset codes are removed or invalidated after use. Session cookies expire when your session ends or after their configured lifetime.",
    ],
  },
  {
    id: "rights",
    title: "8. Your choices and rights",
    body: [
      "You can view and update your profile details from the dashboard, including your phone number, address and photo.",
      "You may request a copy of your personal data or ask us to correct or delete it by emailing support@availcore.com. Some records may be retained where required for tax, fraud prevention or dispute resolution.",
      "You can opt out of non-essential communication at any time; essential booking and security messages will still be sent.",
    ],
  },
  {
    id: "contact",
    title: "9. Contact us",
    body: [
      "For privacy questions or requests, contact support@availcore.com or use our contact page. We aim to respond within two working days.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow flex items-center gap-2 text-brand">
            <span className="h-px w-6 bg-brand" aria-hidden />
            Legal
          </p>
          <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
            What we collect, how we use it and the third-party services that help us run AvailCore securely.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-semibold">
              <Eye className="size-3.5 text-brand" aria-hidden />
              Last updated: {updated}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-semibold">
              <LockKeyhole className="size-3.5 text-success" aria-hidden />
              We never store full card numbers
            </span>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[.32fr_.68fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow text-subtle">On this page</p>
          <nav aria-label="Privacy sections" className="mt-3 space-y-1">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="block rounded-lg px-3 py-2 text-[0.8125rem] font-medium text-muted transition hover:bg-surface hover:text-brand"
              >
                {section.title}
              </a>
            ))}
          </nav>
          <div className="mt-5 rounded-2xl border border-line bg-surface p-4 text-xs leading-relaxed text-muted">
            <span className="grid size-9 place-items-center rounded-xl bg-success-soft text-success">
              <ShieldCheck className="size-4.5" aria-hidden />
            </span>
            <p className="mt-3 font-bold text-ink">Privacy request?</p>
            <p className="mt-1">Ask for a copy, correction or deletion of your data.</p>
            <Link href="/contact" className={buttonStyles({ size: "sm", className: "mt-3 w-full" })}>
              <Mail className="size-3.5" aria-hidden />
              Contact us
            </Link>
          </div>
        </aside>

        <div className="space-y-4">
          <div className="rounded-2xl border border-brand/25 bg-brand-soft/50 p-5 text-sm leading-relaxed text-ink">
            <strong className="font-bold">In short:</strong> we store what is needed to run your account and bookings.
            Payments are handled by Stripe, uploaded images are hosted on ImgBB, and we never sell your data.
          </div>
          {sections.map((section) => (
            <article key={section.id} id={section.id} className="surface-card scroll-mt-24 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-ink">{section.title}</h2>
              <div className="mt-3 space-y-3">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
          <p className="px-1 text-xs leading-relaxed text-subtle">
            Read our{" "}
            <Link href="/terms" className="font-semibold text-brand hover:underline">
              Terms of Service
            </Link>{" "}
            for the rules that apply to bookings and refunds.
          </p>
        </div>
      </section>
    </div>
  );
}
