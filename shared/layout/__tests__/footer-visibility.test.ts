import { describe, it, expect } from "vitest";
import { hidesFooter } from "../footer-visibility";

describe("hidesFooter", () => {
  it("hides the footer on a product page", () => {
    expect(hidesFooter("/featured/products/0193a7b2-1234")).toBe(true);
    expect(hidesFooter("/featured/products/abc/")).toBe(true);
  });

  it("hides the footer on checkout", () => {
    expect(hidesFooter("/checkout")).toBe(true);
    expect(hidesFooter("/checkout?step=2")).toBe(true);
  });

  it("keeps the footer everywhere else", () => {
    for (const path of [
      "/",
      "/shop",
      "/featured/products",
      "/cart",
      "/order-confirmation",
      "/about-us",
      "/contact",
    ]) {
      expect(hidesFooter(path), path).toBe(false);
    }
  });
});
