"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock3,
  Eye,
  EyeOff,
  MapPin,
  PencilLine,
  Plus,
  Power,
  PowerOff,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { deleteService, updateService } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service, ServiceStatus } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

function toInput(service: Service, status: ServiceStatus) {
  return {
    title: service.title,
    categoryId: service.categoryId,
    description: service.description,
    price: service.price,
    duration: service.duration,
    areas: service.areas,
    image: service.image,
    highlights: service.highlights,
    status,
  };
}

export function ProviderServices() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [statusTarget, setStatusTarget] = useState<{ service: Service; next: ServiceStatus } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const services = useMemo(() => {
    if (!db || !user) return [];
    return db.services
      .filter((s) => s.providerId === user.id)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [db, user]);

  const stats = useMemo(() => {
    if (!db || !user) return null;
    const bookings = db.bookings.filter((b) => b.providerId === user.id);
    const active = services.filter((s) => s.status === "ACTIVE").length;
    const open = bookings.filter((b) => ["PENDING", "ACCEPTED", "PAID"].includes(b.status)).length;
    return { active, inactive: services.length - active, open };
  }, [db, services, user]);

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user || !stats) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const categoryOf = (id: string) => db.categories.find((c) => c.id === id);
  const bookingCount = (serviceId: string) => db.bookings.filter((b) => b.serviceId === serviceId).length;

  const serviceExportColumns: CsvColumn<Service>[] = [
    { header: "Service title", value: (service) => service.title },
    { header: "Service ID", value: (service) => service.id },
    { header: "Category", value: (service) => categoryOf(service.categoryId)?.name ?? "" },
    { header: "Price (BDT)", value: (service) => service.price },
    { header: "Duration (minutes)", value: (service) => service.duration },
    { header: "Status", value: (service) => service.status },
    { header: "Areas", value: (service) => service.areas.join("; ") },
    { header: "Total bookings", value: (service) => bookingCount(service.id) },
    { header: "Updated at", value: (service) => formatCsvDate(service.updatedAt) },
  ];

  const confirmStatus = () => {
    if (!statusTarget) return;
    setBusyId(statusTarget.service.id);
    try {
      updateService(statusTarget.service.id, user.id, toInput(statusTarget.service, statusTarget.next));
      toast.success(
        statusTarget.next === "ACTIVE" ? "Service is live again." : "Service deactivated.",
        {
          description:
            statusTarget.next === "ACTIVE"
              ? `${statusTarget.service.title} is visible to customers and can be booked.`
              : `${statusTarget.service.title} is hidden from search and can't be booked until you reactivate it.`,
        },
      );
      setStatusTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update this service. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      deleteService(deleteTarget.id, user.id);
      toast.success("Service deleted.", { description: `${deleteTarget.title} has been removed from your listing.` });
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Couldn't delete this service", {
        description: err instanceof Error ? err.message : "Try again in a moment.",
      });
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Provider workspace"
        title="My services"
        description="What customers see when they browse AvailCore. Keep prices, durations and areas up to date — deactivated services stay here but are hidden from the public catalogue."
        actions={
          <>
            <ExportButton
              filename="availcore-provider-services"
              rows={services}
              columns={serviceExportColumns}
              label="Export services"
            />
            <Link href="/dashboard/provider/services/new" className={buttonStyles()}>
              <Plus className="size-4" aria-hidden />
              Add a service
            </Link>
          </>
        }
      />

      {services.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-3">
          <StatCard label="Total services" value={String(services.length)} icon={Wrench} tone="brand" hint="Across all categories" />
          <StatCard
            label="Live & bookable"
            value={String(stats.active)}
            icon={Eye}
            tone="success"
            hint={stats.active ? "Visible in search and category pages" : "No services are visible right now"}
          />
          <StatCard
            label="Open bookings"
            value={String(stats.open)}
            icon={Clock3}
            tone={stats.open ? "warning" : "neutral"}
            hint="Pending, accepted or paid jobs in progress"
          />
        </div>
      ) : null}

      {services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="You haven't listed a service yet"
          description="Create your first listing with a clear title, upfront price and the areas you cover. Customers can book as soon as it's active."
          action={
            <Link href="/dashboard/provider/services/new" className={buttonStyles({ size: "lg" })}>
              <Plus className="size-4" aria-hidden />
              Create your first service
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {services.map((service) => {
            const category = categoryOf(service.categoryId);
            const bookings = db.bookings.filter((b) => b.serviceId === service.id);
            const completed = bookings.filter((b) => b.status === "COMPLETED").length;
            const open = bookings.filter((b) => ["PENDING", "ACCEPTED", "PAID"].includes(b.status)).length;
            const active = service.status === "ACTIVE";
            return (
              <article key={service.id} className="surface-card flex flex-col overflow-hidden">
                <div className="relative aspect-[16/8] w-full overflow-hidden bg-surface-2">
                  <ServiceImage
                    src={service.image}
                    alt={service.title}
                    fallbackSlug={category?.slug}
                    className="size-full"
                  />
                  <div className="absolute left-3 top-3">
                    <StatusBadge status={service.status} />
                  </div>
                  <div className="absolute bottom-3 right-3 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-bold text-ink shadow-sm backdrop-blur">
                    <span className="nums">{formatMoney(service.price)}</span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                    {category ? <CategoryIcon slug={category.slug} className="size-3.5 text-brand" /> : null}
                    {category?.name ?? "Uncategorised"}
                  </div>
                  <h2 className="mt-1.5 text-[1.0625rem] font-bold leading-snug text-ink">{service.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted">{service.description}</p>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="size-3.5 text-subtle" aria-hidden />
                      {formatDuration(service.duration)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-subtle" aria-hidden />
                      {service.areas.length > 2
                        ? `${service.areas.slice(0, 2).join(", ")} +${service.areas.length - 2}`
                        : service.areas.join(", ")}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-2/60 px-3 py-2.5 text-center">
                    <div>
                      <p className="nums text-sm font-bold text-ink">{bookings.length}</p>
                      <p className="mt-0.5 text-[0.625rem] font-medium text-subtle">Bookings</p>
                    </div>
                    <div className="border-x border-line">
                      <p className="nums text-sm font-bold text-ink">{completed}</p>
                      <p className="mt-0.5 text-[0.625rem] font-medium text-subtle">Completed</p>
                    </div>
                    <div>
                      <p className="nums text-sm font-bold text-ink">{open}</p>
                      <p className="mt-0.5 text-[0.625rem] font-medium text-subtle">Open</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    <Link
                      href={`/dashboard/provider/services/${service.id}`}
                      className={buttonStyles({ variant: "outline", size: "sm", className: "h-9 px-3" })}
                    >
                      <PencilLine className="size-3.5" aria-hidden />
                      Edit
                    </Link>
                    <Button
                      variant={active ? "secondary" : "primary"}
                      size="sm"
                      className="h-9 px-3"
                      onClick={() => setStatusTarget({ service, next: active ? "INACTIVE" : "ACTIVE" })}
                    >
                      {active ? <PowerOff className="size-3.5" aria-hidden /> : <Power className="size-3.5" aria-hidden />}
                      {active ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto h-9 px-2.5 text-danger hover:bg-danger-soft hover:text-danger"
                      onClick={() => setDeleteTarget(service)}
                      aria-label={`Delete ${service.title}`}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      Delete
                    </Button>
                    {active ? (
                      <Link
                        href={`/services/${service.id}`}
                        className="inline-flex w-full items-center gap-1.5 pt-1 text-xs font-semibold text-brand hover:text-brand-strong"
                      >
                        <Eye className="size-3.5" aria-hidden />
                        View public page
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => {
          if (!busyId) setStatusTarget(null);
        }}
        onConfirm={confirmStatus}
        title={
          statusTarget?.next === "INACTIVE" ? "Deactivate this service?" : "Reactivate this service?"
        }
        description={
          statusTarget?.next === "INACTIVE"
            ? "Customers won't be able to find or book it while it's inactive. Existing bookings are not affected, and you can reactivate it any time."
            : "The service becomes visible in search and on its category page again, and customers can book it right away."
        }
        confirmLabel={
          busyId
            ? "Saving…"
            : statusTarget?.next === "INACTIVE"
              ? "Deactivate service"
              : "Activate service"
        }
        cancelLabel="Keep it as is"
        tone={statusTarget?.next === "INACTIVE" ? "danger" : "primary"}
        loading={Boolean(busyId)}
      >
        {statusTarget ? (
          <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
            <p className="font-bold text-ink">{statusTarget.service.title}</p>
            <p className="mt-0.5 text-muted">
              {formatMoney(statusTarget.service.price)} · {formatDuration(statusTarget.service.duration)}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!busyId) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Delete this service permanently?"
        description="This removes the listing from your profile for good. Services with pending, accepted or paid bookings can't be deleted until those jobs are closed."
        confirmLabel={busyId ? "Deleting…" : "Delete service"}
        cancelLabel="Keep service"
        tone="danger"
        loading={Boolean(busyId)}
      >
        {deleteTarget ? (
          <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
            <p className="font-bold text-ink">{deleteTarget.title}</p>
            <p className="mt-0.5 text-muted">
              {formatMoney(deleteTarget.price)} · {formatDuration(deleteTarget.duration)}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
