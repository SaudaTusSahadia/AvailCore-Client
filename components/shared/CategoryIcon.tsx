import {
  Bug,
  Droplets,
  Hammer,
  PaintRoller,
  Sparkles,
  WashingMachine,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import clsx from "clsx";

const iconMap: Record<string, LucideIcon> = {
  cleaning: Sparkles,
  plumbing: Droplets,
  electrical: Zap,
  ac: Wind,
  appliance: WashingMachine,
  painting: PaintRoller,
  carpentry: Hammer,
  pest: Bug,
};

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = iconMap[slug] ?? Wrench;
  return <Icon className={clsx("size-5", className)} aria-hidden />;
}

export function categoryImage(slug: string) {
  return `/images/${iconMap[slug] ? slug : "cleaning"}.jpg`;
}

export const categorySlugs = Object.keys(iconMap);
