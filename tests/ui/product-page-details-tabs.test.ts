import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const src = readFileSync(
  "components/template-system/productPage/ProductPageMinimal.tsx",
  "utf8",
);

describe("product page matches the design's Details tabs and Questions", () => {
  it("has Shipping / Returns / Ingredients / Layering tabs", () => {
    for (const v of ["shipping", "returns", "ingredients", "layering"]) {
      expect(src).toContain(`<TabsTrigger value='${v}'`);
      expect(src).toContain(`<TabsContent value='${v}'`);
    }
  });

  it("shows each FAQ as its own accordion item under a Questions heading", () => {
    expect(src).toContain('"Questions"');
    expect(src).toContain("value={`faq-${idx}`}");
  });

  it("no longer hides shipping/returns/layering inside the old accordion", () => {
    expect(src).not.toContain("<AccordionItem value='shipping'");
    expect(src).not.toContain("<AccordionItem value='best-layered-with'");
  });
});

describe("product page follows the 'Scent first' design", () => {
  it("has the free-shipping strip, notes pyramid, story and reviews loop", () => {
    expect(src).toContain("pb-fd_36s");
    expect(src).toContain("Top · first minutes");
    expect(src).toContain("Middle · the heart");
    expect(src).toContain("Base · what stays");
    expect(src).toContain("The story");
    expect(src).toContain("What SYNT customers say");
    expect(src).toContain("pb-mq_48s");
  });

  it("buy block has quantity stepper, Add to cart and Buy now", () => {
    expect(src).toContain("data-add-to-cart='true'");
    expect(src).toContain("data-buy-now='true'");
    expect(src).toContain("Decrease quantity");
  });

  it("no longer renders the old breadcrumb or About accordion", () => {
    expect(src).not.toContain("<AccordionItem value='about'");
    expect(src).not.toContain("t(\"product.home\")");
  });
});
