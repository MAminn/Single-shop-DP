import { describe, it, expect } from "vitest";
import { sortOrdersFor } from "../service";

describe("sortOrdersFor", () => {
  it("numbers products 1, 2, 3… in the order given, with no gaps or repeats", () => {
    expect(sortOrdersFor(["c", "a", "b"])).toEqual([
      { id: "c", sortOrder: 1 },
      { id: "a", sortOrder: 2 },
      { id: "b", sortOrder: 3 },
    ]);
  });

  it("never gives a product 0, which means 'no position'", () => {
    expect(sortOrdersFor(["x"])[0]!.sortOrder).toBe(1);
  });
});
