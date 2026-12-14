import { describe, it, expect } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { buildOrdersInRangeQuery } from "../service";

describe("orders-by-date query", () => {
  const db = drizzle.mock();
  const q = buildOrdersInRangeQuery(db as never, {
    from: "2026-11-15",
    to: "2026-12-14",
  }).toSQL();

  it("groups by column position, not by a second copy of the timezone expression", () => {
    expect(q.sql).toMatch(/group by 1\b/i);
  });

  it("does not repeat the day expression after GROUP BY", () => {
    const afterGroup = q.sql.split(/group by/i)[1] ?? "";
    expect(afterGroup).not.toContain("to_char");
  });
});
