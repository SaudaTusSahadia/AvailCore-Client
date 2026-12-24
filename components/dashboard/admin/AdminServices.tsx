"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock3,
  ExternalLink,
  Eye,
  EyeOff,
  FilterX,
  Power,
  PowerOff,
  Search,
  SearchX,
  ShieldAlert,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { adminSetServiceStatus } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service, ServiceStatus, User } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

type StatusFilter = "ALL" | ServiceStatus;

type ServiceRow = { service: Service; provider: User | undefined };

export function AdminServices() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [target, setTarget] = useState<{ service: Service; next: ServiceStatus } | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo<ServiceRow[]>(() => {
    if (!db) return [];
    const userMap = new Map(db.users.map((u) => [u.id, u]));
    return [...db.services]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((service) => ({ service, provider: userMap.get(service.providerId) }));
  }, [db]);

  const stats = useMemo(() => {
    const total = rows.length;
    const active = rows.filter((r) => r.service.status === "ACTIVE").length;
    const inactive = total - active;
    const openBookings = db
      ? db.bookings.filter((b) => ["PENDING", "ACCEPTED", "PAID"].includes(b.status)).length
      : 0;
    return { total, active, inactive, openBookings };
  }, [db, rows]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const categoryMap = new Map((db?.categories ?? []).map((c) => [c.id, c.name]));
    return rows.filter(({ service, provider }) => {
      if (statusFilter !== "ALL" && service.status !== statusFilter) return false;
      if (categoryFilter !== "ALL" && service.categoryId !== categoryFilter) return false;
      if (!needle) return true;
      return [
        service.title,
        service.id,
        provider?.businessName ?? "",
        provider?.name ?? "",
        categoryMap.get(service.categoryId) ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [categoryFilter, db, query, rows, statusFilter]);

  const filtersActive = query.trim() !== "" || statusFilter !== "ALL" || categoryFilter !== "ALL";

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="surface-card space-y-4 p-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-12 w-20 rounded-lg" />
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-9 w-28" />
              <Skeleton className="h-9 w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const readOnly = Boolean(user.readOnly);
  const categoryMap = new Map(db.categories.map((c) => [c.id, c]));
  const bookingCount = (serviceId: string) => {
    const list = db.bookings.filter((b) => b.serviceId === serviceId);
    const open = list.filter((b) => ["PENDING", "ACCEPTED", "PAID"].includes(b.status)).length;
    return { total: list.length, open };
  };

  const serviceExportColumns: CsvColumn<ServiceRow>[] = [
    { header: "Service title", value: ({ service }) => service.title },
    { header: "Service ID", value: ({ service }) => service.id },
    { header: "Category", value: ({ service }) => categoryMap.get(service.categoryId)?.name ?? "" },
    { header: "Provider", value: ({ service, provider }) => provider?.name ?? "" },
    { header: "Provider business", value: ({ provider }) => provider?.businessName ?? "" },
    { header: "Price (BDT)", value: ({ service }) => service.price },
    { header: "Duration (minutes)", value: ({ service }) => service.duration },
    { header: "Status", value: ({ service }) => service.status },
    { header: "Areas", value: ({ service }) => service.areas.join("; ") },
    { header: "Total bookings", value: ({ service }) => bookingCount(service.id).total },
    { header: "Open bookings", value: ({ service }) => bookingCount(service.id).open },
    { header: "Created at", value: ({ service }) => formatCsvDate(service.createdAt) },
    { header: "Updated at", value: ({ service }) => formatCsvDate(service.updatedAt) },
  ];

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
  };

  const confirmStatus = () => {
    if (!target) return;
    setBusy(true);
    try {
      adminSetServiceStatus(user.id, target.service.id, target.next);
      toast.success(target.next === "ACTIVE" ? "Service activated." : "Service deactivated.", {
        description:
          target.next === "ACTIVE"
            ? `${target.service.title} is visible in the public catalogue and can be booked again.`
            : `${target.service.title} is hidden from customers. Existing bookings are unaffected.`,
      });
      setTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update this service. Try again.");
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Services"
        description="Every listing across all providers. Activate a service to make it bookable, or deactivate it to hide it from customers without deleting anything."
        actions={
          <>
            <ExportButton
              filename="availcore-services"
              rows={filtered}
              columns={serviceExportColumns}
              label="Export services"
            />
            {readOnly ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning-soft px-3 py-1.5 text-[0.6875rem] font-semibold text-warning">
                <ShieldAlert className="size-3.5" aria-hidden />
                Read-only demo session
              </span>
            ) : null}
          </>
        }
      />

      {readOnly ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <p className="text-[0.8125rem] leading-relaxed">
            <strong className="font-bold">Read-only demo admin.</strong> Activate and deactivate controls are disabled in
            this session. Sign in with the full-access admin account (admin@availcore.com) to change the catalogue.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total services" value={String(stats.total)} icon={Wrench} tone="brand" hint={`${db.categories.length} categories`} />
        <StatCard
          label="Active"
          value={String(stats.active)}
          icon={Eye}
          tone="success"
          hint="Visible in search and category pages"
        />
        <StatCard
          label="Inactive"
          value={String(stats.inactive)}
          icon={EyeOff}
          tone={stats.inactive ? "warning" : "neutral"}
          hint="Hidden from customers"
        />
        <StatCard
          label="Open bookings"
          value={String(stats.openBookings)}
          icon={Clock3}
          tone="accent"
          hint="Pending, accepted or paid across all services"
        />
      </div>

      {/* Filters */}
      <div className="surface-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by service, provider or category…"
              aria-label="Search services"
              className="pl-10 pr-10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-subtle transition hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="h-11 sm:w-36"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-11 sm:w-44"
            >
              <option value="ALL">All categories</option>
              {db.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {filtersActive ? (
              <Button variant="ghost" onClick={clearFilters} className="col-span-2 h-11 sm:w-auto">
                <FilterX className="size-4" aria-hidden />
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted" aria-live="polite">
          Showing <strong className="font-semibold text-ink">{filtered.length}</strong> of {rows.length} service
          {rows.length === 1 ? "" : "s"}
          {filtersActive ? " matching your filters" : ""}.
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No services match"
          description="Try a different search term, or clear the status and category filters to see the whole catalogue again."
          action={
            <Button variant="outline" onClick={clearFilters}>
              <FilterX className="size-4" aria-hidden />
              Clear all filters
            </Button>
          }
          className="py-10"
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="surface-card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[58rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                    <th scope="col" className="px-5 py-3.5">Service</th>
                    <th scope="col" className="px-5 py-3.5">Provider</th>
                    <th scope="col" className="px-5 py-3.5">Price &amp; duration</th>
                    <th scope="col" className="px-5 py-3.5">Bookings</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map(({ service, provider }) => {
                    const category = categoryMap.get(service.categoryId);
                    const counts = bookingCount(service.id);
                    const active = service.status === "ACTIVE";
                    const disabled = readOnly || busy;
                    return (
                      <tr key={service.id} className="transition hover:bg-surface-2/40">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                              <ServiceImage
                                src={service.image}
                                alt=""
                                fallbackSlug={category?.slug}
                                className="size-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate font-bold text-ink">
                                {service.title}
                                {active ? (
                                  <Link
                                    href={`/services/${service.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Open public page for ${service.title}`}
                                    className="text-subtle transition hover:text-brand"
                                  >
                                    <ExternalLink className="size-3.5" aria-hidden />
                                  </Link>
                                ) : null}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
                                {category ? <CategoryIcon slug={category.slug} className="size-3.5 text-brand" /> : null}
                                {category?.name ?? "Uncategorised"}
                              </p>
                              <p className="mt-0.5 font-mono text-[0.625rem] text-subtle">{service.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[12rem] truncate text-[0.8125rem] font-semibold text-ink">
                            {provider?.businessName ?? provider?.name ?? "Unknown provider"}
                          </p>
                          <p className="mt-0.5 max-w-[12rem] truncate text-xs text-muted">
                            {provider?.name ?? "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="nums font-bold text-ink">{formatMoney(service.price)}</p>
                          <p className="mt-0.5 text-xs text-muted">{formatDuration(service.duration)}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="nums text-sm font-bold text-ink">{counts.total}</p>
                          <p className="mt-0.5 text-[0.6875rem] text-subtle">
                            {counts.open ? `${counts.open} open now` : "No open bookings"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={service.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Button
                            variant={active ? "danger-soft" : "primary"}
                            size="sm"
                            className="h-9 px-3"
                            disabled={disabled}
                            title={
                              readOnly
                                ? "Read-only demo admin can't change service status."
                                : active
                                  ? "Hide this service from customers"
                                  : "Make this service bookable"
                            }
                            onClick={() =>
                              setTarget({ service, next: active ? "INACTIVE" : "ACTIVE" })
                            }
                          >
                            {active ? (
                              <>
                                <PowerOff className="size-3.5" aria-hidden />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <Power className="size-3.5" aria-hidden />
                                Activate
                              </>
                            )}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / tablet cards */}
          <ul className="grid gap-3.5 sm:grid-cols-2 lg:hidden">
            {filtered.map(({ service, provider }) => {
              const category = categoryMap.get(service.categoryId);
              const counts = bookingCount(service.id);
              const active = service.status === "ACTIVE";
              const disabled = readOnly || busy;
              return (
                <li key={service.id} className="surface-card flex flex-col overflow-hidden">
                  <div className="relative aspect-[16/7] w-full overflow-hidden bg-surface-2">
                    <ServiceImage
                      src={service.image}
                      alt=""
                      fallbackSlug={category?.slug}
                      className="size-full"
                    />
                    <div className="absolute left-3 top-3">
                      <StatusBadge status={service.status} />
                    </div>
                    <div className="absolute bottom-3 right-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-bold text-ink shadow-sm backdrop-blur">
                      <span className="nums">{formatMoney(service.price)}</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                      {category ? <CategoryIcon slug={category.slug} className="size-3.5 text-brand" /> : null}
                      {category?.name ?? "Uncategorised"}
                    </div>
                    <h2 className="mt-1.5 text-[0.9375rem] font-bold leading-snug text-ink">{service.title}</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {provider?.businessName ?? provider?.name ?? "Unknown provider"} ·{" "}
                      {formatDuration(service.duration)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.6875rem] text-muted">
                      <span className="nums">
                        {counts.total} booking{counts.total === 1 ? "" : "s"}
                      </span>
                      {counts.open ? <span className="nums font-semibold text-warning">{counts.open} open</span> : null}
                      <span className="font-mono text-subtle">{service.id}</span>
                    </div>
                    <div className="mt-4 flex gap-2 border-t border-line pt-4">
                      <Button
                        variant={active ? "danger-soft" : "primary"}
                        size="sm"
                        className="h-10 flex-1"
                        disabled={disabled}
                        onClick={() => setTarget({ service, next: active ? "INACTIVE" : "ACTIVE" })}
                      >
                        {active ? (
                          <>
                            <PowerOff className="size-3.5" aria-hidden />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <Power className="size-3.5" aria-hidden />
                            Activate
                          </>
                        )}
                      </Button>
                      {active ? (
                        <Link
                          href={`/services/${service.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[0.8125rem] font-semibold text-ink transition hover:border-brand hover:text-brand"
                        >
                          <ExternalLink className="size-3.5" aria-hidden />
                          View
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
        onConfirm={confirmStatus}
        title={target?.next === "ACTIVE" ? "Activate this service?" : "Deactivate this service?"}
        description={
          target?.next === "ACTIVE"
            ? "It will appear in public search and category pages immediately, and customers can book it."
            : "Customers won't be able to find or book it while it's inactive. Existing bookings stay valid and are not cancelled."
        }
        confirmLabel={
          busy ? "Saving…" : target?.next === "ACTIVE" ? "Activate service" : "Deactivate service"
        }
        cancelLabel="Leave as is"
        tone={target?.next === "INACTIVE" ? "danger" : "primary"}
        loading={busy}
      >
        {target ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
              <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                <ServiceImage
                  src={target.service.image}
                  alt=""
                  fallbackSlug={categoryMap.get(target.service.categoryId)?.slug}
                  className="size-full"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-ink">{target.service.title}</p>
                <p className="mt-0.5 text-muted">
                  {formatMoney(target.service.price)} · {formatDuration(target.service.duration)}
                </p>
              </div>
            </div>
            {target.next === "INACTIVE" ? (
              (() => {
                const counts = bookingCount(target.service.id);
                return counts.open > 0 ? (
                  <p className="rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning">
                    This service has {counts.open} open booking{counts.open === 1 ? "" : "s"}. They remain valid and
                    visible to the customer and provider — only new bookings are blocked.
                  </p>
                ) : null;
              })()
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
