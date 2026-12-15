import { describe, expect, it } from "vitest";
import { isProductRoute } from "#root/components/template-system/minimal/isProductRoute";

describe("isProductRoute", () => {
  it("matches a product page", () => {
    expect(isProductRoute("/shop/synt-ultra-male")).toBe(true);
    expect(isProductRoute("/shop/synt-ultra-male?ref=1")).toBe(true);
    expect(isProductRoute("/shop/synt-ultra-male/")).toBe(true);
  });
  it("does not match the listing or other pages", () => {
    expect(isProductRoute("/shop")).toBe(false);
    expect(isProductRoute("/shop?category=x")).toBe(false);
    expect(isProductRoute("/cart")).toBe(false);
    expect(isProductRoute(undefined)).toBe(false);
  });
});
