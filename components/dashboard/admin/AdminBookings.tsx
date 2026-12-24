"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  CreditCard,
  Eye,
  MapPin,
  Search,
  SearchX,
  UserRound,
  X,
} from "lucide-react";
import { useData } from "@/context/DataContext";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney,
  formatTime,
} from "@/lib/format";
import type { Booking, BookingStatus, Payment, User } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterTabs } from "@/components/dashboard/FilterTabs";
import { BookingTimeline } from "@/components/dashboard/BookingTimeline";

const STATUSES: BookingStatus[] = ["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"];

function labelFor(status: string) {
  if (status === "ALL") return "All";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

type BookingRow = {
  booking: Booking;
  customer: User | undefined;
  provider: User | undefined;
  payment: Payment | undefined;
};

const BOOKING_EXPORT_COLUMNS: CsvColumn<BookingRow>[] = [
  { header: "Booking ref", value: ({ booking }) => booking.ref },
  { header: "Booking ID", value: ({ booking }) => booking.id },
  { header: "Service", value: ({ booking }) => booking.serviceTitle },
  { header: "Customer", value: ({ booking, customer }) => customer?.name ?? booking.customerName },
  { header: "Customer email", value: ({ customer }) => customer?.email ?? "" },
  { header: "Customer phone", value: ({ booking, customer }) => booking.customerPhone || customer?.phone || "" },
  { header: "Provider", value: ({ booking, provider }) => provider?.name ?? booking.providerName },
  { header: "Provider email", value: ({ provider }) => provider?.email ?? "" },
  { header: "Provider business", value: ({ provider }) => provider?.businessName ?? "" },
  { header: "Scheduled at", value: ({ booking }) => formatCsvDate(booking.scheduledAt) },
  { header: "Duration (minutes)", value: ({ booking }) => booking.duration },
  { header: "Address", value: ({ booking }) => booking.address },
  { header: "Amount (BDT)", value: ({ booking }) => booking.amount },
  { header: "Booking status", value: ({ booking }) => booking.status },
  { header: "Payment ref", value: ({ payment }) => payment?.ref ?? "" },
  { header: "Payment status", value: ({ payment }) => payment?.status ?? "" },
  { header: "Created at", value: ({ booking }) => formatCsvDate(booking.createdAt) },
];

export function AdminBookings() {
  const { db, ready, error, retry } = useData();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<string>("ALL");
  const [limit, setLimit] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo<BookingRow[]>(() => {
    if (!db) return [];
    const userMap = new Map(db.users.map((u) => [u.id, u]));
    const paymentMap = new Map(db.payments.map((p) => [p.bookingId, p]));
    return [...db.bookings]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((booking) => ({
        booking,
        customer: userMap.get(booking.customerId),
        provider: userMap.get(booking.providerId),
        payment: paymentMap.get(booking.id),
      }));
  }, [db]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: rows.length };
    STATUSES.forEach((status) => {
      map[status] = rows.filter((row) => row.booking.status === status).length;
    });
    return map;
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter(({ booking, customer, provider, payment }) => {
      if (tab !== "ALL" && booking.status !== tab) return false;
      if (!needle) return true;
      return [
        booking.ref,
        booking.id,
        booking.serviceTitle,
        booking.customerName,
        booking.providerName,
        customer?.email ?? "",
        provider?.email ?? "",
        payment?.ref ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [query, rows, tab]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-full max-w-md rounded-xl" />
        <Skeleton className="h-9 w-full max-w-2xl rounded-full" />
        <div className="surface-card space-y-4 p-5">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const selected = selectedId ? db.bookings.find((b) => b.id === selectedId) : undefined;
  const selectedPayment: Payment | undefined = selected
    ? db.payments.find((p) => p.bookingId === selected.id)
    : undefined;
  const visible = filtered.slice(0, limit);
  const selectedCategory = selected ? db.categories.find((c) => c.id === selected.categoryId) : undefined;
  const filtersActive = query.trim() !== "" || tab !== "ALL";

  const resetPaging = () => setLimit(10);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Bookings"
        description="Every request across the marketplace, from first enquiry to completed visit. Open a booking to inspect its timeline, customer notes and payment record."
        actions={
          <ExportButton
            filename="availcore-bookings"
            rows={filtered}
            columns={BOOKING_EXPORT_COLUMNS}
            label="Export bookings"
          />
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              resetPaging();
            }}
            placeholder="Search ref, service, customer, provider or payment…"
            aria-label="Search bookings"
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                resetPaging();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-subtle transition hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          ) : null}
        </div>
        <Select
          aria-label="Jump to status"
          value={tab}
          onChange={(event) => {
            setTab(event.target.value);
            resetPaging();
          }}
          className="sm:hidden"
        >
          <option value="ALL">All statuses ({counts.ALL})</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {labelFor(status)} ({counts[status] ?? 0})
            </option>
          ))}
        </Select>
        <p className="hidden text-xs text-muted sm:block sm:pl-2" aria-live="polite">
          <strong className="font-semibold text-ink">{filtered.length}</strong> of {rows.length} booking
          {rows.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="hidden sm:block">
        <FilterTabs
          ariaLabel="Filter bookings by status"
          value={tab}
          onChange={(value) => {
            setTab(value);
            resetPaging();
          }}
          tabs={["ALL", ...STATUSES].map((status) => ({
            value: status,
            label: labelFor(status),
            count: counts[status] ?? 0,
          }))}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No bookings match"
          description={
            filtersActive
              ? "Try a different reference, customer or provider, or switch back to all statuses to see every booking."
              : "No bookings have been made yet. New customer requests will appear here in real time."
          }
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setTab("ALL");
                  resetPaging();
                }}
              >
                Clear all filters
              </Button>
            ) : undefined
          }
          className="py-10"
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="surface-card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[64rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                    <th scope="col" className="px-5 py-3.5">Booking</th>
                    <th scope="col" className="px-5 py-3.5">Service</th>
                    <th scope="col" className="px-5 py-3.5">Customer</th>
                    <th scope="col" className="px-5 py-3.5">Provider</th>
                    <th scope="col" className="px-5 py-3.5">Scheduled</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Amount</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map(({ booking }) => (
                    <tr key={booking.id} className="transition hover:bg-surface-2/40">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-bold text-ink">{booking.ref}</p>
                        <p className="mt-0.5 text-[0.6875rem] text-subtle">
                          req. {formatDate(booking.createdAt, { year: true })}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="max-w-[13rem] truncate font-semibold text-ink">{booking.serviceTitle}</p>
                        <p className="mt-0.5 font-mono text-[0.625rem] text-subtle">{booking.id}</p>
                      </td>
                      <td className="px-5 py-4 text-[0.8125rem] text-ink">{booking.customerName}</td>
                      <td className="px-5 py-4 text-[0.8125rem] text-muted">{booking.providerName}</td>
                      <td className="px-5 py-4">
                        <p className="text-[0.8125rem] font-medium text-ink">
                          {formatDate(booking.scheduledAt, { weekday: true })}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{formatTime(booking.scheduledAt)}</p>
                      </td>
                      <td className="nums px-5 py-4 text-right font-bold text-ink">{formatMoney(booking.amount)}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button variant="outline" size="sm" className="h-9 px-3" onClick={() => setSelectedId(booking.id)}>
                          <Eye className="size-3.5" aria-hidden />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / tablet cards */}
          <ul className="space-y-3.5 lg:hidden">
            {visible.map(({ booking, payment }) => (
              <li key={booking.id} className="surface-card p-4">
                <div className="flex items-start gap-3.5">
                  <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <ServiceImage
                      src={booking.serviceImage}
                      alt=""
                      fallbackSlug={db.categories.find((c) => c.id === booking.categoryId)?.slug}
                      className="size-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[0.625rem] font-semibold tracking-wider text-subtle">
                        {booking.ref}
                      </span>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-ink">{booking.serviceTitle}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {booking.customerName} → {booking.providerName}
                    </p>
                  </div>
                </div>
                <dl className="mt-3.5 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-3.5 text-xs">
                  <div>
                    <dt className="text-subtle">Scheduled</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {formatDate(booking.scheduledAt, { weekday: true, year: true })}
                    </dd>
                    <dd className="text-muted">{formatTime(booking.scheduledAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Amount</dt>
                    <dd className="nums mt-0.5 text-base font-bold text-ink">{formatMoney(booking.amount)}</dd>
                    <dd className="text-muted">{payment?.ref ?? "No payment record"}</dd>
                  </div>
                </dl>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3.5 h-10 w-full"
                  onClick={() => setSelectedId(booking.id)}
                >
                  <Eye className="size-3.5" aria-hidden />
                  View booking details
                </Button>
              </li>
            ))}
          </ul>

          {visible.length < filtered.length ? (
            <div className="flex flex-col items-center gap-2 pt-1">
              <Button variant="outline" onClick={() => setLimit((current) => current + 10)}>
                Show 10 more bookings
              </Button>
              <p className="text-xs text-muted">
                Showing {visible.length} of {filtered.length}
              </p>
            </div>
          ) : filtered.length > 10 ? (
            <p className="text-center text-xs text-muted">
              Showing all {filtered.length} matching booking{filtered.length === 1 ? "" : "s"}.
            </p>
          ) : null}
        </>
      )}

      {/* Detail modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Booking ${selected.ref}` : "Booking details"}
        description={
          selected
            ? `${selected.serviceTitle} · requested ${formatDate(selected.createdAt, { year: true })}`
            : undefined
        }
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelectedId(null)}>
            Close
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-surface-2/50 p-4 sm:flex-row">
              <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-24 sm:w-36">
                <ServiceImage
                  src={selected.serviceImage}
                  alt={selected.serviceTitle}
                  fallbackSlug={selectedCategory?.slug}
                  className="size-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[0.6875rem] font-semibold tracking-wider text-subtle">
                    {selected.id}
                  </span>
                  <StatusBadge status={selected.status} />
                  {selectedPayment?.refundState === "REQUESTED" ? (
                    <span className="rounded-full bg-warning-soft px-2 py-1 text-[0.625rem] font-bold leading-none text-warning">
                      Refund requested
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-1.5 text-base font-bold leading-snug text-ink">{selected.serviceTitle}</h3>
                <p className="text-xs text-muted">with {selected.providerName}</p>
                <div className="mt-2.5 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
                  <span className="inline-flex items-center gap-1.5">
                    <UserRound className="size-3.5 shrink-0 text-subtle" aria-hidden />
                    {selected.customerName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5 shrink-0 text-subtle" aria-hidden />
                    {formatDate(selected.scheduledAt, { weekday: true, year: true })} ·{" "}
                    {formatTime(selected.scheduledAt)} · {formatDuration(selected.duration)}
                  </span>
                  <span className="inline-flex items-start gap-1.5 sm:col-span-2">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-hidden />
                    {selected.address}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line p-4">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">Payment</p>
                <p className="nums mt-1.5 font-display text-2xl font-bold leading-none text-ink">
                  {formatMoney(selected.amount)}
                </p>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Payment ref</dt>
                    <dd className="font-mono font-semibold text-ink">{selectedPayment?.ref ?? "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Status</dt>
                    <dd>{selectedPayment ? <StatusBadge status={selectedPayment.status} /> : <span className="text-muted">None</span>}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Method</dt>
                    <dd className="font-semibold text-ink">
                      {selectedPayment && selectedPayment.method !== "-" ? selectedPayment.method : "Not paid yet"}
                    </dd>
                  </div>
                  {selectedPayment?.paidAt ? (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Paid on</dt>
                      <dd className="text-right font-semibold text-ink">{formatDateTime(selectedPayment.paidAt)}</dd>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Refund</dt>
                    <dd className="font-semibold text-ink">
                      {selectedPayment?.refundState === "REQUESTED"
                        ? "Requested"
                        : selectedPayment?.refundState === "REFUNDED"
                          ? `Refunded${selectedPayment.refundedAt ? ` ${formatDate(selectedPayment.refundedAt, { year: true })}` : ""}`
                          : "Not applicable"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-line p-4">
                <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                  <CreditCard className="size-3.5" aria-hidden />
                  Parties & notes
                </p>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div>
                    <dt className="text-muted">Customer</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{selected.customerName}</dd>
                    <dd className="text-muted">{selected.customerPhone || "No phone on file"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Provider</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{selected.providerName}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Customer notes</dt>
                    <dd className="mt-0.5 leading-relaxed text-ink">
                      {selected.notes || <span className="text-muted">No special notes added.</span>}
                    </dd>
                  </div>
                  {selected.rejectionNote ? (
                    <div>
                      <dt className="text-danger">Decline note</dt>
                      <dd className="mt-0.5 leading-relaxed text-ink">{selected.rejectionNote}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            </div>

            <div className="rounded-2xl border border-line p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-brand" aria-hidden />
                <h3 className="text-sm font-bold text-ink">Timeline</h3>
              </div>
              <div className="mt-4">
                <BookingTimeline events={selected.timeline} />
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
