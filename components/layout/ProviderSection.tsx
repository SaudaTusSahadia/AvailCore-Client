import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CalendarCheck2, Wallet } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

const steps = [
  {
    number: "01",
    icon: BriefcaseBusiness,
    title: "List what you do best",
    description: "Publish your services with clear pricing, duration and the neighbourhoods you cover.",
  },
  {
    number: "02",
    icon: CalendarCheck2,
    title: "Own your calendar",
    description: "Accept only the requests that fit. Overlapping jobs are blocked automatically, so you never double-book.",
  },
  {
    number: "03",
    icon: Wallet,
    title: "Get paid securely",
    description: "Customers pay online after you accept. Track every completed job and payout in one clear ledger.",
  },
];

export default function ProviderSection() {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="container-page">
        <div className="blueprint relative overflow-hidden rounded-[1.75rem] p-6 text-white shadow-pop sm:p-9 lg:p-11">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-blue-400/20 blur-3xl"
          />
          <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-14">
            <div>
              <p className="eyebrow text-blue-200">For service providers</p>
              <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-4xl">
                Turn your skills into steady, well-organised work.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100/75 sm:text-[0.9375rem]">
                Join AvailCore, meet customers who are ready to book and run your day from one calm dashboard.
              </p>
              <Link href="/register" className={buttonStyles({ variant: "white", size: "lg", className: "mt-7 group" })}>
                Join as a provider
                <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-blue-100/55">
                Every new account starts as a customer. After a quick verification, our team upgrades you to a Provider
                account — you keep full control of your listings.
              </p>
            </div>

            <ul className="space-y-3">
              {steps.map((step) => (
                <li
                  key={step.number}
                  className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm transition hover:bg-white/[0.085] sm:p-5"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-blue-100">
                      <step.icon className="size-5" aria-hidden />
                    </span>
                    <span className="font-mono text-[0.625rem] tracking-widest text-blue-200/60">{step.number}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white sm:text-[1.0625rem]">{step.title}</h3>
                    <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-blue-100/70">{step.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
