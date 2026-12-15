import { describe, expect, it } from "vitest";
import { summaryBase } from "#root/components/template-system/cartPage/CartExtras";

describe("summaryBase", () => {
  it("starts from the regular price and shows the sale reduction", () => {
    const r = summaryBase([{ price: 650, originalPrice: 800, quantity: 3 }], "EGP");
    expect(r.regularTotal).toBe(2400);
    expect(r.saleDiscount).toBe(450);
    expect(r.regularDetail).toBe("3 × 800");
    expect(r.saleDetail).toBe("150 off each");
  });
  it("drops the details when bottles differ", () => {
    const r = summaryBase(
      [
        { price: 650, originalPrice: 800, quantity: 2 },
        { price: 1100, originalPrice: 1600, quantity: 1 },
      ],
      "EGP",
    );
    expect(r.regularTotal).toBe(3200);
    expect(r.saleDiscount).toBe(800);
    expect(r.regularDetail).toBeNull();
    expect(r.saleDetail).toBeNull();
  });
  it("has no sale line when nothing is discounted", () => {
    const r = summaryBase([{ price: 800, quantity: 2 }], "EGP");
    expect(r.saleDiscount).toBe(0);
    expect(r.saleDetail).toBeNull();
    expect(r.regularDetail).toBe("2 × 800");
  });
});
