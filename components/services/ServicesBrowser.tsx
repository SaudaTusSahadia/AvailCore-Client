"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp, MapPin, Search, SlidersHorizontal, Wallet, X } from "lucide-react";
import clsx from "clsx";
import { useData } from "@/context/DataContext";
import type { Service } from "@/types";
import { formatNumber } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { ServicesGridSkeleton } from "@/components/services/ServiceSkeletons";

const PAGE_SIZE = 6;

const priceBands: Record<string, { label: string; min: number; max: number }> = {
  "under-1000": { label: "Under ৳1,000", min: 0, max: 999.99 },
  "1000-2000": { label: "৳1,000 – ৳2,000", min: 1000, max: 2000 },
  "2000-3000": { label: "৳2,000 – ৳3,000", min: 2000.01, max: 3000 },
  "3000-plus": { label: "৳3,000+", min: 3000.01, max: Number.POSITIVE_INFINITY },
};

const sortOptions = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "duration", label: "Quickest first" },
];

export function ServicesBrowser() {
  const { db, ready, error, retry } = useData();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") ?? "";
  const categorySlug = searchParams.get("category") ?? "";
  const priceBand = searchParams.get("price") ?? "";
  const area = searchParams.get("area") ?? "";
  const sort = searchParams.get("sort") ?? "recommended";
  const rawPage = Number(searchParams.get("page")) || 1;
  const page = Math.max(1, rawPage);

  const [searchInput, setSearchInput] = useState(urlQ);
  const lastUrlQ = useRef(urlQ);
  const listTopRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const queryKey = searchParams.toString();

  const updateParams = useCallback(
    (patch: Record<string, string | null>, mode: "push" | "replace" = "replace") => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([key, value]) => {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      });
      const query = next.toString();
      const url = `${pathname}${query ? `?${query}` : ""}`;
      if (mode === "push") router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Keep the field in sync with back/forward navigation or a cleared URL.
  useEffect(() => {
    if (urlQ !== lastUrlQ.current) {
      lastUrlQ.current = urlQ;
      setSearchInput(urlQ);
    }
  }, [urlQ]);

  // 400ms search debounce; a new query always returns to page 1.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed === urlQ) return;
      lastUrlQ.current = trimmed;
      updateParams({ q: trimmed || null, page: null });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlQ, updateParams]);

  // Brief skeleton on query changes mirrors a network-backed list.
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 280);
    return () => window.clearTimeout(timer);
  }, [queryKey]);

  const areas = useMemo(() => {
    if (!db) return [];
    return Array.from(new Set(db.services.filter((s) => s.status === "ACTIVE").flatMap((s) => s.areas))).sort();
  }, [db]);

  const results = useMemo(() => {
    if (!db) return [];
    const query = urlQ.trim().toLowerCase();
    const category = db.categories.find((c) => c.slug === categorySlug);
    const band = priceBands[priceBand];

    const filtered = db.services.filter((service) => {
      if (service.status !== "ACTIVE") return false;
      if (category && service.categoryId !== category.id) return false;
      if (band && (service.price < band.min || service.price > band.max)) return false;
      if (area && !service.areas.includes(area)) return false;
      if (query) {
        const provider = db.users.find((u) => u.id === service.providerId);
        const serviceCategory = db.categories.find((c) => c.id === service.categoryId);
        const haystack = [
          service.title,
          service.description,
          serviceCategory?.name ?? "",
          provider?.businessName ?? "",
          provider?.name ?? "",
          ...service.areas,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const ratingOf = (service: Service) => db.users.find((u) => u.id === service.providerId)?.rating ?? 0;
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "rating":
          return ratingOf(b) - ratingOf(a) || a.price - b.price;
        case "duration":
          return a.duration - b.duration;
        default:
          return ratingOf(b) - ratingOf(a) || a.price - b.price;
      }
    });
  }, [area, categorySlug, db, priceBand, sort, urlQ]);

  const total = results.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFilters = Boolean(urlQ || categorySlug || priceBand || area || sort !== "recommended");
  const activeFilterCount = [categorySlug, priceBand, area].filter(Boolean).length;

  const clearFilters = () => {
    lastUrlQ.current = "";
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  };

  const goToPage = (nextPage: number) => {
    updateParams({ page: nextPage > 1 ? String(nextPage) : null }, "push");
    window.setTimeout(() => listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  };

  return (
    <div className="bg-canvas">
      <section className="border-b border-line bg-surface">
        <div className="container-page py-9 sm:py-11">
          <p className="eyebrow flex items-center gap-2 text-brand">
            <span className="h-px w-6 bg-brand" aria-hidden />
            Service directory
          </p>
          <div className="mt-3 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[2.6rem]">
                Find the right help for your home.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                Upfront pricing, vetted professionals and slots that respect your time. Search by service, narrow it
                down to your area, then pick a time that works.
              </p>
            </div>
            <dl className="flex shrink-0 divide-x divide-line rounded-2xl border border-line bg-canvas px-1">
              {db ? (
                <>
                  <div className="px-4 py-3 text-center">
                    <dt className="text-[0.6875rem] font-medium text-subtle">Services</dt>
                    <dd className="nums mt-0.5 font-display text-xl font-bold text-ink">
                      {formatNumber(db.services.filter((s) => s.status === "ACTIVE").length)}
                    </dd>
                  </div>
                  <div className="px-4 py-3 text-center">
                    <dt className="text-[0.6875rem] font-medium text-subtle">Categories</dt>
                    <dd className="nums mt-0.5 font-display text-xl font-bold text-ink">{db.categories.length}</dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="px-4 py-3 text-center">
                    <dt className="text-[0.6875rem] font-medium text-subtle">Services</dt>
                    <dd className="mt-1 h-5 w-8 rounded shimmer" />
                  </div>
                  <div className="px-4 py-3 text-center">
                    <dt className="text-[0.6875rem] font-medium text-subtle">Categories</dt>
                    <dd className="mt-1 h-5 w-6 rounded shimmer" />
                  </div>
                </>
              )}
            </dl>
          </div>
        </div>
      </section>

      <div className="container-page py-6 sm:py-8">
        <div ref={listTopRef} className="surface-card p-3.5 sm:p-4">
          <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
            <div className="relative md:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search cleaning, AC, plumber…"
                aria-label="Search services"
                className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-subtle transition hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-subtle transition hover:bg-surface-2 hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              ) : null}
            </div>

            <label className="relative block">
              <span className="sr-only">Filter by area</span>
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
              <select
                value={area}
                onChange={(event) => updateParams({ area: event.target.value || null, page: null })}
                className="select-plain h-11 w-full appearance-none rounded-xl border border-line bg-surface pl-10 pr-9 text-sm font-medium text-ink transition hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              >
                <option value="">All areas</option>
                {areas.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="relative block">
              <span className="sr-only">Filter by price</span>
              <Wallet className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
              <select
                value={priceBand}
                onChange={(event) => updateParams({ price: event.target.value || null, page: null })}
                className="select-plain h-11 w-full appearance-none rounded-xl border border-line bg-surface pl-10 pr-9 text-sm font-medium text-ink transition hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              >
                <option value="">Any price</option>
                {Object.entries(priceBands).map(([value, band]) => (
                  <option key={value} value={value}>
                    {band.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="relative block">
              <span className="sr-only">Sort services</span>
              <ArrowDownUp className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
              <select
                value={sort}
                onChange={(event) =>
                  updateParams({ sort: event.target.value === "recommended" ? null : event.target.value, page: null })
                }
                className="select-plain h-11 w-full appearance-none rounded-xl border border-line bg-surface pl-10 pr-9 text-sm font-medium text-ink transition hover:border-line-strong focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3.5 border-t border-dashed border-line pt-3.5">
            <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Categories">
              <button
                type="button"
                onClick={() => updateParams({ category: null, page: null })}
                className={clsx(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition",
                  !categorySlug
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink",
                )}
              >
                <SlidersHorizontal className="size-3.5" aria-hidden />
                All services
              </button>
              {db?.categories.map((category) => {
                const active = categorySlug === category.slug;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => updateParams({ category: active ? null : category.slug, page: null })}
                    className={clsx(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition",
                      active
                        ? "border-brand bg-brand text-on-brand"
                        : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink",
                    )}
                  >
                    <CategoryIcon slug={category.slug} className="size-3.5" />
                    {category.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            {loading || !db ? (
              <span className="inline-block h-4 w-44 animate-pulse rounded bg-surface-2 align-middle" />
            ) : (
              <>
                <span className="font-semibold text-ink">
                  {total === 0 ? "No services" : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} of ${total}`}
                </span>{" "}
                {total === 1 ? "service" : "services"}
                {hasFilters ? " match your filters" : " ready to book"}
              </>
            )}
          </p>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 px-3 text-xs">
              <X className="size-3.5" aria-hidden />
              Clear all filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
            </Button>
          ) : null}
        </div>

        <div className="mt-4">
          {error ? (
            <ErrorState message={error} onRetry={retry} />
          ) : !ready || loading ? (
            <ServicesGridSkeleton />
          ) : paged.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No services match that search"
              description="Try a broader area, a different price band or clear the filters to see everything available."
              action={
                <Button onClick={clearFilters} variant="primary">
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paged.map((service) => {
                const category = db!.categories.find((c) => c.id === service.categoryId);
                const provider = db!.users.find((u) => u.id === service.providerId);
                return <ServiceCard key={service.id} service={service} category={category} provider={provider} />;
              })}
            </div>
          )}
        </div>

        {ready && !loading && paged.length > 0 ? (
          <div className="mt-8 flex flex-col items-center gap-2">
            <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} />
            <p className="text-xs text-subtle">
              Page {currentPage} of {totalPages}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
