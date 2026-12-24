"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { humanizeStatus, initials } from "@/lib/format";
import type { Role, User } from "@/types";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ErrorState } from "@/components/ui/States";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; match?: string[] };

const WORKSPACE_NAV: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/customer/bookings", label: "My bookings", icon: CalendarDays },
    {
      href: "/dashboard/customer/payments",
      label: "Payments",
      icon: ReceiptText,
      match: ["/dashboard/customer/payments", "/dashboard/customer/payment"],
    },
  ],
  PROVIDER: [
    { href: "/dashboard/provider", label: "Overview", icon: LayoutDashboard, exact: true },
    {
      href: "/dashboard/provider/services",
      label: "My services",
      icon: Wrench,
      match: ["/dashboard/provider/services"],
    },
    { href: "/dashboard/provider/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/dashboard/provider/earnings", label: "Earnings", icon: CircleDollarSign },
  ],
  ADMIN: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/services", label: "Services", icon: Wrench },
    { href: "/dashboard/admin/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/dashboard/admin/payments", label: "Payments", icon: ReceiptText },
  ],
};

const ACCOUNT_NAV: NavItem[] = [
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/security", label: "Security", icon: ShieldCheck },
];

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Customer workspace",
  PROVIDER: "Provider workspace",
  ADMIN: "Admin console",
};

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  if (item.match) return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function DashboardSplash({ label = "Preparing your workspace…" }: { label?: string }) {
  return (
    <div className="hero-wash grid-paper flex min-h-dvh flex-col items-center justify-center gap-5 px-4">
      <Logo />
      <div className="flex items-center gap-2.5 text-sm font-medium text-muted">
        <span className="size-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand" aria-hidden />
        {label}
      </div>
    </div>
  );
}

