"use client";

import clsx from "clsx";

export type FilterTab = { value: string; label: string; count?: number };

export function FilterTabs({
  tabs,
  value,
  onChange,
  ariaLabel = "Filter",
}: {
  tabs: FilterTab[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={clsx(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition",
              active
                ? "border-brand bg-brand text-on-brand shadow-[0_10px_20px_-14px_var(--brand)]"
                : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink",
            )}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={clsx(
                  "nums rounded-full px-1.5 py-0.5 text-[0.625rem] font-bold leading-none",
                  active ? "bg-white/20 text-on-brand" : "bg-surface-2 text-muted",
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
