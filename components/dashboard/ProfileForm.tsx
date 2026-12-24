"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { BadgeCheck, CircleUserRound, Info, MapPin, Save, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { updateAccountProfile } from "@/lib/db";
import { formatCsvDate, type CsvColumn } from "@/lib/export";
import { formatDate } from "@/lib/format";
import type { User } from "@/types";
import { ExportButton } from "@/components/shared/ExportButton";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/States";

function buildSchema(role: "CUSTOMER" | "PROVIDER" | "ADMIN" | undefined) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Enter your full name.")
        .max(60, "Keep your name under 60 characters."),
      phone: z
        .string()
        .trim()
        .max(20, "Keep the phone number under 20 characters.")
        .refine((value) => value === "" || /^[+0-9()\-\s]{7,20}$/.test(value), {
          message: "Use digits, spaces, +, - or brackets (7–20 characters).",
        }),
      address: z.string().trim().max(240, "Keep the address under 240 characters."),
      image: z
        .string()
        .trim()
        .max(500, "Keep the image URL under 500 characters.")
        .refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
          message: "Use a full image URL (https://…) or a local path starting with /.",
        }),
    })
    .superRefine((values, ctx) => {
      if (role === "CUSTOMER" && !values.phone) {
        ctx.addIssue({
          code: "custom",
          path: ["phone"],
          message: "Add a phone number so your provider can reach you about a visit.",
        });
      }
    });
}

type ProfileValues = { name: string; phone: string; address: string; image: string };

const ACCOUNT_EXPORT_COLUMNS: CsvColumn<User>[] = [
  { header: "Account ID", value: (account) => account.id },
  { header: "Name", value: (account) => account.name },
  { header: "Email", value: (account) => account.email },
  { header: "Phone", value: (account) => account.phone },
  { header: "Address", value: (account) => account.address },
  { header: "Role", value: (account) => account.role },
  { header: "Business name", value: (account) => account.businessName ?? "" },
  { header: "Status", value: (account) => (account.isBlocked ? "Blocked" : "Active") },
  { header: "Email verified", value: (account) => (account.emailVerified ? "Yes" : "No") },
  { header: "Two-factor enabled", value: (account) => (account.twoFactorEnabled ? "Yes" : "No") },
  { header: "Profile image URL", value: (account) => account.image },
  { header: "Member since", value: (account) => formatCsvDate(account.createdAt) },
];

