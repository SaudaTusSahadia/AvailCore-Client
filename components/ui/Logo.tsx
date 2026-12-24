import Link from "next/link";
import clsx from "clsx";

export function Logo({
  inverted = false,
  className,
  href = "/",
}: {
  inverted?: boolean;
  className?: string;
  href?: string;
}) {
  return (
    <Link href={href} className={clsx("group inline-flex items-center gap-2.5", className)} aria-label="AvailCore home">
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-brand text-on-brand shadow-[0_8px_20px_-10px_var(--brand)] transition group-hover:-rotate-3">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
          <path d="M5.6 18.2 12 5l6.4 13.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.7 13.9h6.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18.6" cy="6" r="1.8" fill="var(--accent)" />
        </svg>
      </span>
      <span
        className={clsx(
          "font-display text-[1.3rem] font-bold leading-none tracking-[-0.045em]",
          inverted ? "text-white" : "text-ink",
        )}
      >
        AvailCore
        <span className={inverted ? "text-blue-300" : "text-brand"}>.</span>
      </span>
    </Link>
  );
}
