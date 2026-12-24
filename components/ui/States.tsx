import { AlertCircle, RefreshCw, type LucideIcon } from "lucide-react";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("shimmer rounded-xl", className)} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "surface-card grid-paper flex flex-col items-center justify-center px-6 py-12 text-center sm:py-16",
        className,
      )}
    >
      <div className="grid size-14 place-items-center rounded-2xl border border-line bg-surface text-brand shadow-card">
        <Icon className="size-6" aria-hidden />
      </div>
      <h3 className="mt-5 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "We couldn't load this",
  message = "Something went wrong on our side. Check your connection and try again.",
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={clsx(
        "surface-card flex flex-col items-center justify-center px-6 py-12 text-center sm:py-14",
        className,
      )}
    >
      <div className="grid size-13 place-items-center rounded-2xl bg-danger-soft text-danger">
        <AlertCircle className="size-6" aria-hidden />
      </div>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      {onRetry ? (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
