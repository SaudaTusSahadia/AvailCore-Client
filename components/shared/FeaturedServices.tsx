"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock3, Star } from "lucide-react";
import { useData } from "@/context/DataContext";
import { formatDuration, formatMoney } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { ServiceImage } from "@/components/shared/ServiceImage";
import { Skeleton } from "@/components/ui/States";

const featureOrder = [
  "s-deep-clean",
  "s-ac-jet",
  "s-leak-repair",
  "s-room-paint",
  "s-wiring",
  "s-pest-general",
];

export function FeaturedServices() {
  const { db } = useData();

  const items = useMemo(() => {
    if (!db) return [];
    return featureOrder
      .map((id) => db.services.find((service) => service.id === id && service.status === "ACTIVE"))
      .filter((service): service is NonNullable<typeof service> => Boolean(service));
  }, [db]);

  return (
    <section className="border-y border-line bg-surface py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow flex items-center gap-2 text-brand">
              <span className="h-px w-6 bg-brand" aria-hidden />
              What we offer
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl">
              Six ways to make home feel lighter
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Every service is priced upfront, scheduled around you and backed by a vetted local professional.
            </p>
          </div>
          <Link
            href="/services"
            className="group inline-flex w-fit items-center gap-2 text-sm font-bold text-brand transition hover:text-brand-strong"
          >
            View all 8 categories
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>

        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {db
            ? items.map((service, index) => {
                const category = db.categories.find((c) => c.id === service.categoryId);
                const provider = db.users.find((u) => u.id === service.providerId);
                return (
                  <Link
                    key={service.id}
                    href={`/services/${service.id}`}
                    className="group animate-rise flex flex-col overflow-hidden rounded-2xl border border-line bg-canvas transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:bg-surface hover:shadow-pop"
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
                      <ServiceImage
                        src={service.image}
                        alt={service.title}
                        fallbackSlug={category?.slug}
                        className="size-full transition-transform duration-700 group-hover:scale-[1.045]"
                      />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#06142c]/72 px-2.5 py-1.5 text-[0.6875rem] font-semibold text-white backdrop-blur-md">
                        <CategoryIcon slug={category?.slug ?? ""} className="size-3.5 text-blue-200" />
                        {category?.name}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-muted">
                        <BadgeCheck className="size-3.5 text-brand" aria-hidden />
                        {provider?.businessName ?? provider?.name}
                      </div>
                      <h3 className="mt-2 text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand">
                        {service.title}
                      </h3>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
                        <span className="inline-flex items-center gap-1 text-ink">
                          <Star className="size-3.5 fill-accent text-accent" aria-hidden />
                          <span className="nums font-bold">{provider?.rating?.toFixed(1)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3.5 text-subtle" aria-hidden />
                          {formatDuration(service.duration)}
                        </span>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4">
                        <p className="nums text-lg font-bold text-ink">{formatMoney(service.price)}</p>
                        <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-brand transition-all group-hover:bg-brand group-hover:text-on-brand">
                          <ArrowUpRight className="size-4" aria-hidden />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })
            : Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-line bg-canvas">
                  <Skeleton className="aspect-[16/9] rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="mt-5 h-6 w-24" />
                  </div>
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
