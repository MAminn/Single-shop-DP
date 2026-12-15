import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("MinimalNavbar desktop links", () => {
  it("sets its own direction so links follow the dashboard order", () => {
    const src = readFileSync(
      "components/template-system/minimal/MinimalNavbar.tsx",
      "utf8",
    );
    expect(src).toContain("<div dir={dir} className='hidden lg:flex");
  });
});
