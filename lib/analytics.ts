/** Small client-side aggregation helpers for dashboard charts. */

export type DatedValue = { date: string; value: number };

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Buckets dated values into the last `months` calendar months (oldest → newest). */
export function buildMonthlySeries(entries: DatedValue[], months = 6): Array<{ label: string; value: number }> {
  const now = new Date();
  const buckets: Array<{ key: string; label: string; value: number }> = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.push({
      key: monthKey(date),
      label: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date),
      value: 0,
    });
  }
  const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
  for (const entry of entries) {
    const date = new Date(entry.date);
    if (Number.isNaN(date.getTime())) continue;
    const position = index.get(monthKey(date));
    if (position === undefined) continue;
    buckets[position].value += entry.value;
  }
  return buckets.map(({ label, value }) => ({ label, value: Math.round(value) }));
}

export function isSameMonth(value: string | Date, reference = new Date()) {
  const date = new Date(value);
  return date.getFullYear() === reference.getFullYear() && date.getMonth() === reference.getMonth();
}
