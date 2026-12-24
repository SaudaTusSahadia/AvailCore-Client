import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Clock3, MapPin, Star } from "lucide-react";
import type { Category, Service, User } from "@/types";
import { formatDuration, formatMoney } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { ServiceImage } from "@/components/shared/ServiceImage";

export function ServiceCard({
  service,
  category,
  provider,
}: {
  service: Service;
  category?: Category;
  provider?: User;
}) {
  const rating = provider?.rating ?? 4.8;
  const areaLabel = service.areas.length > 1 ? `${service.areas[0]} +${service.areas.length - 1}` : service.areas[0];

  return (
    <Link
      href={`/services/${service.id}`}
      className="group surface-card flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-pop"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
        <ServiceImage
          src={service.image}
          alt={service.title}
          fallbackSlug={category?.slug}
          className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.045]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06142c]/55 via-transparent to-transparent opacity-80" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#06142c]/72 px-2.5 py-1.5 text-[0.6875rem] font-semibold text-white backdrop-blur-md">
          <CategoryIcon slug={category?.slug ?? ""} className="size-3.5 text-blue-200" />
          {category?.name ?? "Home service"}
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-bold text-ink shadow-sm backdrop-blur">
          {formatMoney(service.price)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-muted">
          <BadgeCheck className="size-3.5 text-brand" aria-hidden />
          <span className="truncate">{provider?.businessName ?? provider?.name ?? "Verified provider"}</span>
        </div>

        <h3 className="mt-2 text-[1.0625rem] font-bold leading-snug text-ink transition-colors group-hover:text-brand sm:text-lg">
          {service.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted">{service.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[0.75rem] font-medium text-muted">
          <span className="inline-flex items-center gap-1 text-ink">
            <Star className="size-3.5 fill-accent text-accent" aria-hidden />
            <span className="nums font-bold">{rating.toFixed(1)}</span>
            <span className="font-normal text-subtle">({provider?.jobsDone ?? 120})</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5 text-subtle" aria-hidden />
            {formatDuration(service.duration)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0 text-subtle" aria-hidden />
            <span className="truncate">{areaLabel}</span>
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div>
            <p className="text-[0.6875rem] font-medium uppercase tracking-wider text-subtle">Starting from</p>
            <p className="nums mt-0.5 text-lg font-bold text-ink">{formatMoney(service.price)}</p>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand transition-all duration-300 group-hover:bg-brand group-hover:text-on-brand">
            <ArrowUpRight className="size-4.5" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
