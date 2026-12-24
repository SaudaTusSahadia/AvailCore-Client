"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  CircleAlert,
  Clock3,
  ImageIcon,
  ListChecks,
  MapPin,
  Save,
  Search,
  Sparkles,
  Tag,
  Wrench,
} from "lucide-react";
import clsx from "clsx";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { createService, updateService } from "@/lib/db";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service, ServiceInput } from "@/types";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";

const DURATIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];

const schema = z
  .object({
    title: z
      .string()
      .trim()
      .min(4, "Give the service a clear title of at least 4 characters.")
      .max(80, "Keep the title under 80 characters."),
    categoryId: z.string().min(1, "Choose the category this service belongs to."),
    description: z
      .string()
      .trim()
      .min(20, "Describe the service in at least 20 characters so customers know what's included.")
      .max(1200, "Keep the description under 1,200 characters."),
    price: z
      .string()
      .trim()
      .min(1, "Enter a price.")
      .refine((value) => /^\d+$/.test(value), "Use a whole number, like 2500.")
      .refine((value) => Number(value) >= 100, "Price must be at least ৳100.")
      .refine((value) => Number(value) <= 500000, "Keep the price at or under ৳5,00,000."),
    duration: z.string().min(1, "Choose how long a typical visit takes."),
    areas: z
      .string()
      .trim()
      .min(2, "Add at least one area you cover.")
      .refine(
        (value) =>
          value
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean).length >= 1,
        "Add at least one area you cover.",
      )
      .refine(
        (value) =>
          value
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean).length <= 12,
        "List up to 12 areas, separated by commas.",
      ),
    highlights: z
      .string()
      .max(600, "Keep the highlights under 600 characters.")
      .refine(
        (value) =>
          value
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean).length <= 8,
        "Add up to 8 highlights, one per line.",
      ),
    image: z
      .string()
      .trim()
      .max(500, "Keep the image URL under 500 characters.")
      .refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
        message: "Use a full https:// image URL or a local path starting with /.",
      }),
    status: z.enum(["ACTIVE", "INACTIVE"]),
  })
  .superRefine((values, ctx) => {
    if (values.highlights) {
      const tooLong = values.highlights
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .find((line) => line.length > 90);
      if (tooLong) {
        ctx.addIssue({
          code: "custom",
          path: ["highlights"],
          message: "Each highlight should be a short line under 90 characters.",
        });
      }
    }
  });

type FormValues = z.infer<typeof schema>;

function defaultsFor(service?: Service): FormValues {
  return {
    title: service?.title ?? "",
    categoryId: service?.categoryId ?? "",
    description: service?.description ?? "",
    price: service ? String(service.price) : "",
    duration: service ? String(service.duration) : "120",
    areas: service?.areas.join(", ") ?? "",
    highlights: service?.highlights.join("\n") ?? "",
    image: service?.image ?? "",
    status: service?.status ?? "ACTIVE",
  };
}

function FormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <Skeleton className="h-[38rem] w-full rounded-2xl" />
        <Skeleton className="h-[26rem] w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function ServiceForm({ mode, serviceId }: { mode: "create" | "edit"; serviceId?: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { db, ready, error, retry } = useData();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const existing = useMemo(
    () => (mode === "edit" && serviceId ? db?.services.find((s) => s.id === serviceId) : undefined),
    [db, mode, serviceId],
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultsFor(existing),
    mode: "onSubmit",
  });

  useEffect(() => {
    if (ready && mode === "edit" && existing) {
      reset(defaultsFor(existing));
    }
    // Only reset when the record identity changes, not on every db update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id, ready, mode]);

  useEffect(() => {
    setImageFailed(false);
  }, [watch("image"), watch("categoryId")]);

  const watchedCategory = watch("categoryId");
  const watchedImage = watch("image");
  const watchedTitle = watch("title");
  const watchedPrice = watch("price");
  const watchedDuration = watch("duration");
  const watchedAreas = watch("areas");
  const watchedStatus = watch("status");
  const watchedHighlights = watch("highlights");

  if (error && !db) return <ErrorState message={error} onRetry={retry} />;
  if (!ready || !db || !user) return <FormSkeleton />;

  if (mode === "edit" && (!existing || existing.providerId !== user.id)) {
    return (
      <EmptyState
        icon={Search}
        title="Service not found"
        description="This listing doesn't exist, or it belongs to a different provider. Head back to My services to pick a listing you own."
        action={
          <Link href="/dashboard/provider/services" className={buttonStyles()}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to my services
          </Link>
        }
      />
    );
  }

  const categories = db.categories;
  const selectedCategory = categories.find((c) => c.id === watchedCategory);
  const categoryImage = `/images/${selectedCategory?.slug ?? "cleaning"}.jpg`;
  const previewImage = watchedImage.trim() || categoryImage;
  const previewAreas = (watchedAreas ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const previewHighlights = (watchedHighlights ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const onSubmit = handleSubmit((values) => {
    if (saving) return;
    setSaving(true);
    try {
      const category = categories.find((c) => c.id === values.categoryId);
      const payload: ServiceInput = {
        title: values.title,
        categoryId: values.categoryId,
        description: values.description,
        price: Number(values.price),
        duration: Number(values.duration),
        areas: values.areas
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
        highlights: values.highlights
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        image: values.image.trim() || `/images/${category?.slug ?? "cleaning"}.jpg`,
        status: values.status,
      };

      if (mode === "create") {
        const created = createService(user.id, payload);
        toast.success("Service published.", {
          description:
            payload.status === "ACTIVE"
              ? `${created.title} is now live in the catalogue.`
              : `${created.title} was saved as inactive — activate it when you're ready for bookings.`,
        });
      } else if (existing) {
        updateService(existing.id, user.id, payload);
        toast.success("Service updated.", { description: "Customers will see the new details right away." });
      }
      router.push("/dashboard/provider/services");
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't save this service. Try again.";
      setError("root", { message });
      toast.error(message);
      setSaving(false);
    }
  });

  const title = mode === "create" ? "List a new service" : "Edit service";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/provider/services"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to my services
      </Link>

      <PageHeader
        eyebrow={mode === "create" ? "New listing" : "Edit listing"}
        title={title}
        description={
          mode === "create"
            ? "Clear titles, honest pricing and the areas you actually cover help the right customers pick you."
            : "Update the details customers rely on when comparing and booking your service."
        }
      />

      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-6">
          {/* Basics */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <Wrench className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">The basics</h2>
                <p className="text-xs text-muted">What the service is called and where it fits.</p>
              </div>
            </div>

            {errors.root?.message ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {errors.root.message}
              </div>
            ) : null}

            <div className="mt-5 space-y-4">
              <Field label="Service title" htmlFor="service-title" error={errors.title?.message}>
                <Input
                  id="service-title"
                  placeholder="e.g. Deep home cleaning (3 bedroom)"
                  aria-invalid={Boolean(errors.title)}
                  {...register("title")}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" htmlFor="service-category" error={errors.categoryId?.message}>
                  <Select id="service-category" aria-invalid={Boolean(errors.categoryId)} {...register("categoryId")}>
                    <option value="">Choose a category…</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Price (BDT)"
                  htmlFor="service-price"
                  error={errors.price?.message}
                  hint="The total the customer pays for the visit."
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-subtle">
                      ৳
                    </span>
                    <Input
                      id="service-price"
                      type="number"
                      inputMode="numeric"
                      min={100}
                      step={50}
                      placeholder="2500"
                      className="nums pl-8"
                      aria-invalid={Boolean(errors.price)}
                      {...register("price")}
                    />
                  </div>
                </Field>
              </div>

              <Field
                label="Description"
                htmlFor="service-description"
                error={errors.description?.message}
                hint="Explain what's included, what the customer should prepare, and anything that costs extra."
              >
                <Textarea
                  id="service-description"
                  rows={5}
                  placeholder="What the visit covers, team size, equipment brought, and any preparation the customer should do."
                  aria-invalid={Boolean(errors.description)}
                  {...register("description")}
                />
              </Field>
            </div>
          </section>

          {/* Logistics */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <Clock3 className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Time & coverage</h2>
                <p className="text-xs text-muted">How long it takes and where you&apos;ll travel.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Typical duration" htmlFor="service-duration" error={errors.duration?.message}>
                <Select id="service-duration" aria-invalid={Boolean(errors.duration)} {...register("duration")}>
                  {DURATIONS.map((minutes) => (
                    <option key={minutes} value={String(minutes)}>
                      {formatDuration(minutes)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Areas covered"
                htmlFor="service-areas"
                error={errors.areas?.message}
                hint="Separate areas with commas — e.g. Dhanmondi, Banani, Uttara."
              >
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
                    aria-hidden
                  />
                  <Input
                    id="service-areas"
                    placeholder="Dhanmondi, Mohammadpur, Mirpur"
                    className="pl-10"
                    aria-invalid={Boolean(errors.areas)}
                    {...register("areas")}
                  />
                </div>
              </Field>
            </div>

            <div className="mt-4">
              <Field
                label="Highlights"
                htmlFor="service-highlights"
                optional
                error={errors.highlights?.message}
                hint="One short selling point per line (up to 8). Shown as a checklist on the service page."
              >
                <div className="relative">
                  <ListChecks
                    className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-subtle"
                    aria-hidden
                  />
                  <Textarea
                    id="service-highlights"
                    rows={4}
                    placeholder={"Trained 3-person crew\nOwn vacuum and steam tools\nPost-clean walkthrough"}
                    className="pl-10"
                    aria-invalid={Boolean(errors.highlights)}
                    {...register("highlights")}
                  />
                </div>
              </Field>
            </div>
          </section>

          {/* Presentation */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <ImageIcon className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Listing photo & visibility</h2>
                <p className="text-xs text-muted">How the service appears while browsing.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <ImageUploader
                disabled={saving}
                onBusyChange={setUploading}
                label="Upload photo"
                onUploaded={(url) => {
                  setImageFailed(false);
                  setValue("image", url, { shouldDirty: true, shouldValidate: true });
                }}
              />

              <Field
                label="Photo URL"
                htmlFor="service-image"
                optional
                error={errors.image?.message}
                hint="Upload a photo above or paste a link. Leave blank to use the category's cover photo. A wide photo (16:9) looks best."
              >
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="service-image"
                    type="url"
                    inputMode="url"
                    placeholder={`${categoryImage} (category cover)`}
                    aria-invalid={Boolean(errors.image)}
                    {...register("image")}
                  />
                  {watchedImage ? (
                    <Button
                      variant="outline"
                      className="shrink-0"
                      onClick={() => setValue("image", "", { shouldDirty: true, shouldValidate: true })}
                    >
                      Use category photo
                    </Button>
                  ) : null}
                </div>
              </Field>

              <div>
                <p id="status-label" className="text-[0.8125rem] font-semibold text-ink">
                  Visibility
                </p>
                <div role="radiogroup" aria-labelledby="status-label" className="mt-2 grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: "ACTIVE" as const,
                        title: "Active — open for bookings",
                        note: "Visible in search, category pages and your public listing.",
                      },
                      {
                        value: "INACTIVE" as const,
                        title: "Inactive — hidden",
                        note: "Saved but not bookable. Reactivate whenever you're ready.",
                      },
                    ]
                  ).map((option) => {
                    const checked = watchedStatus === option.value;
                    return (
                      <label
                        key={option.value}
                        className={clsx(
                          "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition",
                          checked
                            ? "border-brand bg-brand-soft/60 ring-2 ring-brand/15"
                            : "border-line bg-surface hover:border-line-strong",
                        )}
                      >
                        <input
                          type="radio"
                          value={option.value}
                          className="sr-only"
                          {...register("status")}
                        />
                        <span
                          className={clsx(
                            "mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border-2",
                            checked ? "border-brand" : "border-line-strong",
                          )}
                          aria-hidden
                        >
                          {checked ? <span className="size-2 rounded-full bg-brand" /> : null}
                        </span>
                        <span>
                          <span className="block text-[0.8125rem] font-bold text-ink">{option.title}</span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{option.note}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              {mode === "create"
                ? "Nothing is charged to list a service."
                : isDirty
                  ? "You have unsaved changes."
                  : "All changes are saved."}
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/dashboard/provider/services"
                className={buttonStyles({ variant: "outline", size: "lg" })}
              >
                Cancel
              </Link>
              <Button type="submit" size="lg" loading={saving} disabled={saving || uploading}>
                <Save className="size-4" aria-hidden />
                {uploading ? "Uploading photo…" : saving ? "Saving…" : mode === "create" ? "Publish service" : "Save changes"}
              </Button>
            </div>
          </div>
        </div>

        {/* Live preview */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <p className="eyebrow px-1 text-subtle">Live preview</p>
          <article className="surface-card overflow-hidden">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-2">
              {!imageFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  onError={() => setImageFailed(true)}
                  className="size-full object-cover"
                />
              ) : (
                <ServiceImage
                  src={previewImage}
                  alt=""
                  fallbackSlug={selectedCategory?.slug}
                  className="size-full"
                />
              )}
              <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-wider text-muted shadow-sm backdrop-blur">
                {watchedStatus === "ACTIVE" ? "Active" : "Inactive"}
              </span>
            </div>
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
                {selectedCategory ? (
                  <>
                    <CategoryIcon slug={selectedCategory.slug} className="size-3.5 text-brand" />
                    {selectedCategory.name}
                  </>
                ) : (
                  <>
                    <Tag className="size-3.5 text-brand" aria-hidden />
                    Category
                  </>
                )}
              </div>
              <h2 className="mt-1.5 text-lg font-bold leading-snug text-ink">
                {watchedTitle?.trim() || "Your service title"}
              </h2>
              <p className="mt-1 text-xs text-muted">
                {user.businessName ?? user.name}
                {user.rating ? ` · ★ ${user.rating.toFixed(1)}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5 text-brand" aria-hidden />
                  {watchedDuration ? formatDuration(Number(watchedDuration)) : "Duration"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-brand" aria-hidden />
                  {previewAreas.length > 2
                    ? `${previewAreas.slice(0, 2).join(", ")} +${previewAreas.length - 2}`
                    : previewAreas.join(", ") || "Areas covered"}
                </span>
              </div>
              {previewHighlights.length > 0 ? (
                <ul className="mt-3.5 space-y-1.5 border-t border-dashed border-line pt-3.5">
                  {previewHighlights.slice(0, 3).map((line, index) => (
                    <li key={`${line}-${index}`} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                      {line}
                    </li>
                  ))}
                  {previewHighlights.length > 3 ? (
                    <li className="pl-5.5 text-[0.6875rem] text-subtle">
                      +{previewHighlights.length - 3} more highlight{previewHighlights.length - 3 === 1 ? "" : "s"}
                    </li>
                  ) : null}
                </ul>
              ) : null}
              <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
                <div>
                  <p className="text-[0.6875rem] font-medium text-subtle">Starting at</p>
                  <p className="nums text-xl font-bold text-ink">
                    {watchedPrice && /^\d+$/.test(watchedPrice) ? formatMoney(Number(watchedPrice)) : "৳—"}
                  </p>
                </div>
                <span className={buttonStyles({ size: "sm", className: "pointer-events-none h-9" })}>
                  Book now
                </span>
              </div>
            </div>
          </article>

          <div className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line-strong p-4 text-xs leading-relaxed text-muted">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <p>
              <strong className="font-semibold text-ink">Customers pay after you accept.</strong> A request only becomes
              a confirmed, paid booking once the customer completes checkout, so you&apos;re never left chasing a
              payment for an accepted job without knowing its status.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
