import type { LucideIcon } from "lucide-react";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/States";

const tones = {
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  accent: "bg-accent-soft text-[#9a5a08] dark:text-accent",
  neutral: "bg-surface-2 text-muted",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: keyof typeof tones;
}) {
  return (
    <div className="surface-card relative overflow-hidden p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.8125rem] font-semibold text-muted">{label}</p>
        <span className={clsx("grid size-9 shrink-0 place-items-center rounded-xl", tones[tone])}>
          <Icon className="size-4.5" aria-hidden />
        </span>
      </div>
      <p className="nums mt-3 font-display text-[1.75rem] font-bold leading-none text-ink sm:text-[2rem]">{value}</p>
      {hint ? <div className="mt-2.5 text-xs leading-relaxed text-muted">{hint}</div> : null}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="surface-card p-5">
      <div className="flex items-start justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-9 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-8 w-28" />
      <Skeleton className="mt-3 h-3 w-32" />
    </div>
  );
}
