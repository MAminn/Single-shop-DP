import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BottleCountPill,
  FreeItemTag,
  PaymentBadges,
  SavingBox,
  freeItemOfferName,
} from "#root/components/template-system/cartPage/CartExtras";
import { CartPageMinimalTemplate } from "#root/components/template-system/cartPage/CartPageMinimalTemplate";

describe("cart extras from the design", () => {
  it("names the offer that made an item free, skipping free-shipping-only offers", () => {
    expect(
      freeItemOfferName([
        { name: "Free Shipping", discountAmount: 0, freeShipping: true },
        { name: "Buy 2 Get 1", discountAmount: 650 },
      ]),
    ).toBe("Buy 2 Get 1");
    expect(freeItemOfferName([])).toBeNull();
  });

  it("shows the free tag only when there is an offer", () => {
    expect(renderToStaticMarkup(<FreeItemTag offerName="Buy 2 Get 1" />)).toContain(
      "Free with Buy 2 Get 1",
    );
    expect(renderToStaticMarkup(<FreeItemTag offerName={null} />)).toBe("");
  });

  it("counts bottles with the right plural", () => {
    expect(renderToStaticMarkup(<BottleCountPill count={1} />)).toContain("1 bottle<");
    expect(renderToStaticMarkup(<BottleCountPill count={3} />)).toContain("3 bottles");
  });

  it("lists the payment methods", () => {
    const html = renderToStaticMarkup(<PaymentBadges />);
    for (const m of ["Cash on delivery", "Visa", "Mastercard", "Meeza", "Apple Pay"]) {
      expect(html).toContain(m);
    }
  });

  it("hides the saving box when nothing was saved", () => {
    expect(renderToStaticMarkup(<SavingBox amount={0} currency="EGP" />)).toBe("");
    expect(renderToStaticMarkup(<SavingBox amount={1100} currency="EGP" />)).toContain(
      "EGP 1,100",
    );
  });
});

describe("minimal cart uses the extras", () => {
  const item = (id: string, qty = 1, free = 0) => ({
    id,
    name: `Perfume ${id}`,
    price: 650,
    originalPrice: 800,
    quantity: qty,
    freeQuantity: free,
    available: true,
  });
  const render = () =>
    renderToStaticMarkup(
      <CartPageMinimalTemplate
        items={[item("a"), item("b"), item("c", 1, 1)]}
        totals={{
          subtotal: 1950,
          grandTotal: 1300,
          appliedOffers: [{ name: "Buy 2 Get 1", discountAmount: 650, freeShipping: false }],
        }}
      />,
    );

  it("shows bottle count, free tag, saving box and payment badges", () => {
    const html = render();
    expect(html).toContain("3 bottles");
    expect(html).toContain("Free with Buy 2 Get 1");
    expect(html).toContain("You are saving");
    expect(html).toContain("EGP 1,100");
    expect(html).toContain("Meeza");
  });
});

import { CartPageModernTemplate } from "#root/components/template-system/cartPage/CartPageModernTemplate";

// The shared shadcn Button relies on the global React that the app build injects.
(globalThis as { React?: typeof React }).React = React;

describe("modern cart (the one the live store uses) shows the design too", () => {
  const item = (id: string, free = 0) => ({
    id,
    name: `Perfume ${id}`,
    price: 650,
    originalPrice: 800,
    quantity: 1,
    freeQuantity: free,
    available: true,
  });
  const html = renderToStaticMarkup(
    <CartPageModernTemplate
      items={[item("a"), item("b"), item("c", 1)]}
      totals={{
        subtotal: 1950,
        grandTotal: 1300,
        appliedOffers: [
          { name: "Buy 2 Get 1", discountAmount: 650, freeShipping: false },
          { name: "Free Shipping", discountAmount: 0, freeShipping: true },
        ],
      }}
      extraContent={<div>QUICK-ADD-SLOT</div>}
    />,
  );

  it("shows the bottle pill, free tag, saving box, struck total and payment badges", () => {
    expect(html).toContain("3 bottles");
    expect(html).toContain("Free with Buy 2 Get 1");
    expect(html).toContain("You are saving");
    expect(html).toContain("EGP 2,400");
    expect(html).toContain("Cash on delivery or pay online");
  });

  it("shows Shipping FREE, the quick-add slot and the offer line", () => {
    expect(html).toMatch(/Shipping<\/span>[^]*?FREE/);
    expect(html).toContain("QUICK-ADD-SLOT");
    expect(html).toContain("Buy 2 Get 1");
  });

  it("keeps the promo code collapsed in the summary and drops the trust-icon row", () => {
    expect(html).toContain("Have a promo code?");
    expect(html).not.toContain("Enter coupon code");
    expect(html).not.toContain("100% Authentic Products");
  });
});
