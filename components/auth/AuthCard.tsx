import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AuthCard({
  eyebrow,
  title,
  description,
  children,
  footer,
  back,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="animate-rise w-full max-w-[27rem]">
      <div className="surface-card p-5 sm:p-7">
        {back ? (
          <Link
            href={back.href}
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        {eyebrow ? <p className="eyebrow text-brand">{eyebrow}</p> : null}
        <h1 className="mt-1.5 text-[1.65rem] font-bold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[1.85rem]">
          {title}
        </h1>
        {description ? <p className="mt-2.5 text-sm leading-relaxed text-muted">{description}</p> : null}
        <div className="mt-6">{children}</div>
      </div>
      {footer ? <div className="mt-5 px-1 text-center text-sm text-muted">{footer}</div> : null}
    </div>
  );
}
