import { z } from "zod";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

/** Days are plain calendar dates in the store's timezone: "2026-12-13". */
export const dateRangeSchema = z
  .object({
    from: z.string().regex(DAY),
    to: z.string().regex(DAY),
  })
  .refine((r) => r.from <= r.to, { message: "Start date is after the end date" })
  .refine((r) => daysBetween(r.from, r.to).length <= MAX_DAYS, {
    message: "Pick a range of a year or less",
  });

export type DateRange = z.infer<typeof dateRangeSchema>;

/** Every date from `from` to `to`, inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor <= end && days.length <= MAX_DAYS + 1) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export interface DayRow {
  day: string;
  orders: number;
  cancelled: number;
  revenue: number;
}

export interface RangeReport {
  days: DayRow[];
  totals: {
    /** Orders placed in the period, cancelled ones included. */
    placed: number;
    cancelled: number;
    /** Orders that count as sales (not cancelled). */
    orders: number;
    revenue: number;
    avgOrderValue: number;
  };
}

/** Fill days with no orders with zeros and add up the totals. */
export function buildRangeReport(
  range: DateRange,
  rows: { day: string; orders: number; cancelled: number; revenue: number }[],
): RangeReport {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const days = daysBetween(range.from, range.to).map(
    (day) => byDay.get(day) ?? { day, orders: 0, cancelled: 0, revenue: 0 },
  );

  const placed = days.reduce((s, d) => s + d.orders, 0);
  const cancelled = days.reduce((s, d) => s + d.cancelled, 0);
  const revenue = days.reduce((s, d) => s + d.revenue, 0);
  const orders = placed - cancelled;

  return {
    days,
    totals: {
      placed,
      cancelled,
      orders,
      revenue,
      avgOrderValue: orders > 0 ? Math.round((revenue / orders) * 100) / 100 : 0,
    },
  };
}
