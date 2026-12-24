import clsx from "clsx";
import type { ReactNode } from "react";
import { humanizeStatus } from "@/lib/format";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  info: "border-brand/20 bg-brand-soft text-brand-strong",
  success: "border-success/25 bg-success-soft text-success",
  warning: "border-warning/25 bg-warning-soft text-warning",
  danger: "border-danger/25 bg-danger-soft text-danger",
  accent: "border-accent/30 bg-accent-soft text-[#9a5a08] dark:text-accent",
};

const dotTones: Record<Tone, string> = {
  neutral: "bg-subtle",
  info: "bg-brand",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  accent: "bg-accent",
};

export function toneForStatus(status: string): Tone {
  switch (status) {
    case "PAID":
    case "ACTIVE":
      return "info";
    case "ACCEPTED":
      return "info";
    case "COMPLETED":
    case "REFUNDED":
      return "success";
    case "PENDING":
    case "REQUESTED":
      return "warning";
    case "REJECTED":
    case "FAILED":
    case "BLOCKED":
      return "danger";
    case "INACTIVE":
    case "CANCELLED":
      return "neutral";
    default:
      return "neutral";
  }
}

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.6875rem] font-semibold leading-none",
        tones[tone],
        className,
      )}
    >
      {dot ? <span className={clsx("size-1.5 rounded-full", dotTones[tone])} aria-hidden /> : null}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={toneForStatus(status)} dot className={className}>
      {humanizeStatus(status)}
    </Badge>
  );
}

export function RoleBadge({ role, className }: { role: string; className?: string }) {
  const tone: Tone = role === "ADMIN" ? "accent" : role === "PROVIDER" ? "info" : "neutral";
  return (
    <Badge tone={tone} className={className}>
      {humanizeStatus(role)}
    </Badge>
  );
}
