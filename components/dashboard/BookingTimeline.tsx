import {
  BadgeCheck,
  CalendarPlus,
  CircleCheck,
  CircleSlash,
  CircleX,
  CreditCard,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import clsx from "clsx";
import type { TimelineEvent } from "@/types";
import { formatDateTime } from "@/lib/format";

const META: Record<TimelineEvent["status"], { icon: LucideIcon; tone: string }> = {
  CREATED: { icon: CalendarPlus, tone: "bg-surface-2 text-muted border-line" },
  PENDING: { icon: CalendarPlus, tone: "bg-warning-soft text-warning border-warning/25" },
  ACCEPTED: { icon: CircleCheck, tone: "bg-brand-soft text-brand border-brand/20" },
  PAID: { icon: CreditCard, tone: "bg-success-soft text-success border-success/25" },
  COMPLETED: { icon: BadgeCheck, tone: "bg-success-soft text-success border-success/25" },
  REJECTED: { icon: CircleX, tone: "bg-danger-soft text-danger border-danger/25" },
  CANCELLED: { icon: CircleSlash, tone: "bg-surface-2 text-muted border-line-strong" },
};

export function BookingTimeline({
  events,
  extra,
}: {
  events: TimelineEvent[];
  extra?: Array<{ label: string; at?: string; note?: string }>;
}) {
  const all: TimelineEvent[] = [
    ...events,
    ...(extra ?? []).map((item) => ({
      status: "CANCELLED" as const,
      label: item.label,
      at: item.at ?? new Date().toISOString(),
      note: item.note,
    })),
  ];

  return (
    <ol className="relative space-y-0">
      {all.map((event, index) => {
        const meta = META[event.status] ?? META.CREATED;
        const Icon = event.label.toLowerCase().includes("refund") ? Undo2 : meta.icon;
        const last = index === all.length - 1;
        return (
          <li key={`${event.label}-${event.at}-${index}`} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last ? (
              <span
                aria-hidden
                className="absolute left-[17px] top-9 h-[calc(100%-2rem)] w-px bg-line"
              />
            ) : null}
            <span
              className={clsx(
                "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border",
                meta.tone,
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                <p className="text-sm font-bold text-ink">{event.label}</p>
                <time className="shrink-0 text-[0.6875rem] font-medium text-subtle" dateTime={event.at}>
                  {formatDateTime(event.at)}
                </time>
              </div>
              {event.note ? (
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{event.note}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
