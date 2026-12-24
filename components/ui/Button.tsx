import { LoaderCircle } from "lucide-react";
import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "danger-soft"
  | "navy"
  | "white";

export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-on-brand shadow-[0_12px_26px_-14px_var(--brand)] hover:bg-brand-strong active:translate-y-px",
  secondary: "bg-surface-2 text-ink hover:bg-surface-3",
  outline: "border border-line-strong bg-surface text-ink hover:border-brand hover:text-brand",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  danger:
    "bg-danger text-white shadow-[0_10px_24px_-14px_var(--danger)] hover:brightness-95 active:translate-y-px dark:text-[#2a0a10]",
  "danger-soft": "bg-danger-soft text-danger hover:bg-danger hover:text-white dark:hover:text-[#2a0a10]",
  navy: "bg-navy text-white hover:bg-navy-2",
  white: "bg-white text-navy hover:bg-blue-50",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 rounded-[10px] px-3.5 text-[0.8125rem]",
  md: "h-11 rounded-xl px-4.5 text-sm",
  lg: "h-12 rounded-xl px-6 text-[0.9375rem]",
  icon: "size-11 rounded-xl",
  "icon-sm": "size-9 rounded-[10px]",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return clsx(
    "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-55 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
