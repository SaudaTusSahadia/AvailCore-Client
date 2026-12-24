"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  CircleCheck,
  CircleSlash,
  FilterX,
  Search,
  SearchX,
  ShieldAlert,
  ShieldCheck,
  UserRoundCog,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { adminSetUserBlocked, adminUpdateUserRole } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate } from "@/lib/format";
import type { Role, User } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/StatCard";

const ROLES: Role[] = ["CUSTOMER", "PROVIDER", "ADMIN"];

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Customer",
  PROVIDER: "Provider",
  ADMIN: "Admin",
};

const ROLE_NOTE: Record<Role, string> = {
  CUSTOMER: "can browse services, book and pay for visits.",
  PROVIDER: "can list services, accept bookings and track earnings.",
  ADMIN: "can manage users, the catalogue, bookings and refunds.",
};

type RoleFilter = "ALL" | Role;
type StatusFilter = "ALL" | "ACTIVE" | "BLOCKED";

const USER_EXPORT_COLUMNS: CsvColumn<User>[] = [
  { header: "User ID", value: (item) => item.id },
  { header: "Name", value: (item) => item.name },
  { header: "Email", value: (item) => item.email },
  { header: "Phone", value: (item) => item.phone },
  { header: "Role", value: (item) => item.role },
  { header: "Status", value: (item) => (item.isBlocked ? "Blocked" : "Active") },
  { header: "Email verified", value: (item) => (item.emailVerified ? "Yes" : "No") },
  { header: "Two-factor enabled", value: (item) => (item.twoFactorEnabled ? "Yes" : "No") },
  { header: "Business name", value: (item) => item.businessName ?? "" },
  { header: "Address", value: (item) => item.address ?? "" },
  { header: "Joined", value: (item) => formatCsvDate(item.createdAt) },
];

