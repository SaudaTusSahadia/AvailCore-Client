"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, Menu, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { buttonStyles } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Services", href: "/services" },
  { name: "How it works", href: "/how-it-works" },
  { name: "Why AvailCore", href: "/why-seatnest" },
  { name: "About", href: "/about" },
];

const mobileOnlyLinks = [{ name: "Contact", href: "/contact" }];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, ready } = useAuth();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
      <nav className="container-page flex h-16 items-center justify-between gap-4 sm:h-[4.5rem]" aria-label="Main">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={clsx(
                "relative rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                isActive(link.href) ? "text-ink" : "text-muted hover:text-ink",
              )}
            >
              {link.name}
              {isActive(link.href) ? (
                <span className="absolute inset-x-4 -bottom-[3px] h-[2px] rounded-full bg-brand" aria-hidden />
              ) : null}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {ready && user ? (
            <Link href="/dashboard" className={buttonStyles({ size: "sm", className: "h-10 px-4" })}>
              <LayoutDashboard className="size-4" aria-hidden />
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-ink transition hover:text-brand"
              >
                Log in
              </Link>
              <Link href="/register" className={buttonStyles({ size: "sm", className: "h-10 px-4" })}>
                Get started
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X className="size-4.5" aria-hidden /> : <Menu className="size-4.5" aria-hidden />}
          </button>
        </div>
      </nav>

      {open ? (
        <div id="mobile-nav" className="animate-fade border-t border-line bg-surface shadow-pop md:hidden">
          <div className="container-page space-y-1 py-4">
            {[...navLinks, ...mobileOnlyLinks].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={clsx(
                  "flex items-center justify-between rounded-xl px-3.5 py-3 text-[0.9375rem] font-semibold transition",
                  isActive(link.href) ? "bg-brand-soft text-brand-strong" : "text-ink hover:bg-surface-2",
                )}
              >
                {link.name}
                <ArrowUpRight className="size-4 text-subtle" aria-hidden />
              </Link>
            ))}
            <div className="dashed-rule my-3" />
            {ready && user ? (
              <Link href="/dashboard" onClick={() => setOpen(false)} className={buttonStyles({ className: "w-full" })}>
                <LayoutDashboard className="size-4" aria-hidden />
                Open dashboard
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={buttonStyles({ variant: "outline", className: "w-full" })}
                >
                  Log in
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className={buttonStyles({ className: "w-full" })}>
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
