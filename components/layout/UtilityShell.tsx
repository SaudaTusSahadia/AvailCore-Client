import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function UtilityShell({ children }: { children: ReactNode }) {
  return (
    <div className="hero-wash grid-paper flex min-h-dvh flex-col">
      <header className="container-page flex h-16 items-center justify-between sm:h-20">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="hidden rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand sm:inline-flex"
          >
            Back to home
          </Link>
        </div>
      </header>
      <main className="container-page flex flex-1 items-center justify-center py-10 sm:py-16">{children}</main>
      <footer className="container-page flex flex-col items-center justify-between gap-2 border-t border-line py-5 text-xs text-muted sm:flex-row">
        <p>© 2026 AvailCore</p>
        <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em]">Home services, on schedule</p>
      </footer>
    </div>
  );
}
