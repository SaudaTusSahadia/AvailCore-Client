export const CURRENCY = "৳";

export function formatMoney(value: number, options?: { compact?: boolean; decimals?: boolean }) {
  if (options?.compact && value >= 100000) {
    return `${CURRENCY}${(value / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  if (options?.compact && value >= 1000) {
    return `${CURRENCY}${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return `${CURRENCY}${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: options?.decimals ? 2 : 0,
    minimumFractionDigits: 0,
  }).format(value)}`;
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function toDate(value: string | Date) {
  return value instanceof Date ? value : new Date(value);
}

export function formatDate(value: string | Date, options?: { year?: boolean; weekday?: boolean }) {
  const d = toDate(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(options?.year ? { year: "numeric" } : {}),
    ...(options?.weekday ? { weekday: "short" } : {}),
  }).format(d);
}

export function formatLongDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toDate(value));
}

export function formatTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(toDate(value));
}

export function formatTime24(value: string | Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(toDate(value));
}

export function formatDateTime(value: string | Date) {
  return `${formatDate(value, { weekday: true })} · ${formatTime(value)}`;
}

export function formatRelative(value: string | Date) {
  const d = toDate(value);
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const day = 86400000;
  const hour = 3600000;
  const minute = 60000;

  if (abs < minute) return diff >= 0 ? "in a moment" : "just now";
  if (abs < hour) {
    const n = Math.round(abs / minute);
    return diff > 0 ? `in ${n} min` : `${n} min ago`;
  }
  if (abs < day) {
    const n = Math.round(abs / hour);
    return diff > 0 ? `in ${n} hr${n > 1 ? "s" : ""}` : `${n} hr${n > 1 ? "s" : ""} ago`;
  }
  if (abs < day * 7) {
    const n = Math.round(abs / day);
    return diff > 0 ? `in ${n} day${n > 1 ? "s" : ""}` : `${n} day${n > 1 ? "s" : ""} ago`;
  }
  return formatDate(d, { year: d.getFullYear() !== new Date().getFullYear() });
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h} hr${h > 1 ? "s" : ""}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function firstName(name: string) {
  return name.split(" ")[0] ?? name;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function startOfDay(value: string | Date) {
  const d = toDate(value);
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addMinutes(value: string | Date, minutes: number) {
  return new Date(toDate(value).getTime() + minutes * 60000);
}

export function endOfBooking(scheduledAt: string, duration: number) {
  return addMinutes(scheduledAt, duration);
}

/** Only allow relative, single-slash paths as a post-login destination. */
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next.includes("://") || next.includes("\n") || next.includes("\r")) return fallback;
  return next;
}

export function toDateInput(value: Date) {
  const d = new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function humanizeStatus(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function maskCard(card: string) {
  const digits = card.replace(/\D/g, "");
  return `•••• ${digits.slice(-4)}`;
}

export function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}