export function AdminUsers() {
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [roleTarget, setRoleTarget] = useState<{ target: User; next: Role } | null>(null);
  const [blockTarget, setBlockTarget] = useState<{ target: User; block: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const users = useMemo(() => {
    if (!db) return [];
    return [...db.users].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      customers: users.filter((u) => u.role === "CUSTOMER").length,
      providers: users.filter((u) => u.role === "PROVIDER").length,
      admins: users.filter((u) => u.role === "ADMIN").length,
      blocked: users.filter((u) => u.isBlocked).length,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter !== "ALL" && item.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && item.isBlocked) return false;
      if (statusFilter === "BLOCKED" && !item.isBlocked) return false;
      if (!needle) return true;
      return [item.name, item.email, item.phone, item.businessName ?? "", item.id]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [query, roleFilter, statusFilter, users]);

  const filtersActive = query.trim() !== "" || roleFilter !== "ALL" || statusFilter !== "ALL";

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;

  if (!ready || !db || !user) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-48" />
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
              <Skeleton className="size-10 rounded-full" />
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
  const clearFilters = () => {
    setQuery("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
  };

  const confirmRole = () => {
    if (!roleTarget) return;
    setBusy(true);
    try {
      adminUpdateUserRole(user.id, roleTarget.target.id, roleTarget.next);
      toast.success("Role updated.", {
        description: `${roleTarget.target.name} is now a ${ROLE_LABEL[roleTarget.next].toLowerCase()} and ${ROLE_NOTE[roleTarget.next]}`,
      });
      setRoleTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update this role. Try again.");
      setRoleTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmBlock = () => {
    if (!blockTarget) return;
    setBusy(true);
    try {
      adminSetUserBlocked(user.id, blockTarget.target.id, blockTarget.block);
      toast.success(blockTarget.block ? "Account blocked." : "Account unblocked.", {
        description: blockTarget.block
          ? `${blockTarget.target.name} can no longer sign in or call private APIs.`
          : `${blockTarget.target.name} can sign in and use AvailCore again.`,
      });
      setBlockTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update this account. Try again.");
      setBlockTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Users"
        description="Search every account, change roles and block or unblock access. New sign-ups always start as customers, and admins can't change their own role or block themselves."
        actions={
          <>
            <ExportButton filename="availcore-users" rows={filtered} columns={USER_EXPORT_COLUMNS} label="Export users" />
            <Badge tone={readOnly ? "warning" : "success"} dot>
              {readOnly ? "Read-only demo session" : "Full admin access"}
            </Badge>
          </>
        }
      />

      {readOnly ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3.5 text-warning">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <p className="text-[0.8125rem] leading-relaxed">
            <strong className="font-bold">Read-only demo admin.</strong> Role dropdowns and block buttons are disabled
            here, and the data layer would reject the change anyway. Sign in with the full-access admin account
            (admin@availcore.com) to manage users.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={String(stats.total)}
          icon={Users}
          tone="brand"
          hint={`${stats.customers} customers · ${stats.providers} providers`}
        />
        <StatCard
          label="Admins"
          value={String(stats.admins)}
          icon={UserRoundCog}
          tone="accent"
          hint="Full-access and read-only demo admins"
        />
        <StatCard
          label="Active accounts"
          value={String(stats.total - stats.blocked)}
          icon={ShieldCheck}
          tone="success"
          hint="Able to sign in and use AvailCore"
        />
        <StatCard
          label="Blocked"
          value={String(stats.blocked)}
          icon={Ban}
          tone={stats.blocked ? "warning" : "neutral"}
          hint={stats.blocked ? "Blocked from private APIs and sign-in" : "No blocked accounts"}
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
              placeholder="Search by name, email, phone or account ID…"
              aria-label="Search users"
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
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
              className="h-11 sm:w-40"
            >
              <option value="ALL">All roles</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="h-11 sm:w-40"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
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
          Showing <strong className="font-semibold text-ink">{filtered.length}</strong> of {users.length} user
          {users.length === 1 ? "" : "s"}
          {filtersActive ? " matching your filters" : ""}.
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No users match"
          description="Try a different name, email or account ID, or clear the role and status filters to see everyone again."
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
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-2/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                    <th scope="col" className="px-5 py-3.5">User</th>
                    <th scope="col" className="px-5 py-3.5">Role</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5">Joined</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((item) => {
                    const isSelf = item.id === user.id;
                    const roleDisabled = readOnly || isSelf;
                    return (
                      <tr key={item.id} className="transition hover:bg-surface-2/40">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={item.name} image={item.image || undefined} size="sm" />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate font-bold text-ink">
                                {item.name}
                                {isSelf ? (
                                  <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider text-brand">
                                    You
                                  </span>
                                ) : null}
                                {item.readOnly ? (
                                  <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider text-muted">
                                    Read-only
                                  </span>
                                ) : null}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted">{item.email}</p>
                              <p className="mt-0.5 truncate text-[0.6875rem] text-subtle">
                                {item.businessName ? `${item.businessName} · ` : ""}
                                {item.phone || "No phone"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Select
                              aria-label={`Role for ${item.name}`}
                              value={item.role}
                              disabled={roleDisabled}
                              title={
                                readOnly
                                  ? "Read-only demo admin can't change roles."
                                  : isSelf
                                    ? "You can't change your own role."
                                    : `Change role for ${item.name}`
                              }
                              onChange={(event) => {
                                const next = event.target.value as Role;
                                if (next !== item.role) setRoleTarget({ target: item, next });
                              }}
                              className="h-9 w-[7.75rem] rounded-lg px-2.5 text-xs font-semibold"
                            >
                              {ROLES.map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABEL[role]}
                                </option>
                              ))}
                            </Select>
                            <RoleBadge role={item.role} className="hidden xl:inline-flex" />
                          </div>
                          {isSelf ? (
                            <p className="mt-1 text-[0.625rem] text-subtle">Your own role is locked.</p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          {item.isBlocked ? (
                            <Badge tone="danger" dot>
                              Blocked
                            </Badge>
                          ) : (
                            <Badge tone="success" dot>
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-muted">
                          {formatDate(item.createdAt, { year: true })}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Button
                            variant={item.isBlocked ? "outline" : "danger-soft"}
                            size="sm"
                            className="h-9 px-3"
                            disabled={readOnly || isSelf}
                            title={
                              readOnly
                                ? "Read-only demo admin can't block or unblock accounts."
                                : isSelf
                                  ? "You can't block your own account."
                                  : undefined
                            }
                            onClick={() => setBlockTarget({ target: item, block: !item.isBlocked })}
                          >
                            {item.isBlocked ? (
                              <>
                                <CircleCheck className="size-3.5" aria-hidden />
                                Unblock
                              </>
                            ) : (
                              <>
                                <Ban className="size-3.5" aria-hidden />
                                Block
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
          <ul className="space-y-3.5 lg:hidden">
            {filtered.map((item) => {
              const isSelf = item.id === user.id;
              const roleDisabled = readOnly || isSelf;
              return (
                <li key={item.id} className="surface-card p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={item.name} image={item.image || undefined} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-ink">{item.name}</p>
                        {isSelf ? (
                          <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider text-brand">
                            You
                          </span>
                        ) : null}
                        {item.readOnly ? (
                          <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider text-muted">
                            Read-only
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted">{item.email}</p>
                      <p className="mt-0.5 truncate text-[0.6875rem] text-subtle">
                        {item.businessName ? `${item.businessName} · ` : ""}
                        {item.phone || "No phone"}
                      </p>
                    </div>
                    {item.isBlocked ? (
                      <Badge tone="danger" dot>
                        Blocked
                      </Badge>
                    ) : (
                      <Badge tone="success" dot>
                        Active
                      </Badge>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3.5 border-t border-dashed border-line pt-3.5 text-xs">
                    <div>
                      <p className="text-subtle">Current role</p>
                      <div className="mt-1">
                        <RoleBadge role={item.role} />
                      </div>
                    </div>
                    <div>
                      <p className="text-subtle">Joined</p>
                      <p className="mt-1 font-semibold text-ink">{formatDate(item.createdAt, { year: true })}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div>
                      <label
                        htmlFor={`mobile-role-${item.id}`}
                        className="mb-1.5 block text-[0.6875rem] font-semibold text-muted"
                      >
                        Change role
                      </label>
                      <Select
                        id={`mobile-role-${item.id}`}
                        value={item.role}
                        disabled={roleDisabled}
                        onChange={(event) => {
                          const next = event.target.value as Role;
                          if (next !== item.role) setRoleTarget({ target: item, next });
                        }}
                        className="h-10 text-xs font-semibold"
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABEL[role]}
                          </option>
                        ))}
                      </Select>
                      {isSelf ? (
                        <p className="mt-1 text-[0.625rem] text-subtle">You can&apos;t change your own role.</p>
                      ) : null}
                    </div>
                    <Button
                      variant={item.isBlocked ? "outline" : "danger-soft"}
                      size="sm"
                      className="h-10 w-full"
                      disabled={readOnly || isSelf}
                      onClick={() => setBlockTarget({ target: item, block: !item.isBlocked })}
                    >
                      {item.isBlocked ? (
                        <>
                          <CircleCheck className="size-3.5" aria-hidden />
                          Unblock account
                        </>
                      ) : (
                        <>
                          <Ban className="size-3.5" aria-hidden />
                          Block account
                        </>
                      )}
                    </Button>
                    {isSelf ? (
                      <p className="text-center text-[0.625rem] text-subtle">You can&apos;t block your own account.</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Role change confirm */}
      <ConfirmDialog
        open={Boolean(roleTarget)}
        onClose={() => {
          if (!busy) setRoleTarget(null);
        }}
        onConfirm={confirmRole}
        title={roleTarget ? `Change ${roleTarget.target.name}'s role?` : "Change role?"}
        description={
          roleTarget
            ? `They will immediately become a ${ROLE_LABEL[roleTarget.next].toLowerCase()} and ${ROLE_NOTE[roleTarget.next]} This takes effect on their next request.`
            : undefined
        }
        confirmLabel={
          busy
            ? "Updating…"
            : roleTarget
              ? `Make ${ROLE_LABEL[roleTarget.next].toLowerCase()}`
              : "Confirm"
        }
        cancelLabel="Keep current role"
        tone="primary"
        loading={busy}
      >
        {roleTarget ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
              <RoleBadge role={roleTarget.target.role} />
              <span className="text-subtle">→</span>
              <RoleBadge role={roleTarget.next} />
            </div>
            <p className="rounded-xl border border-line bg-surface px-3.5 py-3 text-xs leading-relaxed">
              <strong className="font-semibold text-ink">{roleTarget.target.name}</strong>
              <span className="block text-muted">{roleTarget.target.email}</span>
            </p>
            {roleTarget.next === "ADMIN" ? (
              <p className="text-xs leading-relaxed text-warning">
                Admins can manage every user, service, booking and refund on the platform.
              </p>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>

      {/* Block / unblock confirm */}
      <ConfirmDialog
        open={Boolean(blockTarget)}
        onClose={() => {
          if (!busy) setBlockTarget(null);
        }}
        onConfirm={confirmBlock}
        title={
          blockTarget?.block
            ? `Block ${blockTarget.target.name}?`
            : `Unblock ${blockTarget?.target.name ?? "account"}?`
        }
        description={
          blockTarget?.block
            ? "Blocked users can't sign in or use private APIs. Their existing bookings and services stay on record, and you can unblock them at any time."
            : "This account will be able to sign in again and use AvailCore according to its role."
        }
        confirmLabel={
          busy ? "Saving…" : blockTarget?.block ? "Block account" : "Unblock account"
        }
        cancelLabel={blockTarget?.block ? "Keep active" : "Leave blocked"}
        tone={blockTarget?.block ? "danger" : "primary"}
        loading={busy}
      >
        {blockTarget ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3 text-xs">
              <p className="font-bold text-ink">{blockTarget.target.name}</p>
              <p className="mt-0.5 text-muted">{blockTarget.target.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <RoleBadge role={blockTarget.target.role} />
                {blockTarget.target.isBlocked ? (
                  <Badge tone="danger" dot>
                    Currently blocked
                  </Badge>
                ) : (
                  <Badge tone="success" dot>
                    Currently active
                  </Badge>
                )}
              </div>
            </div>
            {blockTarget.block ? (
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                <CircleSlash className="mt-0.5 size-3.5 shrink-0 text-danger" aria-hidden />
                If they have an open session, it will be rejected on their next request.
              </p>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