export function ProfileForm() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const readOnly = Boolean(user?.readOnly);

  const schema = useMemo(() => buildSchema(user?.role), [user?.role]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", address: "", image: "" },
    mode: "onSubmit",
  });

  useEffect(() => {
    if (!user) return;
    reset({ name: user.name, phone: user.phone ?? "", address: user.address ?? "", image: user.image ?? "" });
  }, [reset, user]);

  const watchedName = watch("name");
  const watchedImage = watch("image");

  if (!user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_.85fr]">
          <Skeleton className="h-[26rem] w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const onSubmit = handleSubmit((values) => {
    if (readOnly) return;
    setSaving(true);
    try {
      updateAccountProfile(user.id, {
        name: values.name,
        phone: values.phone,
        address: values.address,
        image: values.image,
      });
      reset(values);
      toast.success("Profile updated.", { description: "Your details are saved to this account." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't save your profile. Try again.";
      setError("root", { message });
      toast.error(message);
    } finally {
      setSaving(false);
    }
  });

  const previewImage = watchedImage && !imageFailed ? watchedImage : undefined;

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Keep your contact details current. Customers need a phone number before booking; providers use it to confirm the visit."
        actions={
          <ExportButton
            filename={`availcore-${user.role.toLowerCase()}-account`}
            rows={[user]}
            columns={ACCOUNT_EXPORT_COLUMNS}
            label="Export account info"
          />
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <form onSubmit={onSubmit} className="surface-card p-5 sm:p-6" noValidate>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <CircleUserRound className="size-4.5" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Personal details</h2>
              <p className="text-xs text-muted">Shown on bookings and receipts.</p>
            </div>
          </div>

          {readOnly ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                <strong className="font-bold">Read-only demo admin.</strong> Profile changes are disabled and would be
                rejected by the data layer.
              </p>
            </div>
          ) : null}

          {errors.root?.message ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
            >
              {errors.root.message}
            </div>
          ) : null}

          <fieldset disabled={readOnly} className="mt-5 space-y-4">
            <Field label="Full name" htmlFor="profile-name" error={errors.name?.message}>
              <Input
                id="profile-name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Phone number"
                htmlFor="profile-phone"
                error={errors.phone?.message}
                hint={user.role === "CUSTOMER" ? "Required before you can book." : "Shown to customers on confirmed bookings."}
              >
                <Input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+880 17xx-xxxxxx"
                  aria-invalid={Boolean(errors.phone)}
                  {...register("phone")}
                />
              </Field>
              <Field label="Email address" htmlFor="profile-email" hint="Email changes are handled by support.">
                <div className="relative">
                  <Input id="profile-email" value={user.email} readOnly disabled className="pr-9" />
                  <BadgeCheck className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-success" aria-hidden />
                </div>
              </Field>
            </div>

            <Field
              label="Service address"
              htmlFor="profile-address"
              optional={user.role !== "CUSTOMER"}
              error={errors.address?.message}
              hint="Pre-fills the address field when you book, so you don't retype it each time."
            >
              <Textarea
                id="profile-address"
                rows={3}
                autoComplete="street-address"
                placeholder="House, road, area, city"
                aria-invalid={Boolean(errors.address)}
                {...register("address")}
              />
            </Field>

            <ImageUploader
              disabled={readOnly || saving}
              onBusyChange={setUploading}
              label="Upload photo"
              hint="Square photo works best. JPG, PNG, WebP, GIF or AVIF up to 5 MB."
              onUploaded={(url) => {
                setImageFailed(false);
                setValue("image", url, { shouldDirty: true, shouldValidate: true });
              }}
            />

            <Field
              label="Profile photo URL"
              htmlFor="profile-image"
              optional
              error={errors.image?.message}
              hint="Upload a photo above or paste a link to a square photo. Leave blank to use your initials."
            >
              <Input
                id="profile-image"
                type="url"
                inputMode="url"
                placeholder="https://…"
                aria-invalid={Boolean(errors.image)}
                onChangeCapture={() => setImageFailed(false)}
                {...register("image")}
              />
            </Field>

            <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">
                {isDirty ? "You have unsaved changes." : "Everything is saved."}
              </p>
              <div className="flex gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!isDirty || saving || readOnly}
                  onClick={() =>
                    reset({ name: user.name, phone: user.phone ?? "", address: user.address ?? "", image: user.image ?? "" })
                  }
                >
                  Discard
                </Button>
                <Button type="submit" loading={saving} disabled={!isDirty || readOnly || uploading}>
                  <Save className="size-4" aria-hidden />
                  {uploading ? "Uploading photo…" : saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          </fieldset>
        </form>

        <aside className="space-y-4">
          <section className="surface-card relative overflow-hidden p-5">
            <div className="blueprint absolute inset-x-0 top-0 h-20 opacity-90" aria-hidden />
            <div className="relative flex flex-col items-center pt-7 text-center">
              <div className="rounded-full bg-surface p-1 shadow-card">
                {previewImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewImage}
                    alt="Profile preview"
                    onError={() => setImageFailed(true)}
                    className="size-20 rounded-full object-cover"
                  />
                ) : (
                  <Avatar name={watchedName || user.name} size="xl" />
                )}
              </div>
              <h2 className="mt-3 text-lg font-bold text-ink">{watchedName || user.name}</h2>
              <p className="mt-0.5 text-xs text-muted">{user.email}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <RoleBadge role={user.role} />
                {user.emailVerified ? (
                  <Badge tone="success">
                    <BadgeCheck className="size-3" aria-hidden />
                    Email verified
                  </Badge>
                ) : (
                  <Badge tone="warning">Email not verified</Badge>
                )}
                {user.isDemo ? <Badge tone="neutral">Demo account</Badge> : null}
              </div>
              {user.role === "PROVIDER" && user.businessName ? (
                <p className="mt-4 w-full rounded-xl bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-muted">
                  Listed to customers as <strong className="font-semibold text-ink">{user.businessName}</strong>
                </p>
              ) : null}
            </div>
          </section>

          <section className="surface-card p-5">
            <h3 className="text-sm font-bold text-ink">Account at a glance</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Member since</dt>
                <dd className="font-semibold text-ink">{formatDate(user.createdAt, { year: true })}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Account ID</dt>
                <dd className="font-mono text-[0.6875rem] text-muted">{user.id}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Two-factor auth</dt>
                <dd className="font-semibold text-ink">{user.twoFactorEnabled ? "On" : "Off"}</dd>
              </div>
            </dl>
          </section>

          <div className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line-strong p-4 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <p>
              <strong className="font-semibold text-ink">Roles are managed by admins.</strong> You can&apos;t change
              your own role or email here — contact{" "}
              <a href="mailto:support@availcore.com" className="font-semibold text-brand hover:underline">
                support@availcore.com
              </a>{" "}
              if something needs updating.
            </p>
          </div>

          {(user.phone || user.address) && (
            <div className="flex items-start gap-2.5 px-1 text-xs leading-relaxed text-muted">
              <MapPin className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
              <span>{user.address || user.phone}</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
