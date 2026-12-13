import { describe, it, expect } from "vitest";
import { order, orderItem } from "#root/shared/database/drizzle/schema";
import {
  reviveRow,
  stockToReserveOnRestore,
  toSnapshotRows,
} from "../snapshot";

describe("order archive snapshot", () => {
  it("turns timestamp strings back into Dates after a JSON round trip", () => {
    const created = new Date("2026-12-01T10:30:00.000Z");
    const [stored] = toSnapshotRows([{ id: "o1", createdAt: created, total: "650" }]);
    expect(typeof stored!.createdAt).toBe("string");

    const revived = reviveRow(order, stored!) as unknown as Record<string, unknown>;
    expect(revived.createdAt).toBeInstanceOf(Date);
    expect((revived.createdAt as Date).toISOString()).toBe(created.toISOString());
    expect(revived.total).toBe("650");
  });

  it("leaves non-date columns alone", () => {
    const revived = reviveRow(orderItem, {
      id: "i1",
      quantity: 2,
      name: "2026-01-01",
    }) as unknown as Record<string, unknown>;
    expect(revived.name).toBe("2026-01-01");
    expect(revived.quantity).toBe(2);
  });

  it("takes stock back out on restore only if deleting had returned it", () => {
    expect(stockToReserveOnRestore({ stockRestored: false })).toBe(true);
    expect(stockToReserveOnRestore({ stockRestored: null })).toBe(true);
    // Cancelled earlier: stock was already returned then, not by the delete.
    expect(stockToReserveOnRestore({ stockRestored: true })).toBe(false);
  });
});
