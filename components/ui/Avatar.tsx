import clsx from "clsx";
import { initials } from "@/lib/format";

const sizeClasses = {
  xs: "size-7 text-[0.625rem]",
  sm: "size-9 text-[0.6875rem]",
  md: "size-11 text-xs",
  lg: "size-14 text-sm",
  xl: "size-20 text-lg",
};

export function Avatar({
  name,
  image,
  size = "md",
  className,
}: {
  name: string;
  image?: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  if (image) {
    return (
      // Arbitrary profile photo URLs are user supplied; a regular image avoids remote-domain config.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name}
        className={clsx("shrink-0 rounded-full object-cover ring-2 ring-surface", sizeClasses[size], className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={clsx(
        "grid shrink-0 place-items-center rounded-full bg-brand-soft font-bold tracking-wide text-brand-strong ring-1 ring-brand/15",
        sizeClasses[size],
        className,
      )}
    >
      {initials(name) || "AC"}
    </span>
  );
}
