"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  CircleSlash,
  CircleX,
  Clock3,
  Inbox,
  MapPin,
  MessageSquareText,
  Phone,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { acceptBooking, bookingEnd, completeBooking, findOverlap, rejectBooking } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate, formatDuration, formatMoney, formatTime } from "@/lib/format";
import type { Booking } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterTabs } from "@/components/dashboard/FilterTabs";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

const TABS = [
  { value: "requests", label: "Requests" },
  { value: "upcoming", label: "Upcoming & active" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Closed" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function matchesTab(booking: Booking, tab: TabValue) {
  switch (tab) {
    case "requests":
      return booking.status === "PENDING";
    case "upcoming":
      return booking.status === "ACCEPTED" || booking.status === "PAID";
    case "completed":
      return booking.status === "COMPLETED";
    case "closed":
      return booking.status === "REJECTED" || booking.status === "CANCELLED";
  }
}

function sortBookings(bookings: Booking[], tab: TabValue) {
  const time = (b: Booking) => new Date(b.scheduledAt).getTime();
  if (tab === "completed" || tab === "closed") {
    return [...bookings].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }
  return [...bookings].sort((a, b) => time(a) - time(b));
}

const BOOKING_EXPORT_COLUMNS: CsvColumn<Booking>[] = [
  { header: "Booking ref", value: (booking) => booking.ref },
  { header: "Booking ID", value: (booking) => booking.id },
  { header: "Service", value: (booking) => booking.serviceTitle },
  { header: "Customer", value: (booking) => booking.customerName },
  { header: "Customer phone", value: (booking) => booking.customerPhone },
  { header: "Scheduled at", value: (booking) => formatCsvDate(booking.scheduledAt) },
  { header: "Duration (minutes)", value: (booking) => booking.duration },
  { header: "Address", value: (booking) => booking.address },
  { header: "Notes", value: (booking) => booking.notes },
  { header: "Amount (BDT)", value: (booking) => booking.amount },
  { header: "Status", value: (booking) => booking.status },
  { header: "Created at", value: (booking) => formatCsvDate(booking.createdAt) },
];

export function ProviderBookings() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [tab, setTab] = useState<TabValue>("requests");
  const [actionId, setActionId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<Booking | null>(null);
  const [declineNote, setDeclineNote] = useState("");
  const [declineError, setDeclineError] = useState("");
  const [declineBusy, setDeclineBusy] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null);
  const [completeBusy, setCompleteBusy] = useState(false);

  const mine = useMemo(() => {
    if (!db || !user) return [];
    return db.bookings.filter((b) => b.providerId === user.id);
  }, [db, user]);

  const counts = useMemo(() => {
    const map = {} as Record<TabValue, number>;
    TABS.forEach((item) => {
      map[item.value] = mine.filter((b) => matchesTab(b, item.value)).length;
    });
    return map;
  }, [mine]);

  const visible = useMemo(
    () => sortBookings(mine.filter((b) => matchesTab(b, tab)), tab),
    [mine, tab],
  );

  const stats = useMemo(() => {
    const pending = mine.filter((b) => b.status === "PENDING");
    const paid = mine.filter((b) => b.status === "PAID");
    const completed = mine.filter((b) => b.status === "COMPLETED");
    const awaiting = mine.filter((b) => b.status === "ACCEPTED");
    return {
      pendingCount: pending.length,
      pendingTotal: pending.reduce((sum, b) => sum + b.amount, 0),
      paidCount: paid.length,
      paidTotal: paid.reduce((sum, b) => sum + b.amount, 0),
      awaitingCount: awaiting.length,
      completedCount: completed.length,
    };
  }, [mine]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-60" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className="h-9 w-full max-w-xl rounded-full" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const categorySlug = (categoryId: string) => db.categories.find((c) => c.id === categoryId)?.slug;

  const openDecline = (booking: Booking) => {
    setDeclineTarget(booking);
    setDeclineNote("");
    setDeclineError("");
  };

  const closeDecline = () => {
    if (declineBusy) return;
    setDeclineTarget(null);
    setDeclineNote("");
    setDeclineError("");
  };

  const submitDecline = () => {
    if (!declineTarget) return;
    const note = declineNote.trim();
    if (note.length < 5) {
      setDeclineError("Add a short note (at least 5 characters) so the customer knows why.");
      return;
    }
    setDeclineBusy(true);
    try {
      rejectBooking(declineTarget.id, user.id, note);
      toast.success("Request declined.", {
        description: `${declineTarget.customerName} will see your note on booking ${declineTarget.ref}.`,
      });
      setDeclineTarget(null);
      setDeclineNote("");
      setDeclineError("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't decline this request. Try again.";
      setDeclineError(message);
      toast.error(message);
    } finally {
      setDeclineBusy(false);
    }
  };

  const handleAccept = (booking: Booking) => {
    setActionId(booking.id);
    try {
      acceptBooking(booking.id, user.id);
      toast.success("Booking accepted.", {
        description: `${booking.customerName} can now pay ${formatMoney(booking.amount)} to confirm the visit.`,
      });
      setTab("upcoming");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't accept this booking. Try again.");
    } finally {
      setActionId(null);
    }
  };

  const confirmComplete = () => {
    if (!completeTarget) return;
    setCompleteBusy(true);
    try {
      completeBooking(completeTarget.id, user.id);
      toast.success("Job marked complete.", {
        description: `${formatMoney(completeTarget.amount)} for ${completeTarget.ref} is now recorded as earned.`,
      });
      setCompleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't mark this job complete. Try again.");
      setCompleteTarget(null);
    } finally {
      setCompleteBusy(false);
    }
  };

  const now = Date.now();
  const attention = stats.pendingCount + stats.awaitingCount;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Provider workspace"
        title="Bookings"
        description="Answer new requests, keep an eye on paid visits and mark jobs complete after the work is done. Overlapping jobs can't be accepted."
        actions={
          <ExportButton
            filename="availcore-provider-bookings"
            rows={mine}
            columns={BOOKING_EXPORT_COLUMNS}
            label="Export bookings"
          />
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Needs an answer"
          value={String(stats.pendingCount)}
          icon={Inbox}
          tone={stats.pendingCount ? "warning" : "neutral"}
          hint={stats.pendingCount ? `${formatMoney(stats.pendingTotal)} in new requests` : "No new requests right now"}
        />
        <StatCard
          label="Ready to complete"
          value={String(stats.paidCount)}
          icon={CircleCheck}
          tone="brand"
          hint={stats.paidCount ? `${formatMoney(stats.paidTotal)} already paid by customers` : "Paid jobs will appear here"}
        />
        <StatCard
          label="Awaiting payment"
          value={String(stats.awaitingCount)}
          icon={Clock3}
          tone={stats.awaitingCount ? "warning" : "neutral"}
          hint="Accepted — customer hasn't paid yet"
        />
        <StatCard
          label="Completed jobs"
          value={String(stats.completedCount)}
          icon={BadgeCheck}
          tone="success"
          hint="Lifetime jobs marked complete"
        />
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings yet"
          description="Once customers book one of your active services, their requests land here for you to accept or decline. Make sure your listings are active and up to date."
        />
      ) : (
        <>
          <FilterTabs
            ariaLabel="Filter bookings"
            value={tab}
            onChange={(value) => setTab(value as TabValue)}
            tabs={TABS.map((item) => ({ value: item.value, label: item.label, count: counts[item.value] }))}
          />

          {attention > 0 && tab !== "requests" && stats.pendingCount > 0 ? (
            <p className="text-xs text-muted">
              You still have {stats.pendingCount} new request{stats.pendingCount === 1 ? "" : "s"} waiting for an answer.{" "}
              <button type="button" onClick={() => setTab("requests")} className="font-bold text-brand hover:underline">
                Review requests
              </button>
            </p>
          ) : null}

          {visible.length === 0 ? (
            <EmptyState
              icon={tab === "requests" ? Inbox : CalendarDays}
              title={
                tab === "requests"
                  ? "No new requests"
                  : tab === "upcoming"
                    ? "Nothing upcoming"
                    : tab === "completed"
                      ? "No completed jobs yet"
                      : "No closed bookings"
              }
              description={
                tab === "requests"
                  ? "When a customer requests one of your services, it lands here with their notes and time slot. You're all caught up."
                  : tab === "upcoming"
                    ? "Accepted and paid visits show up here so you can prepare for the day."
                    : tab === "completed"
                      ? "After you finish a paid job and mark it complete, it will be listed here for your records."
                      : "Declined requests and cancelled bookings will be archived here."
              }
              action={
                counts.requests > 0 && tab !== "requests" ? (
                  <Button variant="outline" onClick={() => setTab("requests")}>
                    Review {counts.requests} pending request{counts.requests === 1 ? "" : "s"}
                  </Button>
                ) : undefined
              }
              className="py-10"
            />
          ) : (
            <ul className="space-y-4">
              {visible.map((booking) => {
                const overlap =
                  booking.status === "PENDING"
                    ? findOverlap(db, user.id, booking.scheduledAt, booking.duration, booking.id)
                    : undefined;
                const canComplete = booking.status === "PAID";
                const showContact = ["ACCEPTED", "PAID", "COMPLETED"].includes(booking.status);
                const start = new Date(booking.scheduledAt).getTime();
                const end = bookingEnd(booking).getTime();
                const finished = end < now;
                const busy = actionId === booking.id;
                return (
                  <li key={booking.id} className="surface-card overflow-hidden">
                    <div className="flex flex-col gap-4 p-4 sm:p-5">
                      {/* Top row */}
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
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
                                Awaiting customer payment
                              </span>
                            ) : null}
                            {booking.status === "PAID" && finished ? (
                              <span className="rounded-full bg-brand-soft px-2 py-1 text-[0.625rem] font-bold leading-none text-brand">
                                Visit time passed — mark complete
                              </span>
                            ) : null}
                          </div>
                          <h2 className="mt-1.5 text-[1.0625rem] font-bold leading-snug text-ink">
                            {booking.serviceTitle}
                          </h2>
                          <div className="mt-2 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
                            <span className="inline-flex items-center gap-1.5">
                              <UserRound className="size-3.5 shrink-0 text-subtle" aria-hidden />
                              {booking.customerName}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarClock className="size-3.5 shrink-0 text-subtle" aria-hidden />
                              {formatDate(booking.scheduledAt, { weekday: true, year: true })} ·{" "}
                              {formatTime(booking.scheduledAt)}–{formatTime(new Date(end))}
                            </span>
                            <span className="inline-flex items-start gap-1.5 sm:col-span-2">
                              <MapPin className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-hidden />
                              <span>{booking.address}</span>
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-baseline justify-between gap-3 border-t border-dashed border-line pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                          <span className="text-[0.6875rem] font-medium text-subtle">Job total</span>
                          <span className="nums text-lg font-bold text-ink">{formatMoney(booking.amount)}</span>
                        </div>
                      </div>

                      {/* Info blocks */}
                      {(booking.notes ||
                        booking.rejectionNote ||
                        showContact ||
                        booking.status === "CANCELLED") && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {booking.notes ? (
                            <div className="rounded-xl border border-line bg-surface-2/50 px-3.5 py-3 text-xs leading-relaxed">
                              <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                                <MessageSquareText className="size-3.5" aria-hidden />
                                Customer notes
                              </p>
                              <p className="mt-1.5 text-ink">{booking.notes}</p>
                            </div>
                          ) : null}

                          {showContact ? (
                            <div className="rounded-xl border border-line bg-surface-2/50 px-3.5 py-3 text-xs leading-relaxed">
                              <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                                <Phone className="size-3.5" aria-hidden />
                                Customer contact
                              </p>
                              <p className="mt-1.5 text-ink">
                                {booking.customerPhone || "No phone on file"}
                              </p>
                              {booking.customerPhone ? (
                                <a
                                  href={`tel:${booking.customerPhone.replace(/[\s()-]/g, "")}`}
                                  className="mt-1 inline-block text-xs font-bold text-brand hover:underline"
                                >
                                  Call {booking.customerName.split(" ")[0]}
                                </a>
                              ) : null}
                            </div>
                          ) : null}

                          {booking.status === "REJECTED" ? (
                            <div className="rounded-xl border border-danger/20 bg-danger-soft/70 px-3.5 py-3 text-xs leading-relaxed sm:col-span-2">
                              <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-danger">
                                <CircleX className="size-3.5" aria-hidden />
                                Declined — your note
                              </p>
                              <p className="mt-1.5 text-ink">
                                {booking.rejectionNote || "No note was recorded."}
                              </p>
                            </div>
                          ) : null}

                          {booking.status === "CANCELLED" ? (
                            <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs leading-relaxed sm:col-span-2">
                              <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted">
                                <CircleSlash className="size-3.5" aria-hidden />
                                Cancelled by customer
                              </p>
                              <p className="mt-1.5 text-muted">
                                {booking.timeline[booking.timeline.length - 1]?.note ??
                                  "This booking is no longer on your schedule."}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      )}

                      {/* Actions */}
                      {booking.status === "PENDING" ? (
                        <div className="flex flex-col gap-3 border-t border-line pt-4">
                          {overlap ? (
                            <div className="flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning">
                              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                              <p>
                                <strong className="font-bold">Time conflict with {overlap.ref}.</strong> This request (
                                {formatTime(booking.scheduledAt)}–{formatTime(new Date(end))}, {formatDuration(booking.duration)})
                                overlaps your booking for {overlap.serviceTitle} ({formatTime(overlap.scheduledAt)}–
                                {formatTime(bookingEnd(overlap))}). You can&apos;t accept overlapping jobs — decline with
                                a note and offer another time.
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs leading-relaxed text-muted">
                              Nothing else is booked at this time. Accepting lets {booking.customerName.split(" ")[0]}{" "}
                              pay {formatMoney(booking.amount)} to confirm — your slot isn&apos;t locked for them until
                              payment clears.
                            </p>
                          )}
                          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
                            <Button
                              variant="outline"
                              className="text-danger hover:border-danger hover:text-danger"
                              onClick={() => openDecline(booking)}
                              disabled={busy}
                            >
                              <CircleX className="size-4" aria-hidden />
                              Decline request
                            </Button>
                            <Button
                              onClick={() => handleAccept(booking)}
                              loading={busy}
                              disabled={Boolean(overlap) || busy}
                              title={overlap ? "Resolve the time conflict first — overlapping jobs can't be accepted." : undefined}
                            >
                              <CircleCheck className="size-4" aria-hidden />
                              {busy ? "Accepting…" : "Accept request"}
                            </Button>
                          </div>
                        </div>
                      ) : null}

                      {booking.status === "ACCEPTED" ? (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning sm:flex-row sm:items-center sm:justify-between">
                          <p>
                            <strong className="font-bold">Waiting on payment.</strong> {booking.customerName} accepted
                            the slot but hasn&apos;t paid yet. You can mark this job complete only after payment is
                            verified.
                          </p>
                          <span className="shrink-0 rounded-full bg-surface/70 px-2.5 py-1 text-[0.625rem] font-bold">
                            Not paid
                          </span>
                        </div>
                      ) : null}

                      {booking.status === "PAID" ? (
                        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="inline-flex items-start gap-2 text-xs leading-relaxed text-success">
                            <Wallet className="mt-0.5 size-4 shrink-0" aria-hidden />
                            <span>
                              <strong className="font-bold">{formatMoney(booking.amount)} paid & secured.</strong>{" "}
                              Mark complete only after the visit is actually finished.
                            </span>
                          </p>
                          <Button
                            onClick={() => setCompleteTarget(booking)}
                            className="shrink-0"
                            disabled={busy}
                          >
                            <BadgeCheck className="size-4" aria-hidden />
                            Mark complete
                          </Button>
                        </div>
                      ) : null}

                      {booking.status === "COMPLETED" ? (
                        <div className="flex items-center gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-3 text-xs leading-relaxed text-success">
                          <BadgeCheck className="size-4.5 shrink-0" aria-hidden />
                          <p>
                            <strong className="font-bold">Completed.</strong> {formatMoney(booking.amount)} was paid by{" "}
                            {booking.customerName} and counts toward your earnings.
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {/* Decline modal */}
      <Modal
        open={Boolean(declineTarget)}
        onClose={closeDecline}
        title="Decline this request?"
        description={
          declineTarget
            ? `Let ${declineTarget.customerName} know why you can't take ${declineTarget.ref}. They'll see your note on the booking and no payment will be taken.`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={closeDecline} disabled={declineBusy}>
              Keep request
            </Button>
            <Button variant="danger" onClick={submitDecline} loading={declineBusy}>
              {declineBusy ? "Declining…" : "Decline request"}
            </Button>
          </>
        }
      >
        {declineTarget ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
              <p className="font-bold text-ink">{declineTarget.serviceTitle}</p>
              <p className="mt-0.5 text-muted">
                {formatDate(declineTarget.scheduledAt, { weekday: true, year: true })} ·{" "}
                {formatTime(declineTarget.scheduledAt)} · {formatMoney(declineTarget.amount)}
              </p>
            </div>
            <Field
              label="Note for the customer"
              htmlFor="decline-note"
              error={declineError}
              hint="Be specific and helpful — for example a scheduling clash or an area you don't cover."
            >
              <Textarea
                id="decline-note"
                rows={4}
                value={declineNote}
                onChange={(event) => {
                  setDeclineNote(event.target.value);
                  if (declineError) setDeclineError("");
                }}
                disabled={declineBusy}
                aria-invalid={Boolean(declineError)}
                placeholder="I'm already booked at this time. I could do the next morning after 11am — feel free to rebook."
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              {["Already booked at this time", "Outside my service area", "Not enough notice for this job"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDeclineNote(`${preset}. I can't take this visit — please pick another time or provider.`);
                      setDeclineError("");
                    }}
                    disabled={declineBusy}
                    className={clsx(
                      "rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-brand/40 hover:text-brand",
                      "disabled:opacity-50",
                    )}
                  >
                    {preset}
                  </button>
                ),
              )}
            </div>
            <p className="text-[0.6875rem] leading-relaxed text-subtle">
              Declining is final — the request moves to Closed and the customer will need to book again.
            </p>
          </div>
        ) : null}
      </Modal>

      {/* Complete confirm */}
      <ConfirmDialog
        open={Boolean(completeTarget)}
        onClose={() => {
          if (!completeBusy) setCompleteTarget(null);
        }}
        onConfirm={confirmComplete}
        title="Mark this job as complete?"
        description="Confirm only after the service has actually been delivered. Completed bookings can't be reopened, and the payment counts toward your earnings."
        confirmLabel={completeBusy ? "Marking complete…" : "Yes, mark complete"}
        cancelLabel="Not yet"
        tone="primary"
        loading={completeBusy}
      >
        {completeTarget ? (
          <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
            <p className="font-bold text-ink">{completeTarget.serviceTitle}</p>
            <p className="mt-0.5 text-muted">
              {completeTarget.ref} · {completeTarget.customerName} ·{" "}
              {formatDate(completeTarget.scheduledAt, { weekday: true, year: true })}
            </p>
            <p className="nums mt-1.5 font-semibold text-ink">{formatMoney(completeTarget.amount)} paid</p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
