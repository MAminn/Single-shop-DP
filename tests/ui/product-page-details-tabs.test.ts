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
