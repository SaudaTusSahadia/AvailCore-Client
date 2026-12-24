import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock3, ShieldCheck, Star, Wallet } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

const days = [
  { day: "M", date: 21 },
  { day: "T", date: 22 },
  { day: "W", date: 23 },
  { day: "T", date: 24, active: true },
  { day: "F", date: 25 },
  { day: "S", date: 26 },
  { day: "S", date: 27 },
];

const trustPoints = [
  { icon: BadgeCheck, label: "Vetted professionals" },
  { icon: Clock3, label: "Easy, confirmed booking" },
  { icon: ShieldCheck, label: "Secure online payment" },
];

export default function Hero() {
  return (
    <section className="hero-wash relative overflow-hidden border-b border-line">
      <div className="container-page relative grid grid-cols-1 items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.04fr_.96fr] lg:gap-10 lg:py-20">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-surface/80 px-3 py-1.5 text-[0.75rem] font-semibold text-brand-strong shadow-sm backdrop-blur">
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-40" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Home services, finally on schedule
          </span>

          <h1 className="mt-5 text-[2.45rem] font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[3.25rem] lg:text-[3.55rem]">
            Find the right service.
            <br />
            Book with <span className="text-gradient-blue">confidence.</span>
          </h1>

          <p className="mt-5 max-w-lg text-[0.975rem] leading-relaxed text-muted sm:text-[1.0625rem]">
            From a deep-clean before guests to a midnight plumbing scare — AvailCore connects you with trusted local
            professionals, clear upfront prices and a slot that stays booked.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/services" className={buttonStyles({ size: "lg", className: "group w-full sm:w-auto" })}>
              Explore services
              <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link
              href="/register"
              className={buttonStyles({ variant: "outline", size: "lg", className: "w-full sm:w-auto" })}
            >
              Become a provider
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[0.8125rem] font-medium text-muted">
            {trustPoints.map((point) => (
              <li key={point.label} className="inline-flex items-center gap-1.5">
                <point.icon className="size-4 text-brand" aria-hidden />
                {point.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Availability board */}
        <div className="animate-rise-late relative mx-auto w-full max-w-[27rem] pb-6 lg:mr-0">
          <div className="blueprint relative overflow-hidden rounded-[1.75rem] border border-white/10 p-4 text-white shadow-pop sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-blue-200/80">This week</p>
                <p className="mt-0.5 font-display text-lg font-bold tracking-tight">December 2026</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[0.6875rem] font-medium text-blue-50">
                <span className="size-1.5 rounded-full bg-emerald-300" aria-hidden />
                4 pros online nearby
              </span>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {days.map((item, index) => (
                <div
                  key={`${item.day}-${item.date}`}
                  className={
                    item.active
                      ? "rounded-xl bg-white px-1 py-2 text-center text-navy shadow-lg"
                      : "rounded-xl border border-white/5 bg-white/[0.045] px-1 py-2 text-center text-blue-100/80"
                  }
                >
                  <p className="text-[0.625rem] font-semibold uppercase opacity-70">{item.day}</p>
                  <p className="nums mt-1 font-display text-base font-bold leading-none">{item.date}</p>
                  <span
                    className={`mx-auto mt-1.5 block size-1 rounded-full ${
                      item.active ? "bg-accent" : index % 3 === 0 ? "bg-emerald-300/80" : "bg-white/15"
                    }`}
                    aria-hidden
                  />
                </div>
              ))}
            </div>

            <Link
              href="/services/s-ac-jet"
              className="group mt-4 block rounded-2xl bg-white p-3.5 text-ink shadow-xl transition duration-300 hover:-translate-y-0.5 sm:p-4"
            >
              <div className="flex items-center gap-3">
                <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-blue-50 sm:size-16">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/ac.jpg" alt="" className="size-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-brand">Next available</p>
                  <p className="mt-0.5 truncate font-display text-[0.975rem] font-bold leading-snug">AC Deep Jet Service</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                    <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-hidden />
                    CoolAir Pro · Gulshan
                  </p>
                </div>
                <span className="hidden rounded-lg bg-blue-50 p-2 text-brand transition group-hover:bg-brand group-hover:text-white sm:grid">
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                {["10:00 AM", "01:30 PM", "04:00 PM"].map((slot, index) => (
                  <span
                    key={slot}
                    className={`nums rounded-lg px-1.5 py-2 text-center text-[0.6875rem] font-semibold ${
                      index === 0
                        ? "bg-brand text-on-brand"
                        : "border border-line bg-canvas text-muted"
                    }`}
                  >
                    {slot}
                  </span>
                ))}
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3">
                <p className="nums font-display text-lg font-bold">৳1,599</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                  Reserve this slot
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>

            <div className="mt-4 flex items-center justify-between gap-3 px-0.5 text-[0.6875rem] text-blue-100/65">
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="size-3.5 text-blue-200" aria-hidden />
                Pay only after your pro accepts
              </span>
              <span className="font-mono tracking-wide">AC-2401</span>
            </div>
          </div>

          <div className="surface-card absolute -right-2 top-16 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex lg:-right-4">
            <span className="grid size-8 place-items-center rounded-full bg-accent-soft">
              <Star className="size-4 fill-accent text-accent" aria-hidden />
            </span>
            <div>
              <p className="nums text-sm font-bold leading-none text-ink">4.9 / 5</p>
              <p className="mt-1 text-[0.625rem] font-medium text-muted">from 1,800+ reviews</p>
            </div>
          </div>

          <div className="surface-card absolute -bottom-1 left-2 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:-left-5 sm:bottom-0">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success-soft text-success">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-bold leading-none text-ink">Booking AC-2401 confirmed</p>
              <p className="mt-1 text-[0.625rem] font-medium text-muted">Tomorrow · 10:00 AM · payment secured</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
