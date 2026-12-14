import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppliedOffersSavings } from "#root/components/template-system/cartPage/AppliedOffersSavings";
import { CartPageMinimalTemplate } from "#root/components/template-system/cartPage/CartPageMinimalTemplate";

const offers = [
  { name: "Buy 2 Get 1", discountAmount: 650, freeShipping: false },
  { name: "Buy 5 for 2,100", discountAmount: 500, freeShipping: false },
  { name: "Free Shipping", discountAmount: 0, freeShipping: true },
];

describe("cart summary shows what each offer took off", () => {
  it("lists every discount offer with its own amount, no tap needed", () => {
    const html = renderToStaticMarkup(
      <AppliedOffersSavings appliedOffers={offers} currency="EGP" />,
    );
    expect(html).toContain("Buy 2 Get 1");
    expect(html).toContain("EGP 650");
    expect(html).toContain("Buy 5 for 2,100");
    expect(html).toContain("EGP 500");
  });

  it("leaves free shipping to the Shipping row", () => {
    const html = renderToStaticMarkup(
      <AppliedOffersSavings appliedOffers={offers} currency="EGP" />,
    );
    expect(html).not.toContain("Free Shipping");
  });

  const item = (id: string, price: number, originalPrice: number) => ({
    id,
    name: `Perfume ${id}`,
    price,
    originalPrice,
    quantity: 1,
    available: true,
  });

  const renderCart = () =>
    renderToStaticMarkup(
      <CartPageMinimalTemplate
        items={[item("a", 650, 800), item("b", 650, 800), item("c", 650, 800)]}
        totals={{
          subtotal: 1950,
          grandTotal: 1300,
          appliedOffers: [offers[0]!, offers[2]!],
        }}
      />,
    );

  it("shows Shipping: FREE as its own row when free shipping applies", () => {
    const cart = renderCart();
    expect(cart).toMatch(/Shipping<\/span>[^]*?FREE/);
  });

  it("shows the original total struck through next to the real total", () => {
    const cart = renderCart();
    expect(cart).toContain("2400.00 EGP");
    expect(cart).toContain("line-through");
    expect(cart).toContain("1300.00 EGP");
  });
});
