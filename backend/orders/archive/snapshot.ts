import { getTableColumns, type Table } from "drizzle-orm";

/**
 * Orders are archived as JSON, so dates come back as strings. Turn them
 * back into Dates (for the columns that are timestamps) before re-inserting.
 */
export function reviveRow<T extends Table>(
  table: T,
  row: Record<string, unknown>,
): T["$inferInsert"] {
  const revived: Record<string, unknown> = { ...row };
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    const value = revived[key];
    if (column.dataType === "date" && typeof value === "string") {
      revived[key] = new Date(value);
    }
  }
  return revived as T["$inferInsert"];
}

/** Plain JSON copy of rows, the shape stored in archived_order.snapshot. */
export function toSnapshotRows<R extends object>(rows: R[]): Record<string, unknown>[] {
  return JSON.parse(JSON.stringify(rows)) as Record<string, unknown>[];
}

/**
 * Stock to put back when an archived order is restored. Deleting an order
 * returns its stock unless a cancellation already did; restoring takes it
 * out again in exactly that case, so stock ends up where it started.
 */
export function stockToReserveOnRestore(snapshotOrder: {
  stockRestored?: boolean | null;
}): boolean {
  return !snapshotOrder.stockRestored;
}
