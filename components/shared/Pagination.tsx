import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";

export function Pagination({
  page,
  totalPages,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );
  const withGaps: Array<number | "gap"> = [];
  pages.forEach((p, index) => {
    if (index > 0 && p - pages[index - 1] > 1) withGaps.push("gap");
    withGaps.push(p);
  });

  return (
    <nav aria-label="Pagination" className={clsx("flex items-center justify-center gap-1.5", className)}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="grid size-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-brand/40 hover:text-brand disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {withGaps.map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-subtle" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            className={clsx(
              "nums grid size-10 place-items-center rounded-full text-sm font-semibold transition",
              item === page
                ? "bg-brand text-on-brand shadow-[0_10px_20px_-12px_var(--brand)]"
                : "border border-line bg-surface text-muted hover:border-brand/40 hover:text-brand",
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className="grid size-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-brand/40 hover:text-brand disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
