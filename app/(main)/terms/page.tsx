import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Mail, ShieldCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "AvailCore terms of service: account rules, booking and payment terms, cancellations, refunds, provider obligations and liability.",
};

const updated = "24 December 2026";

const sections = [
  {
    id: "acceptance",
    title: "1. Acceptance of these terms",
    body: [
      "By creating an AvailCore account, browsing listings or booking a service, you agree to these Terms of Service. If you do not agree, please do not use the platform.",
      "You must be at least 18 years old to create an account or book a service. You are responsible for keeping your login details and one-time codes private.",
    ],
  },
  {
    id: "accounts",
    title: "2. Accounts and verification",
    body: [
      "New registrations start as Customer accounts. Every email address must be verified with a 6-digit code before sign-in is complete.",
      "Provider accounts are created only after an AvailCore admin reviews the applicant. Admin accounts have elevated access and may be read-only in demo environments.",
      "You agree to provide accurate contact details and to keep your profile, phone number and service address up to date. We may suspend accounts that contain false information or are used fraudulently.",
    ],
  },
  {
    id: "bookings",
    title: "3. Bookings and provider acceptance",
    body: [
      "Submitting a booking request does not create a paid contract. The provider must accept the request first. Until then, no payment can be taken.",
      "The platform blocks overlapping bookings for each provider, but availability may still change due to emergencies. If a provider cannot attend, you will be notified and any payment for the unperformed visit is refunded.",
      "The provider is responsible for the service described in the listing. AvailCore verifies provider accounts before listing but does not itself perform the home service.",
    ],
  },
  {
    id: "payments",
    title: "4. Prices and payments",
    body: [
      "All prices are displayed in Bangladeshi Taka (BDT) and include the amount payable for the visit. A booking fee is not added at checkout unless clearly shown.",
      "Card payments are processed by Stripe using PaymentIntents. Card details are entered directly into Stripe's secure form and never reach AvailCore servers.",
      "A booking is marked paid only after our server verifies the successful payment with Stripe. A declined or failed payment does not charge you and leaves the booking accepted so you can try again.",
      "Where Stripe is not configured on a local demonstration environment, a clearly labelled sandbox checkout may be used instead. Sandbox payments have no real financial value.",
    ],
  },
  {
    id: "cancellations",
    title: "5. Cancellations and refunds",
    body: [
      "Unpaid bookings may be cancelled at any time from your dashboard.",
      "Paid bookings cancelled at least 24 hours before the scheduled start qualify for a full refund. Cancellations made less than 24 hours before the visit are not eligible for a refund.",
      "Refund requests are reviewed by our admin team and processed to the original payment method within 5-7 working days. If a provider cancels or fails to attend, you are entitled to a full refund regardless of timing.",
    ],
  },
  {
    id: "providers",
    title: "6. Provider obligations",
    body: [
      "Providers must describe their services honestly, including what is covered, the expected duration, the total price and the areas they serve.",
      "Providers must hold any licences or qualifications required for their trade, bring appropriate equipment and treat customers' homes with care.",
      "Providers must not solicit off-platform payments for bookings made through AvailCore, manipulate reviews or accept jobs they cannot attend.",
    ],
  },
  {
    id: "conduct",
    title: "7. Acceptable use",
    body: [
      "You agree not to misuse the platform, including attempting to access another account, probing or disrupting the service, uploading unlawful or harmful images, or using automated means to scrape listings.",
      "Uploaded images are hosted through ImgBB. You confirm you have the right to share any photo you upload and that it does not contain illegal, offensive or misleading content.",
      "We may remove content or restrict access where these rules are broken.",
    ],
  },
  {
    id: "liability",
    title: "8. Limitation of liability",
    body: [
      "AvailCore provides the booking platform on an as-is basis. To the extent permitted by law, we are not liable for indirect or consequential losses arising from a service performed by an independent provider.",
      "Nothing in these terms limits rights you have under applicable consumer protection law in Bangladesh.",
    ],
  },
  {
    id: "changes",
    title: "9. Changes to these terms",
    body: [
      "We may update these terms as the platform evolves. Material changes will be reflected by the updated date at the top of this page. Continuing to use AvailCore after a change means you accept the revised terms.",
    ],
  },
  {
    id: "contact",
    title: "10. Contact",
    body: [
      "Questions about these terms can be sent to support@availcore.com or through our contact page. We aim to reply within two working days.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="bg-canvas">
      <section className="hero-wash border-b border-line">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow flex items-center gap-2 text-brand">
            <span className="h-px w-6 bg-brand" aria-hidden />
            Legal
          </p>
          <h1 className="mt-4 text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3rem]">
            Terms of Service
          </h1>
          <p className="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
            The rules that apply when you use AvailCore to book or provide home services. Please read them before you
            create an account or pay for a visit.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-semibold">
              <FileText className="size-3.5 text-brand" aria-hidden />
              Last updated: {updated}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-semibold">
              <ShieldCheck className="size-3.5 text-success" aria-hidden />
              Plain-language summary below
            </span>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[.32fr_.68fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow text-subtle">On this page</p>
          <nav aria-label="Terms sections" className="mt-3 space-y-1">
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
            <p className="font-bold text-ink">Need help with a booking?</p>
            <p className="mt-1">Our support team can help with refunds, cancellations and account questions.</p>
            <Link href="/contact" className={buttonStyles({ size: "sm", className: "mt-3 w-full" })}>
              <Mail className="size-3.5" aria-hidden />
              Contact support
            </Link>
          </div>
        </aside>

        <div className="space-y-4">
          <div className="rounded-2xl border border-brand/25 bg-brand-soft/50 p-5 text-sm leading-relaxed text-ink">
            <strong className="font-bold">In short:</strong> request a booking for free, pay only after the provider
            accepts, cancel at least 24 hours before a paid visit for a full refund, and keep your contact details
            accurate. Providers must describe their work honestly and treat homes with care.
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
            See also our{" "}
            <Link href="/privacy" className="font-semibold text-brand hover:underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/how-it-works" className="font-semibold text-brand hover:underline">
              How It Works
            </Link>{" "}
            guide.
          </p>
        </div>
      </section>
    </div>
  );
}
