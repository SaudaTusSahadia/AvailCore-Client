import Link from "next/link";
import { ArrowRight, Compass, Home } from "lucide-react";
import { UtilityShell } from "@/components/layout/UtilityShell";
import { buttonStyles } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <UtilityShell>
      <div className="animate-rise relative w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-line bg-surface p-7 shadow-card sm:p-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -top-7 select-none font-display text-[9rem] font-bold leading-none tracking-tighter text-brand/8 sm:text-[11rem]"
        >
          404
        </span>
        <span className="relative grid size-13 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="size-6" aria-hidden />
        </span>
        <p className="eyebrow relative mt-5 text-brand">Page not found</p>
        <h1 className="relative mt-2 max-w-md text-3xl font-bold leading-[1.08] text-ink sm:text-4xl">
          This page took the day off.
        </h1>
        <p className="relative mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
          The link may be old, or the page may have moved. Your next trusted professional is still just a click away.
        </p>
        <div className="relative mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/services" className={buttonStyles({ size: "lg" })}>
            Explore services
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/" className={buttonStyles({ variant: "outline", size: "lg" })}>
            <Home className="size-4" aria-hidden />
            Back to home
          </Link>
        </div>
      </div>
    </UtilityShell>
  );
}
