import { describe, it, expect } from "vitest";
import { buildRangeReport, daysBetween, dateRangeSchema } from "../date-range";

describe("date range", () => {
  it("lists every day in the range, inclusive", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(daysBetween("2026-12-13", "2026-12-13")).toEqual(["2026-12-13"]);
  });

  it("rejects a backwards or oversized range", () => {
    expect(dateRangeSchema.safeParse({ from: "2026-12-10", to: "2026-12-01" }).success).toBe(false);
    expect(dateRangeSchema.safeParse({ from: "2020-01-01", to: "2026-01-01" }).success).toBe(false);
    expect(dateRangeSchema.safeParse({ from: "12/01/2026", to: "2026-12-02" }).success).toBe(false);
    expect(dateRangeSchema.safeParse({ from: "2026-12-01", to: "2026-12-07" }).success).toBe(true);
  });

  it("fills quiet days with zeros and adds up the totals", () => {
    const report = buildRangeReport(
      { from: "2026-12-01", to: "2026-12-04" },
      [
        { day: "2026-12-01", orders: 3, cancelled: 1, revenue: 1300 },
        { day: "2026-12-04", orders: 2, cancelled: 0, revenue: 1000 },
      ],
    );
    expect(report.days.map((d) => d.orders)).toEqual([3, 0, 0, 2]);
    expect(report.totals).toEqual({
      placed: 5,
      cancelled: 1,
      orders: 4,
      revenue: 2300,
      avgOrderValue: 575,
    });
  });

  it("has a zero average when nothing sold", () => {
    const report = buildRangeReport({ from: "2026-12-01", to: "2026-12-01" }, []);
    expect(report.totals.avgOrderValue).toBe(0);
    expect(report.totals.orders).toBe(0);
  });
});