function SidebarBody({
  user,
  pathname,
  onNavigate,
  onLogout,
}: {
  user: User;
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line px-5">
        <Logo href="/" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4">
        <div className="rounded-2xl border border-line bg-canvas px-3.5 py-3">
          <p className="eyebrow text-brand">{ROLE_LABEL[user.role]}</p>
          <div className="mt-2.5 flex items-center gap-2.5">
            <Avatar name={user.name} image={user.image || undefined} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-ink">
                {user.role === "PROVIDER" ? user.businessName ?? user.name : user.name}
              </p>
              <p className="truncate text-[0.6875rem] leading-tight text-muted">{user.email}</p>
            </div>
          </div>
        </div>

        <p className="eyebrow mt-6 px-2.5 text-subtle">Workspace</p>
        <nav aria-label="Workspace" className="mt-2 space-y-0.5">
          {WORKSPACE_NAV[user.role].map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                  active ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {active ? (
                  <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" aria-hidden />
                ) : null}
                <item.icon className={clsx("size-4.5 shrink-0", active ? "text-brand" : "text-subtle group-hover:text-ink")} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="eyebrow mt-6 px-2.5 text-subtle">Account</p>
        <nav aria-label="Account" className="mt-2 space-y-0.5">
          {ACCOUNT_NAV.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                  active ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {active ? (
                  <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" aria-hidden />
                ) : null}
                <item.icon className={clsx("size-4.5 shrink-0", active ? "text-brand" : "text-subtle group-hover:text-ink")} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-line p-3.5">
        {user.readOnly ? (
          <p className="mb-3 flex items-start gap-2 rounded-xl border border-warning/25 bg-warning-soft px-3 py-2.5 text-[0.6875rem] leading-relaxed text-warning">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Demo admin is read-only. Every change is disabled in the data layer.
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface-2 hover:text-ink"
          >
            ← Public site
          </Link>
          <Button variant="ghost" size="sm" onClick={onLogout} className="h-8 px-2.5 text-xs">
            <LogOut className="size-3.5" aria-hidden />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const { error, ready: dataReady, retry } = useData();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Role areas are kept strictly separate: /dashboard/customer, /provider, /admin.
  const area: Role | null = pathname.startsWith("/dashboard/customer")
    ? "CUSTOMER"
    : pathname.startsWith("/dashboard/provider")
      ? "PROVIDER"
      : pathname.startsWith("/dashboard/admin")
        ? "ADMIN"
        : null;
  const unauthorized = Boolean(ready && user && area && user.role !== area);

  useEffect(() => {
    if (ready && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [pathname, ready, router, user]);

  useEffect(() => {
    if (unauthorized) router.replace("/403");
  }, [router, unauthorized]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const currentLabel = useMemo(() => {
    if (!user) return "Dashboard";
    const all = [...WORKSPACE_NAV[user.role], ...ACCOUNT_NAV];
    const match = all.find((item) => isActive(pathname, item));
    return match?.label ?? "Dashboard";
  }, [pathname, user]);

  if (error && !dataReady) {
    return (
      <div className="hero-wash grid-paper flex min-h-dvh items-center justify-center px-4">
        <ErrorState title="Workspace unavailable" message={error} onRetry={retry} className="w-full max-w-md" />
      </div>
    );
  }

  if (!ready || !user) return <DashboardSplash label={ready && !user ? "Redirecting to sign in…" : "Preparing your workspace…"} />;
  if (unauthorized) return <DashboardSplash label="Checking your permissions…" />;

  const confirmLogout = () => {
    setLoggingOut(true);
    logout();
    toast.success("Signed out. See you soon.");
    setLogoutOpen(false);
    setLoggingOut(false);
    router.replace("/login");
  };

  return (
    <div className="min-h-dvh bg-canvas">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] border-r border-line bg-surface lg:block">
        <SidebarBody user={user} pathname={pathname} onLogout={() => setLogoutOpen(true)} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard navigation">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
            className="animate-fade absolute inset-0 cursor-default bg-[var(--scrim)] backdrop-blur-[2px]"
          />
          <div className="animate-sheet absolute inset-y-0 left-0 w-[19rem] max-w-[86vw] border-r border-line bg-surface shadow-pop">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3.5 z-10 grid size-9 place-items-center rounded-full border border-line bg-surface text-muted transition hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
            <SidebarBody
              user={user}
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
              onLogout={() => {
                setDrawerOpen(false);
                setLogoutOpen(true);
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-[17rem]">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation"
                aria-expanded={drawerOpen}
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink transition hover:border-brand/40 hover:text-brand lg:hidden"
              >
                <Menu className="size-4.5" aria-hidden />
              </button>
              <div className="min-w-0">
                <p className="hidden text-[0.6875rem] font-semibold text-subtle sm:block">{ROLE_LABEL[user.role]}</p>
                <p className="truncate text-[0.9375rem] font-bold leading-tight text-ink">{currentLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.6875rem] font-semibold text-muted md:inline-flex">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                {humanizeStatus(user.role)}
              </span>
              <ThemeToggle />
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 transition hover:border-brand/40"
                aria-label="Open profile"
              >
                <Avatar name={user.name} image={user.image || undefined} size="xs" className="ring-0" />
                <span className="hidden max-w-[8.5rem] truncate text-xs font-bold text-ink sm:block">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {user.readOnly ? (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                <p className="text-[0.8125rem] leading-relaxed">
                  <strong className="font-bold">You&apos;re exploring as the demo admin.</strong> Every screen is
                  open, but mutations (role changes, blocks, refunds, service status) are rejected at the data layer.
                </p>
              </div>
              <Link
                href="/login"
                onClick={() => logout()}
                className="shrink-0 text-xs font-bold underline underline-offset-2 hover:no-underline"
              >
                Sign in with full-access admin →
              </Link>
            </div>
          ) : null}
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-1.5 px-4 pb-6 text-[0.6875rem] text-subtle sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 AvailCore · {initials(user.name)} workspace</p>
          <p className="font-mono uppercase tracking-[0.14em]">Local demo · data stays in this browser</p>
        </footer>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={confirmLogout}
        title="Sign out of AvailCore?"
        description={`You'll need to sign in again to manage ${user.role === "PROVIDER" ? "your services and bookings" : user.role === "ADMIN" ? "the platform" : "your bookings"}.`}
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        tone="primary"
        loading={loggingOut}
      />
    </div>
  );
}
