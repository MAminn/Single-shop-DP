import { describe, expect, it } from "vitest";
import { orderNavCategories } from "#root/components/template-system/shared/orderNavCategories";

const cats = [
  { id: "c", name: "C" },
  { id: "a", name: "A" },
  { id: "b", name: "B" },
];

describe("orderNavCategories", () => {
  it("follows the order of categoryIds, not the category list", () => {
    expect(orderNavCategories(cats, ["a", "b", "c"]).map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(orderNavCategories(cats, ["b", "c"]).map((c) => c.id)).toEqual(["b", "c"]);
  });

  it("skips deleted categories and duplicates", () => {
    expect(orderNavCategories(cats, ["x", "a", "a"]).map((c) => c.id)).toEqual(["a"]);
  });

  it("returns empty for no ids", () => {
    expect(orderNavCategories(cats, [])).toEqual([]);
  });
});
