import { Skeleton } from "@/components/ui/States";

export function ServiceCardSkeleton() {
  return (
    <div className="surface-card overflow-hidden">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="flex items-center justify-between pt-4">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ServicesGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <ServiceCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ServicesBrowserSkeleton() {
  return (
    <div className="bg-canvas">
      <div className="border-b border-line bg-surface py-10">
        <div className="container-page space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-full max-w-lg" />
          <Skeleton className="h-4 w-full max-w-xl" />
        </div>
      </div>
      <div className="container-page py-8">
        <div className="surface-card space-y-4 p-4">
          <div className="grid gap-2.5 lg:grid-cols-4">
            <Skeleton className="h-11 lg:col-span-1" />
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-28 rounded-full" />
            ))}
          </div>
        </div>
        <div className="mt-7 flex items-center justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="mt-5">
          <ServicesGridSkeleton />
        </div>
      </div>
    </div>
  );
}

export function ServiceDetailSkeleton() {
  return (
    <div className="container-page py-8 sm:py-10">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1.08fr_.92fr]">
        <div className="space-y-5">
          <Skeleton className="aspect-[16/10] w-full rounded-3xl" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
        <div>
          <div className="surface-card space-y-4 p-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-px w-full" />
            <Skeleton className="h-11 w-full" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-11" />
              <Skeleton className="h-11" />
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
