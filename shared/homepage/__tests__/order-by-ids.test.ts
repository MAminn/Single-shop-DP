import { describe, it, expect } from "vitest";
import { orderByIds } from "../order-by-ids";

describe("orderByIds", () => {
  it("follows the picked order, not the order the server returned", () => {
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(orderByIds(items, ["c", "a", "b"]).map((i) => i.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("skips picked products that no longer exist", () => {
    expect(orderByIds([{ id: "a" }], ["x", "a"]).map((i) => i.id)).toEqual([
      "a",
    ]);
  });

  it("does not show products that were not picked", () => {
    expect(orderByIds([{ id: "a" }, { id: "b" }], ["b"])).toEqual([{ id: "b" }]);
  });
});
