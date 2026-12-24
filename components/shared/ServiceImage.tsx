"use client";

import { useState } from "react";
import clsx from "clsx";
import { categoryImage } from "@/components/shared/CategoryIcon";

export function ServiceImage({
  src,
  alt,
  className,
  fallbackSlug = "cleaning",
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackSlug?: string;
}) {
  const fallback = categoryImage(fallbackSlug);
  const [current, setCurrent] = useState(src || fallback);

  return (
    // Service image URLs can be provider supplied; a plain image avoids a remote-host allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
      }}
      className={clsx("object-cover", className)}
    />
  );
}
