import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, LayoutDashboard, ShieldAlert } from "lucide-react";
import { UtilityShell } from "@/components/layout/UtilityShell";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Access restricted",
};

export default function ForbiddenPage() {
  return (
    <UtilityShell>
      <div className="animate-rise relative w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-line bg-surface p-7 shadow-card sm:p-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -top-7 select-none font-display text-[9rem] font-bold leading-none tracking-tighter text-brand/8 sm:text-[11rem]"
        >
          403
        </span>
        <span className="relative grid size-13 place-items-center rounded-2xl bg-danger-soft text-danger">
          <ShieldAlert className="size-6" aria-hidden />
        </span>
        <p className="eyebrow relative mt-5 text-brand">Access restricted</p>
        <h1 className="relative mt-2 max-w-lg text-3xl font-bold leading-[1.08] text-ink sm:text-4xl">
          This area isn&apos;t part of your dashboard.
        </h1>
        <p className="relative mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[0.9375rem]">
          You&apos;re signed in, but your account role doesn&apos;t have permission to open this page. Customer,
          Provider and Admin workspaces are kept separate on purpose.
        </p>
        <div className="relative mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/dashboard" className={buttonStyles({ size: "lg" })}>
            <LayoutDashboard className="size-4" aria-hidden />
            Go to my dashboard
          </Link>
          <Link href="/" className={buttonStyles({ variant: "outline", size: "lg" })}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to home
          </Link>
        </div>
        <p className="relative mt-6 border-t border-dashed border-line pt-4 text-xs leading-relaxed text-muted">
          Think you should have access? Ask an AvailCore admin to check your role, or write to{" "}
          <a href="mailto:support@availcore.com" className="font-semibold text-brand hover:underline">
            support@availcore.com
          </a>
          .
        </p>
      </div>
    </UtilityShell>
  );
}
