import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

describe("cart pages have no green savings bar", () => {
  for (const f of [
    "components/template-system/cartPage/CartPageModernTemplate.tsx",
    "components/template-system/cartPage/CartPageMinimalTemplate.tsx",
  ]) {
    it(`${f} does not render the sticky-banner variant`, () => {
      expect(read(f)).not.toContain("sticky-banner");
    });
  }
});
