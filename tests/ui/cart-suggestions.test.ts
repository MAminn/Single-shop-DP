import { describe, expect, it } from "vitest";
import { pickCartSuggestions } from "#root/components/template-system/cartPage/suggestions";

const p = (id: string, stock = 5) => ({ id, stock });
const catalog = [p("a"), p("b"), p("c"), p("d", 0), p("e")];

describe("pickCartSuggestions", () => {
  it("automatic mode keeps shop order and skips out-of-stock and in-cart", () => {
    const r = pickCartSuggestions(catalog, [], new Set(["a"]), 5);
    expect(r.map((x) => x.id)).toEqual(["b", "c", "e"]);
  });

  it("treats undefined curated list as automatic", () => {
    expect(pickCartSuggestions(catalog, undefined, new Set(), 2).map((x) => x.id)).toEqual(["a", "b"]);
  });

  it("curated mode shows only the chosen products in the chosen order", () => {
    const r = pickCartSuggestions(catalog, ["e", "b"], new Set(), 5);
    expect(r.map((x) => x.id)).toEqual(["e", "b"]);
  });

  it("curated mode still drops chosen products that are out of stock or in the cart", () => {
    const r = pickCartSuggestions(catalog, ["d", "a", "c"], new Set(["a"]), 5);
    expect(r.map((x) => x.id)).toEqual(["c"]);
  });

  it("ignores curated ids that no longer exist", () => {
    expect(pickCartSuggestions(catalog, ["zzz", "b"], new Set(), 5).map((x) => x.id)).toEqual(["b"]);
  });

  it("respects the limit", () => {
    expect(pickCartSuggestions(catalog, ["a", "b", "c"], new Set(), 2)).toHaveLength(2);
  });
});
