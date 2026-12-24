import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarCheck2, ShieldCheck, WalletCards } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const points = [
  { icon: BadgeCheck, title: "Vetted local professionals", text: "Every provider is reviewed before they can list a service." },
  { icon: CalendarCheck2, title: "A slot that stays yours", text: "Providers can't accept overlapping jobs, so your booking holds." },
  { icon: ShieldCheck, title: "Payment after acceptance", text: "No card needed to request. Pay only once your pro accepts." },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1.02fr_.98fr]">
      {/* Brand panel */}
      <aside className="blueprint relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-1/3 size-96 rounded-full bg-blue-500/25 blur-3xl"
        />
        <div className="relative">
          <Logo inverted />

          <div className="mt-16 max-w-md xl:mt-24">
            <p className="eyebrow text-blue-200">Home services, finally on schedule</p>
            <h2 className="mt-4 text-[2.6rem] font-bold leading-[1.04] tracking-[-0.045em] xl:text-[3rem]">
              The right help for your home, <span className="text-blue-300">booked with confidence.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-blue-100/75">
              One account for every visit — request a time, track acceptance, pay securely and keep the whole history in
              one calm place.
            </p>
          </div>
        </div>

        <div className="relative mt-10">
          <ul className="space-y-2.5">
            {points.map((point) => (
              <li
                key={point.title}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.055] p-3.5 backdrop-blur-sm"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-blue-100">
                  <point.icon className="size-4.5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold">{point.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-blue-100/65">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-[0.6875rem] text-blue-100/55">
            <span className="inline-flex items-center gap-1.5">
              <WalletCards className="size-3.5 text-blue-200" aria-hidden />
              Transparent prices in BDT (৳)
            </span>
            <span className="font-mono uppercase tracking-[0.16em]">Dhaka · Bangladesh</span>
          </div>
        </div>
      </aside>

      {/* Form side */}
      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="container-page flex h-16 shrink-0 items-center justify-between gap-3 sm:h-18">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand"
            >
              <span aria-hidden>←</span> Back to home
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/services"
              className="hidden rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand sm:inline-flex"
            >
              Browse services
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="grid flex-1 place-items-center px-4 py-6 sm:py-10">{children}</main>

        <footer className="container-page flex shrink-0 flex-col items-center justify-between gap-1.5 border-t border-line py-4 text-[0.6875rem] text-muted sm:flex-row">
          <p>© 2026 AvailCore. All rights reserved.</p>
          <p className="font-mono uppercase tracking-[0.14em] text-subtle">Local demo · no real payments are taken</p>
        </footer>
      </div>
    </div>
  );
}
