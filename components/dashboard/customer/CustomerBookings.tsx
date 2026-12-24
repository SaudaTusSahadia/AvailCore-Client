"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CalendarX,
  Clock3,
  CreditCard,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import type { Booking } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterTabs } from "@/components/dashboard/FilterTabs";

const TABS = ["ALL", "PENDING", "ACCEPTED", "PAID", "COMPLETED", "CLOSED"] as const;

function matchesTab(booking: Booking, tab: string) {
  if (tab === "ALL") return true;
  if (tab === "CLOSED") return booking.status === "REJECTED" || booking.status === "CANCELLED";
  return booking.status === tab;
}

const BOOKING_EXPORT_COLUMNS: CsvColumn<Booking>[] = [
  { header: "Booking ref", value: (booking) => booking.ref },
  { header: "Booking ID", value: (booking) => booking.id },
  { header: "Service", value: (booking) => booking.serviceTitle },
  { header: "Provider", value: (booking) => booking.providerName },
  { header: "Scheduled at", value: (booking) => formatCsvDate(booking.scheduledAt) },
  { header: "Duration (minutes)", value: (booking) => booking.duration },
  { header: "Address", value: (booking) => booking.address },
  { header: "Notes", value: (booking) => booking.notes },
  { header: "Amount (BDT)", value: (booking) => booking.amount },
  { header: "Status", value: (booking) => booking.status },
  { header: "Created at", value: (booking) => formatCsvDate(booking.createdAt) },
];

export function CustomerBookings() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [tab, setTab] = useState<string>("ALL");

  const bookings = useMemo(() => {
    if (!db || !user) return [];
    const mine = db.bookings.filter((b) => b.customerId === user.id);
    const rank = (status: string) => (["PENDING", "ACCEPTED", "PAID"].includes(status) ? 0 : 1);
    return mine.sort((a, b) => {
      const rankDiff = rank(a.status) - rank(b.status);
      if (rankDiff !== 0) return rankDiff;
      const timeDiff = new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
      return rank(a.status) === 0 ? timeDiff : -timeDiff;
    });
  }, [db, user]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: bookings.length };
    TABS.slice(1).forEach((value) => {
      map[value] = bookings.filter((b) => matchesTab(b, value)).length;
    });
    return map;
  }, [bookings]);

  const visible = useMemo(() => bookings.filter((b) => matchesTab(b, tab)), [bookings, tab]);

  if (error && !db) {
    return <ErrorState message={error} onRetry={retry} />;
  }

  if (!ready || !db || !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-9 w-full max-w-xl rounded-full" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Skeleton className="h-36 w-full rounded-xl sm:h-24 sm:w-32" />
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-10 w-28" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const categorySlug = (categoryId: string) => db.categories.find((c) => c.id === categoryId)?.slug;
  const now = Date.now();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer workspace"
        title="My bookings"
        description="Every request, accepted job and completed visit — with the next step for each one."
        actions={
          <>
            <ExportButton
              filename="availcore-my-bookings"
              rows={bookings}
              columns={BOOKING_EXPORT_COLUMNS}
              label="Export bookings"
            />
            <Link href="/services" className={buttonStyles()}>
              <Plus className="size-4" aria-hidden />
              Book a service
            </Link>
          </>
        }
      />

      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings yet"
          description="Find a vetted professional, pick a time that suits you and send a request. It only takes a minute and costs nothing until the provider accepts."
          action={
            <Link href="/services" className={buttonStyles({ size: "lg" })}>
              <Search className="size-4" aria-hidden />
              Browse services
            </Link>
          }
        />
      ) : (
        <>
          <FilterTabs
            ariaLabel="Filter bookings by status"
            value={tab}
            onChange={setTab}
            tabs={TABS.map((value) => ({
              value,
              label: value === "ALL" ? "All" : value === "CLOSED" ? "Closed" : value.charAt(0) + value.slice(1).toLowerCase(),
              count: counts[value] ?? 0,
            }))}
          />

          {visible.length === 0 ? (
            <EmptyState
              icon={CalendarX}
              title="Nothing in this view"
              description={
                tab === "CLOSED"
                  ? "Cancelled and declined bookings will appear here once there are any."
                  : `You don't have any ${tab.toLowerCase()} bookings right now. Try another status filter.`
              }
              action={
                <Button variant="outline" onClick={() => setTab("ALL")}>
                  Show all bookings
                </Button>
              }
              className="py-10"
            />
          ) : (
            <ul className="space-y-4">
              {visible.map((booking) => {
                const upcoming = new Date(booking.scheduledAt).getTime() > now - 3 * 3600000;
                return (
                  <li key={booking.id} className="surface-card overflow-hidden transition hover:border-brand/25">
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-24 sm:w-32">
                        <ServiceImage
                          src={booking.serviceImage}
                          alt={booking.serviceTitle}
                          fallbackSlug={categorySlug(booking.categoryId)}
                          className="size-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[0.6875rem] font-semibold tracking-wider text-subtle">
                            {booking.ref}
                          </span>
                          <StatusBadge status={booking.status} />
                          {booking.status === "ACCEPTED" ? (
                            <span className="rounded-full bg-warning-soft px-2 py-1 text-[0.625rem] font-bold leading-none text-warning">
                              Payment needed
                            </span>
                          ) : null}
                          {booking.status === "PAID" && upcoming ? (
                            <span className="rounded-full bg-success-soft px-2 py-1 text-[0.625rem] font-bold leading-none text-success">
                              Slot locked
                            </span>
                          ) : null}
                        </div>
                        <h2 className="mt-1.5 text-[1.0625rem] font-bold leading-snug text-ink">
                          {booking.serviceTitle}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-muted">with {booking.providerName}</p>
                        <div className="mt-3 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-3.5 shrink-0 text-subtle" aria-hidden />
                            {formatDate(booking.scheduledAt, { weekday: true, year: true })}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="size-3.5 shrink-0 text-subtle" aria-hidden />
                            {formatTime(booking.scheduledAt)} · {formatDuration(booking.duration)}
                          </span>
                          <span className="inline-flex items-start gap-1.5 sm:col-span-2">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-hidden />
                            <span className="line-clamp-1">{booking.address}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col gap-3 border-t border-line pt-4 sm:w-44 sm:border-0 sm:border-l sm:pl-5 sm:pt-0">
                        <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-end sm:gap-0.5">
                          <span className="text-[0.6875rem] font-medium text-subtle">Total</span>
                          <span className="nums text-lg font-bold text-ink">{formatMoney(booking.amount)}</span>
                        </div>
                        <div className="flex flex-col gap-2">
                          {booking.status === "ACCEPTED" ? (
                            <Link
                              href={`/dashboard/customer/payment/checkout/${booking.id}`}
                              className={buttonStyles({ size: "sm", className: "h-10 w-full" })}
                            >
                              <CreditCard className="size-3.5" aria-hidden />
                              Pay now
                            </Link>
                          ) : null}
                          <Link
                            href={`/dashboard/customer/bookings/${booking.id}`}
                            className={buttonStyles({
                              variant: booking.status === "ACCEPTED" ? "outline" : "primary",
                              size: "sm",
                              className: "h-10 w-full",
                            })}
                          >
                            View details
                            <ArrowRight className="size-3.5" aria-hidden />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
